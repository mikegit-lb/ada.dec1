#!/usr/bin/env python3
"""Pre-render neural MP3 audio clips for Luna's English Adventure v3.

Reads reading sentences and speaking prompts via `scripts/export-audio-phrases.ts`
(or a pre-exported JSON file via `--phrases-json`), renders missing clips with
Microsoft Edge neural TTS (`en-US-AvaNeural` by default) into
`public/audio/<voice>/<sha1[:12]>.mp3`, and updates `public/audio/manifest.json`
without exceeding the 45 MB repository audio budget.

Usage:
    python scripts/build-audio.py --voice en-US-AvaNeural
    python scripts/build-audio.py --voice en-US-AvaNeural --dry-run
    python scripts/build-audio.py --phrases-json scripts/audio-phrases.json
    python scripts/build-audio.py --engine piper --voice en_US-amy-medium
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import os
import re
import subprocess
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public" / "audio"
MANIFEST_JSON = AUDIO_DIR / "manifest.json"
EXPORT_SCRIPT = ROOT / "scripts" / "export-audio-phrases.ts"
VOICE_DIR = Path(r"C:\Users\MIKE\piper\piper\voices")
DEFAULT_MAX_MB = 45.0


def audio_key(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


def total_audio_mb() -> float:
    if not AUDIO_DIR.exists():
        return 0.0
    return sum(p.stat().st_size for p in AUDIO_DIR.rglob("*.mp3")) / 1048576.0


def _dedupe(values: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for raw in values:
        cleaned = re.sub(r"\s+", " ", raw).strip()
        if cleaned and cleaned not in seen:
            seen.add(cleaned)
            result.append(cleaned)
    return result


def extract_phrases_from_payload(
    payload: object,
    include_models: bool,
    include_glossary: bool,
    all_v3: bool,
) -> list[str]:
    if isinstance(payload, list):
        return _dedupe([str(item) for item in payload])
    assert isinstance(payload, dict)
    if all_v3:
        return _dedupe([str(item) for item in payload.get("allPhrases", [])])
    phrases: list[str] = []
    phrases.extend(payload.get("uiGreetings", []))
    phrases.extend(payload.get("readingSentences", []))
    phrases.extend(payload.get("speakingPrompts", []))
    if include_models:
        phrases.extend(payload.get("speakingModelAnswers", []))
    if include_glossary:
        phrases.extend(payload.get("readingGlossaryWords", []))
    return _dedupe(phrases)


def extract_phrases_from_json(
    json_path: Path,
    include_models: bool,
    include_glossary: bool,
    all_v3: bool = False,
) -> list[str]:
    payload = json.loads(json_path.read_text(encoding="utf-8"))
    return extract_phrases_from_payload(payload, include_models, include_glossary, all_v3)


def extract_phrases_via_tsx(
    include_models: bool,
    include_glossary: bool,
    all_v3: bool = False,
) -> list[str]:
    tsx_bin = ROOT / "node_modules" / ".bin" / ("tsx.cmd" if os.name == "nt" else "tsx")
    cmd = [str(tsx_bin), str(EXPORT_SCRIPT)] if tsx_bin.exists() else ["npx.cmd" if os.name == "nt" else "npx", "tsx", str(EXPORT_SCRIPT)]
    proc = subprocess.run(
        cmd,
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    payload = json.loads(proc.stdout)
    return extract_phrases_from_payload(payload, include_models, include_glossary, all_v3)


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


def build_edge(
    phrases: list[str],
    voice: str,
    voice_map: dict[str, str],
    max_mb: float,
    dry_run: bool,
) -> tuple[int, int]:
    out_dir = AUDIO_DIR / voice
    pending: list[tuple[str, str, Path]] = []

    for phrase in phrases:
        rel_url = f"/audio/{voice}/{audio_key(phrase)}.mp3"
        out = out_dir / f"{audio_key(phrase)}.mp3"
        if out.exists() and out.stat().st_size > 500:
            voice_map[phrase] = rel_url
        else:
            pending.append((phrase, rel_url, out))

    if dry_run or not pending:
        return 0, len(pending)

    if total_audio_mb() >= max_mb:
        print(f"Audio budget reached ({total_audio_mb():.1f} MB >= {max_mb:.1f} MB). Skipping new renders.")
        return 0, len(pending)

    out_dir.mkdir(parents=True, exist_ok=True)
    built = 0

    # Render in batches so we can stop cleanly before crossing max_mb
    batch_size = 24
    for start in range(0, len(pending), batch_size):
        if total_audio_mb() >= max_mb:
            print(f"Stopped at audio budget ({total_audio_mb():.1f} MB / {max_mb:.1f} MB).")
            break
        batch = pending[start : start + batch_size]

        async def run_batch() -> list[bool]:
            sem = asyncio.Semaphore(8)
            return await asyncio.gather(*[_edge_one(p, o, voice, sem) for p, _, o in batch])

        results = asyncio.run(run_batch())
        for (phrase, rel_url, _), ok in zip(batch, results):
            if ok:
                voice_map[phrase] = rel_url
                built += 1

    return built, len(pending)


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


def build_piper(
    phrases: list[str],
    voice: str,
    voice_map: dict[str, str],
    max_mb: float,
    dry_run: bool,
) -> tuple[int, int]:
    out_dir = AUDIO_DIR / voice
    pending: list[tuple[str, str, Path]] = []

    for phrase in phrases:
        rel_url = f"/audio/{voice}/{audio_key(phrase)}.mp3"
        out = out_dir / f"{audio_key(phrase)}.mp3"
        if out.exists() and out.stat().st_size > 500:
            voice_map[phrase] = rel_url
        else:
            pending.append((phrase, rel_url, out))

    if dry_run or not pending:
        return 0, len(pending)

    from piper import SynthesisConfig

    piper_voice = _load_piper(voice)
    out_dir.mkdir(parents=True, exist_ok=True)
    config = SynthesisConfig(length_scale=1.05, noise_scale=0.667, noise_w_scale=0.8)
    built = 0

    for phrase, rel_url, out in pending:
        if total_audio_mb() >= max_mb:
            print(f"Stopped at audio budget ({total_audio_mb():.1f} MB / {max_mb:.1f} MB).")
            break
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            wav_path = Path(tmp.name)
        try:
            with wave.open(str(wav_path), "wb") as wav_file:
                piper_voice.synthesize_wav(phrase, wav_file, syn_config=config)
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-loglevel",
                    "error",
                    "-i",
                    str(wav_path),
                    "-codec:a",
                    "libmp3lame",
                    "-qscale:a",
                    "4",
                    str(out),
                ],
                check=True,
            )
            if out.exists() and out.stat().st_size > 500:
                voice_map[phrase] = rel_url
                built += 1
        finally:
            wav_path.unlink(missing_ok=True)

    return built, len(pending)


# ---------------- manifests ----------------

def load_manifests() -> dict[str, dict[str, str]]:
    if MANIFEST_JSON.exists():
        return json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
    return {}


def write_manifests(manifests: dict[str, dict[str, str]]) -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST_JSON.write_text(
        json.dumps(manifests, ensure_ascii=False, indent=1, sort_keys=True) + "\n",
        encoding="utf-8",
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Build neural MP3 audio clips for Luna's English Adventure v3."
    )
    parser.add_argument("--engine", choices=["edge", "piper"], default="edge")
    parser.add_argument("--voice", default="en-US-AvaNeural")
    parser.add_argument("--phrases-json", type=Path, default=None)
    parser.add_argument("--include-models", action="store_true", help="Also render speaking model answers")
    parser.add_argument("--include-glossary", action="store_true", help="Also render reading glossary words")
    parser.add_argument("--all-v3", action="store_true", help="Render every spoken phrase across all v3 catalogs")
    parser.add_argument("--max-mb", type=float, default=DEFAULT_MAX_MB)
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    if args.phrases_json:
        phrases = extract_phrases_from_json(
            args.phrases_json,
            include_models=args.include_models,
            include_glossary=args.include_glossary,
            all_v3=args.all_v3,
        )
    else:
        phrases = extract_phrases_via_tsx(
            include_models=args.include_models,
            include_glossary=args.include_glossary,
            all_v3=args.all_v3,
        )

    if args.limit > 0:
        phrases = phrases[: args.limit]

    manifests = load_manifests()
    voice_map = manifests.setdefault(args.voice, {})

    try:
        if args.engine == "edge":
            built, pending = build_edge(phrases, args.voice, voice_map, args.max_mb, args.dry_run)
        else:
            built, pending = build_piper(phrases, args.voice, voice_map, args.max_mb, args.dry_run)
    except Exception as exc:
        raise SystemExit(f"Audio build failed: {exc}")

    if not args.dry_run:
        write_manifests(manifests)

    current_mb = total_audio_mb()
    mode = "DRY-RUN" if args.dry_run else args.engine
    print(
        f"Engine: {mode} | Voice: {args.voice} | phrases: {len(phrases)} "
        f"| pending: {pending} | newly rendered: {built} "
        f"| audio: {current_mb:.1f} MB / {args.max_mb:.1f} MB"
    )


if __name__ == "__main__":
    main()
