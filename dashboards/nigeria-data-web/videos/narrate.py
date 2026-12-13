"""Narrate a Learn lesson with the Kokoro voice.

Reads the "Say:" line of each scene in videos/lessons/<lesson>/script.md and writes:
- public/audio/<lesson>/scene-<n>.wav, one file per scene (Remotion plays these)
- public/audio/<lesson>/timings.json, scene lengths and sentence times (Remotion sizes each
  scene and times the captions from it)
- out/<lesson>.srt, captions to upload to YouTube with the video

Each sentence is spoken separately and the pieces are joined with short pauses, so the caption
times are measured, not estimated.

Usage, from the repo root (KOKORO_MODEL_DIR is read from .env):
    uv run --group video python dashboards/nigeria-data-web/videos/narrate.py inflation
    uv run --group video python dashboards/nigeria-data-web/videos/narrate.py --samples
Options: --voice <name> (default bm_george), --speed <factor> (default 1.0).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from dotenv import load_dotenv
from kokoro_onnx import Kokoro

VIDEOS = Path(__file__).resolve().parent
DEFAULT_VOICE = "bm_george"
LANG = "en-gb"
SAMPLE_VOICES = ["bf_emma", "bf_isabella", "bm_george", "bm_lewis", "af_heart", "am_michael"]
SAMPLE_TEXT = (
    "Inflation in Nigeria has fallen, from 34.8 percent at the end of 2024 to 15.4 percent "
    "in July 2026. So why are prices at the market still going up?"
)
MAX_SECONDS = 100  # longest a Learn video may run
SENTENCE_GAP = 0.25  # seconds of silence between sentences in a scene
SCENE_TAIL = 0.6  # silence after a scene's last sentence, before the next scene starts


def load_model() -> Kokoro:
    load_dotenv()
    folder = os.environ.get("KOKORO_MODEL_DIR")
    if not folder:
        sys.exit("Error: KOKORO_MODEL_DIR is not set. Add it to .env (see .env.example).")
    model, voices = Path(folder) / "kokoro-v1.0.onnx", Path(folder) / "voices-v1.0.bin"
    for f in (model, voices):
        if not f.exists():
            sys.exit(f"Error: {f} not found.")
    return Kokoro(str(model), str(voices))


def read_scenes(lesson: str) -> list[dict[str, str]]:
    script = VIDEOS / "lessons" / lesson / "script.md"
    if not script.exists():
        sys.exit(f"Error: {script} not found.")
    scenes = []
    for block in re.split(r"^## ", script.read_text(encoding="utf-8"), flags=re.M)[1:]:
        title = block.splitlines()[0].strip()
        say = re.search(r"^Say:\s*(.+)$", block, flags=re.M)
        if not say:
            sys.exit(f"Error: scene '{title}' has no 'Say:' line.")
        scenes.append({"title": title, "say": say.group(1).strip()})
    if not scenes:
        sys.exit(f"Error: no scenes found in {script}.")
    return scenes


def sentences(text: str) -> list[str]:
    # A full stop inside a number (34.8) has no space after it, so it doesn't split
    return [s for s in re.split(r"(?<=[.?!])\s+", text) if s]


def speak(kokoro: Kokoro, text: str, voice: str, speed: float = 1.0) -> tuple[np.ndarray, int]:
    samples, rate = kokoro.create(text, voice=voice, speed=speed, lang=LANG)
    return np.asarray(samples, dtype=np.float32), rate


def srt_time(t: float) -> str:
    ms = round(t * 1000)
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def narrate(lesson: str, voice: str, speed: float) -> None:
    kokoro = load_model()
    scenes = read_scenes(lesson)
    audio_dir = VIDEOS / "public" / "audio" / lesson
    audio_dir.mkdir(parents=True, exist_ok=True)
    (VIDEOS / "out").mkdir(exist_ok=True)

    timings: list[dict[str, object]] = []
    captions: list[tuple[float, float, str]] = []
    video_start = 0.0
    for n, scene in enumerate(scenes, start=1):
        pieces: list[np.ndarray] = []
        lines = []
        t = 0.0
        rate = 24000
        for i, text in enumerate(sentences(scene["say"])):
            if i:
                pieces.append(np.zeros(int(SENTENCE_GAP * rate), dtype=np.float32))
                t += SENTENCE_GAP
            samples, rate = speak(kokoro, text, voice, speed)
            length = len(samples) / rate
            pieces.append(samples)
            lines.append({"text": text, "start": round(t, 3), "end": round(t + length, 3)})
            captions.append((video_start + t, video_start + t + length, text))
            t += length
        pieces.append(np.zeros(int(SCENE_TAIL * rate), dtype=np.float32))
        duration = t + SCENE_TAIL
        file = f"scene-{n}.wav"
        sf.write(audio_dir / file, np.concatenate(pieces), rate)
        timings.append(
            {
                "title": scene["title"],
                "audio": f"audio/{lesson}/{file}",
                "duration": round(duration, 3),
                "sentences": lines,
            }
        )
        print(f"Scene {n}: {duration:.1f} s  {scene['title']}")
        video_start += duration

    (audio_dir / "timings.json").write_text(
        json.dumps({"lesson": lesson, "voice": voice, "speed": speed, "scenes": timings}, indent=2),
        encoding="utf-8",
    )
    srt = "\n".join(
        f"{i}\n{srt_time(a)} --> {srt_time(b)}\n{text}\n"
        for i, (a, b, text) in enumerate(captions, start=1)
    )
    (VIDEOS / "out" / f"{lesson}.srt").write_text(srt, encoding="utf-8")
    print(f"Total: {video_start:.1f} s, voice {voice}, speed {speed}")
    if video_start > MAX_SECONDS:
        print(f"Warning: longer than {MAX_SECONDS} seconds. Shorten the script.")


def samples() -> None:
    kokoro = load_model()
    out = VIDEOS / "out" / "voice-samples"
    out.mkdir(parents=True, exist_ok=True)
    for voice in SAMPLE_VOICES:
        audio, rate = speak(kokoro, SAMPLE_TEXT, voice)
        sf.write(out / f"{voice}.wav", audio, rate)
        print(f"Wrote {out / f'{voice}.wav'}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Narrate a Learn lesson with Kokoro.")
    parser.add_argument("lesson", nargs="?", help="lesson folder name, e.g. inflation")
    parser.add_argument("--voice", default=DEFAULT_VOICE, help=f"default {DEFAULT_VOICE}")
    parser.add_argument(
        "--speed", type=float, default=1.0, help="1.0 is normal, 1.1 is 10%% faster"
    )
    parser.add_argument("--samples", action="store_true", help="write one sentence per voice")
    args = parser.parse_args()
    if args.samples:
        samples()
    elif args.lesson:
        narrate(args.lesson, args.voice, args.speed)
    else:
        parser.error("give a lesson name, or --samples")


if __name__ == "__main__":
    main()
