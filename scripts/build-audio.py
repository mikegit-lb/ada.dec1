#!/usr/bin/env python3
"""Pre-render every spoken phrase with a natural neural voice.

Default engine is Microsoft Edge neural TTS (edge-tts): natural-sounding US
English. The older local Piper engine is kept as a fallback.

Reads phrases from assets/js/data.js and the data-say phrases in index.html,
writes missing clips to assets/audio/<voice>/<hash>.mp3, and regenerates
assets/audio/manifest.json, manifest.js and files.js.

Usage:
    python scripts/build-audio.py --voice en-US-AvaNeural
    python scripts/build-audio.py --voice en-US-AndrewNeural
    python scripts/build-audio.py --engine piper --voice en_US-amy-medium
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import html
import json
import re
import subprocess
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

    for match in re.finditer(r'data-say="([^"]+)"', page):
        add(match.group(1))

    return phrases


def audio_key(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


# ---------------- edge-tts (natural) ----------------

async def _edge_one(phrase: str, out: Path, voice: str, sem: asyncio.Semaphore) -> bool:
    import edge_tts

    async with sem:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(phrase, voice).save(str(out))
                if out.exists() and out.stat().st_size > 500:
                    return True
            except Exception:
                await asyncio.sleep(1 + attempt)
    return False


def build_edge(phrases: list[str], voice: str, voice_map: dict[str, str]) -> int:
    out_dir = AUDIO_DIR / voice
    out_dir.mkdir(parents=True, exist_ok=True)
    pending = []
    for phrase in phrases:
        rel = f"assets/audio/{voice}/{audio_key(phrase)}.mp3"
        voice_map[phrase] = rel
        out = ROOT / rel
        if not (out.exists() and out.stat().st_size > 500):
            pending.append((phrase, out))
    if not pending:
        return 0

    async def run() -> int:
        sem = asyncio.Semaphore(8)
        results = await asyncio.gather(*[_edge_one(p, o, voice, sem) for p, o in pending])
        return sum(1 for ok in results if ok)

    return asyncio.run(run())


# ---------------- piper (local fallback) ----------------

_VOICE_CACHE: dict[str, object] = {}


def _load_piper(voice: str):
    if voice not in _VOICE_CACHE:
        from piper import PiperVoice

        model = VOICE_DIR / f"{voice}.onnx"
        if not model.exists():
            raise SystemExit(f"Voice model not found: {model}")
        _VOICE_CACHE[voice] = PiperVoice.load(str(model))
    return _VOICE_CACHE[voice]


def build_piper(phrases: list[str], voice: str, voice_map: dict[str, str]) -> int:
    from piper import SynthesisConfig

    piper_voice = _load_piper(voice)
    out_dir = AUDIO_DIR / voice
    out_dir.mkdir(parents=True, exist_ok=True)
    config = SynthesisConfig(length_scale=1.05, noise_scale=0.667, noise_w_scale=0.8)
    built = 0
    for phrase in phrases:
        rel = f"assets/audio/{voice}/{audio_key(phrase)}.mp3"
        voice_map[phrase] = rel
        out = ROOT / rel
        if out.exists() and out.stat().st_size > 500:
            continue
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            wav_path = Path(tmp.name)
        try:
            with wave.open(str(wav_path), "wb") as wav_file:
                piper_voice.synthesize_wav(phrase, wav_file, syn_config=config)
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path),
                 "-codec:a", "libmp3lame", "-qscale:a", "4", str(out)],
                check=True,
            )
            built += 1
        finally:
            wav_path.unlink(missing_ok=True)
    return built


# ---------------- manifests ----------------

def load_manifests() -> dict[str, dict[str, str]]:
    if MANIFEST_JSON.exists():
        return json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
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
    parser.add_argument("--engine", choices=["edge", "piper"], default="edge")
    parser.add_argument("--voice", default="en-US-AvaNeural")
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()

    phrases = extract_phrases(read_data_js(), read_html())
    if args.limit:
        phrases = phrases[: args.limit]
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    manifests = load_manifests()
    voice_map = manifests.setdefault(args.voice, {})

    try:
        if args.engine == "edge":
            built = build_edge(phrases, args.voice, voice_map)
        else:
            built = build_piper(phrases, args.voice, voice_map)
    except Exception as exc:  # keep existing audio if the network is unavailable
        raise SystemExit(f"Audio build failed: {exc}")

    write_manifests(manifests)
    total_mb = sum(p.stat().st_size for p in AUDIO_DIR.rglob("*.mp3")) / 1048576
    print(f"Engine: {args.engine} | Voice: {args.voice} | phrases: {len(phrases)} | newly rendered: {built} | audio: {total_mb:.1f} MB")


if __name__ == "__main__":
    main()
