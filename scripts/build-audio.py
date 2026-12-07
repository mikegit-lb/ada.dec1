#!/usr/bin/env python3
"""Pre-render the course's spoken phrases with Piper (local neural TTS).

Reads the phrases and vocabulary from assets/js/data.js, synthesizes each unique
phrase to MP3 with ffmpeg, and writes assets/audio/manifest.js so the course can
play real audio instead of the robotic browser voice.

Usage:
    python scripts/build-audio.py [--voice en_US-amy-medium] [--limit N]

Requires: piper-tts (python -m piper), ffmpeg on PATH, voice models in
C:\\Users\\MIKE\\piper\\piper\\voices.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "assets" / "js" / "data.js"
AUDIO_DIR = ROOT / "assets" / "audio"
MANIFEST_JS = AUDIO_DIR / "manifest.js"
VOICE_DIR = Path(r"C:\Users\MIKE\piper\piper\voices")
DEFAULT_VOICE = "en_US-amy-medium"


def read_data_js() -> str:
    return DATA_JS.read_text(encoding="utf-8")


def _capture_array(source: str, name: str) -> str | None:
    """Return the raw JS array literal assigned to const NAME = [...] ;."""
    match = re.search(rf"const\s+{name}\s*=\s*(\[.*?\]);", source, re.S)
    return match.group(1) if match else None


def extract_phrases(source: str) -> list[str]:
    """Collect every distinct spoken phrase the course can ask for.

    Covers the curated speaking phrases, speaking prompts, role-play phrases,
    classroom language, alphabet words, dictation words and vocabulary words.
    """
    phrases: list[str] = []

    def add(value: str) -> None:
        value = re.sub(r"\s+", " ", value).strip()
        if value and value not in phrases:
            phrases.append(value)

    # 1. Simple string arrays of sentences/phrases.
    for name in ("SPEAK_PHRASES", "CLASSROOM"):
        literal = _capture_array(source, name)
        if not literal:
            continue
        if name == "CLASSROOM":
            # [['emoji', 'phrase'], ...]
            for match in re.finditer(r"\[\s*'[^']*'\s*,\s*'((?:[^'\\]|\\.)*)'\s*\]", literal):
                add(match.group(1))
        else:
            for match in re.finditer(r"'((?:[^'\\]|\\.)*)'", literal):
                add(match.group(1))

    # 2. Arrays of {q, a} speaking prompts: speak the model answer.
    for name in ("SPEAK_QS", "SPEAK_QS2", "SPEAK_QS3", "SPEAK_QS4"):
        literal = _capture_array(source, name)
        if not literal:
            continue
        for match in re.finditer(r"a:\s*'((?:[^'\\]|\\.)*)'", literal):
            add(match.group(1))

    # 3. Role plays: every quoted phrase in the useful-phrases/scene lists.
    for name in ("ROLEPLAYS", "ROLEPLAYS2", "ROLEPLAYS3", "ROLEPLAYS4"):
        literal = _capture_array(source, name)
        if not literal:
            continue
        for match in re.finditer(r"'((?:[^'\\]|\\.){3,})'", literal):
            candidate = match.group(1)
            if " " in candidate:
                add(candidate)

    # 4. Vocabulary words: [emoji, word, example] triples.
    for match in re.finditer(
        r"\[\s*'[^']*'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*\]", source
    ):
        add(match.group(1))

    # 5. Dictation / alphabet words.
    for name in ("DICTATE", "ALPHABET"):
        literal = _capture_array(source, name)
        if not literal:
            continue
        if name == "DICTATE":
            for match in re.finditer(r"'([^']+)'", literal):
                add(match.group(1))
        else:
            for match in re.finditer(r"\[\s*'[^']'\s*,\s*'([^']+)'", literal):
                add(match.group(1))

    return phrases


def audio_key(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


_VOICE_CACHE: dict[str, object] = {}


def load_voice(voice: str):
    """Load a Piper voice once and reuse it (loading dominates render time)."""
    if voice not in _VOICE_CACHE:
        from piper import PiperVoice

        model = VOICE_DIR / f"{voice}.onnx"
        if not model.exists():
            raise SystemExit(f"Voice model not found: {model}")
        _VOICE_CACHE[voice] = PiperVoice.load(str(model))
    return _VOICE_CACHE[voice]


def synthesize(text: str, out_mp3: Path, voice: str) -> None:
    from piper import SynthesisConfig

    piper_voice = load_voice(voice)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        wav_path = Path(tmp.name)
    try:
        config = SynthesisConfig(length_scale=1.05, noise_scale=0.667, noise_w_scale=0.8)
        with wave.open(str(wav_path), "wb") as wav_file:
            piper_voice.synthesize_wav(text, wav_file, syn_config=config)
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-i", str(wav_path),
                "-codec:a", "libmp3lame", "-qscale:a", "4",
                str(out_mp3),
            ],
            check=True,
        )
    finally:
        wav_path.unlink(missing_ok=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", default=DEFAULT_VOICE)
    parser.add_argument("--limit", type=int, default=0, help="Only build the first N phrases")
    args = parser.parse_args()

    phrases = extract_phrases(read_data_js())
    if args.limit:
        phrases = phrases[: args.limit]
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    manifest: dict[str, str] = {}
    built = 0
    for number, phrase in enumerate(phrases, 1):
        key = audio_key(phrase)
        rel = f"assets/audio/{key}.mp3"
        out = ROOT / rel
        manifest[phrase] = rel
        if out.exists() and out.stat().st_size > 500:
            continue
        synthesize(phrase, out, args.voice)
        built += 1
        if built % 25 == 0:
            print(f"  ...{built} rendered", flush=True)

    MANIFEST_JS.write_text(
        "// Generated by scripts/build-audio.py — do not edit by hand.\n"
        "const AUDIO_MANIFEST = "
        + json.dumps(manifest, ensure_ascii=False, indent=0)
        + ";\n",
        encoding="utf-8",
    )

    # The service worker imports this to precache every clip for offline use.
    files_js = AUDIO_DIR / "files.js"
    files_js.write_text(
        "// Generated by scripts/build-audio.py — do not edit by hand.\n"
        "self.LUNA_AUDIO_FILES = "
        + json.dumps(sorted(set(manifest.values())), ensure_ascii=False)
        + ";\n",
        encoding="utf-8",
    )
    total_mb = sum(p.stat().st_size for p in AUDIO_DIR.glob("*.mp3")) / 1048576
    print(f"Phrases: {len(phrases)} | newly rendered: {built} | audio: {total_mb:.1f} MB")


if __name__ == "__main__":
    main()
