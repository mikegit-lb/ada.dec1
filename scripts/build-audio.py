#!/usr/bin/env python3
"""Pre-render every spoken phrase with Piper, per voice.

Reads phrases from assets/js/data.js and the data-say phrases in index.html,
synthesizes missing clips to assets/audio/<voice>/<hash>.mp3, and writes:
  assets/audio/manifest.json  (authoritative: voice -> phrase -> path)
  assets/audio/manifest.js    (window.AUDIO_MANIFESTS = ...)
  assets/audio/files.js       (every mp3, for the service worker)

Usage:
    python scripts/build-audio.py --voice en_US-amy-medium
    python scripts/build-audio.py --voice en_US-ryan-medium
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "assets" / "js" / "data.js"
HTML = ROOT / "index.html"
AUDIO_DIR = ROOT / "assets" / "audio"
MANIFEST_JSON = AUDIO_DIR / "manifest.json"
MANIFEST_JS = AUDIO_DIR / "manifest.js"
FILES_JS = AUDIO_DIR / "files.js"
VOICE_DIR = Path(r"C:\Users\MIKE\piper\piper\voices")


def read_data_js() -> str:
    return DATA_JS.read_text(encoding="utf-8")


def read_html() -> str:
    return HTML.read_text(encoding="utf-8")


def _capture_array(source: str, name: str) -> str | None:
    match = re.search(rf"const\s+{name}\s*=\s*(\[.*?\]);", source, re.S)
    return match.group(1) if match else None


def extract_phrases(source: str, page: str) -> list[str]:
    phrases: list[str] = []

    def add(value: str) -> None:
        value = re.sub(r"\s+", " ", html.unescape(value)).strip()
        if value and value not in phrases:
            phrases.append(value)

    for name in ("SPEAK_PHRASES", "CLASSROOM"):
        literal = _capture_array(source, name)
        if not literal:
            continue
        if name == "CLASSROOM":
            for match in re.finditer(r"\[\s*'[^']*'\s*,\s*'((?:[^'\\]|\\.)*)'\s*\]", literal):
                add(match.group(1))
        else:
            for match in re.finditer(r"'((?:[^'\\]|\\.)*)'", literal):
                add(match.group(1))

    for name in ("SPEAK_QS", "SPEAK_QS2", "SPEAK_QS3", "SPEAK_QS4"):
        literal = _capture_array(source, name)
        if not literal:
            continue
        for match in re.finditer(r"a:\s*'((?:[^'\\]|\\.)*)'", literal):
            add(match.group(1))

    for name in ("ROLEPLAYS", "ROLEPLAYS2", "ROLEPLAYS3", "ROLEPLAYS4"):
        literal = _capture_array(source, name)
        if not literal:
            continue
        for match in re.finditer(r"'((?:[^'\\]|\\.){3,})'", literal):
            if " " in match.group(1):
                add(match.group(1))

    for match in re.finditer(r"\[\s*'[^']*'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*\]", source):
        add(match.group(1))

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

    # Everything a button in the page can speak: reading passages, grammar
    # examples, etc. This is what makes "Listen" use the neural voice.
    for match in re.finditer(r'data-say="([^"]+)"', page):
        add(match.group(1))

    return phrases


def audio_key(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


_VOICE_CACHE: dict[str, object] = {}


def load_voice(voice: str):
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
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path),
             "-codec:a", "libmp3lame", "-qscale:a", "4", str(out_mp3)],
            check=True,
        )
    finally:
        wav_path.unlink(missing_ok=True)


def load_manifests() -> dict[str, dict[str, str]]:
    if MANIFEST_JSON.exists():
        return json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
    # One-time migration from the old flat layout.
    if MANIFEST_JS.exists():
        match = re.search(r"const AUDIO_MANIFEST\s*=\s*(\{.*\});", MANIFEST_JS.read_text(encoding="utf-8"), re.S)
        if match:
            old = json.loads(match.group(1))
            legacy_voice = "en_US-amy-medium"
            target = AUDIO_DIR / legacy_voice
            target.mkdir(parents=True, exist_ok=True)
            migrated: dict[str, str] = {}
            for phrase, rel in old.items():
                name = Path(rel).name
                src = ROOT / rel
                dst = target / name
                if src.exists() and src.parent == AUDIO_DIR:
                    src.replace(dst)
                migrated[phrase] = f"assets/audio/{legacy_voice}/{name}"
            return {legacy_voice: migrated}
    return {}


def write_manifests(manifests: dict[str, dict[str, str]]) -> None:
    MANIFEST_JSON.write_text(json.dumps(manifests, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    MANIFEST_JS.write_text(
        "// Generated by scripts/build-audio.py — do not edit by hand.\n"
        "window.AUDIO_MANIFESTS = " + json.dumps(manifests, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )
    files = sorted({rel for voice in manifests.values() for rel in voice.values()})
    FILES_JS.write_text(
        "// Generated by scripts/build-audio.py — do not edit by hand.\n"
        "self.LUNA_AUDIO_FILES = " + json.dumps(files, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", default="en_US-amy-medium")
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()

    phrases = extract_phrases(read_data_js(), read_html())
    if args.limit:
        phrases = phrases[: args.limit]
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    manifests = load_manifests()
    voice_map = manifests.setdefault(args.voice, {})
    out_dir = AUDIO_DIR / args.voice
    out_dir.mkdir(parents=True, exist_ok=True)

    built = 0
    for phrase in phrases:
        name = audio_key(phrase) + ".mp3"
        rel = f"assets/audio/{args.voice}/{name}"
        out = ROOT / rel
        voice_map[phrase] = rel
        if out.exists() and out.stat().st_size > 500:
            continue
        synthesize(phrase, out, args.voice)
        built += 1
        if built % 25 == 0:
            print(f"  ...{built} rendered", flush=True)

    write_manifests(manifests)
    total_mb = sum(p.stat().st_size for p in AUDIO_DIR.rglob("*.mp3")) / 1048576
    print(f"Voice: {args.voice} | phrases: {len(phrases)} | newly rendered: {built} | audio: {total_mb:.1f} MB")


if __name__ == "__main__":
    main()
