# 0005: Learn videos generated from code, hosted on YouTube

- Status: accepted
- Date: 2026-12-21

> **Moved (2026-12-22):** the code this describes now lives in the private repo `TayoFeran/openpurse`, at `videos/`. Paths and workflow names below are from before the move. The decision itself still stands.

## Context

OpenPurse is adding a **Learn** section (#44): short explainers on basic economics with Nigerian examples. Many readers misread the figures the site shows. A common example is "inflation has fallen, yet prices haven't come down", which mixes up prices rising more slowly with prices falling. Video reaches people who won't read a long explainer, especially on phones.

The videos have to:

- show the same figures as the site and stay correct when the data is refreshed;
- be made and changed by one person, without filming, a studio or editing software;
- be cheap to watch on mobile data, since most visitors are on phones.

## Decision

1. **Generated from code.** Each video is a [Remotion](https://www.remotion.dev) project (React components rendered to MP4) in `dashboards/nigeria-data-web/videos/`. The charts read the site's own exported data (`src/data/*.json`), so a video and the page it sits on can't disagree, and a lesson can be re-rendered with new figures instead of being edited by hand.
2. **A computer voice, run on the laptop.** [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (`kokoro-onnx`) with the `bm_george` voice at normal speed. It is free, runs offline and gives the same result every time, so changing one sentence doesn't change how the rest sounds. The model files stay outside git (`KOKORO_MODEL_DIR`).
3. **Captions measured, not guessed.** `narrate.py` speaks each sentence separately and records when it starts and ends. Remotion uses those times to size each scene, start animations on the words they belong to, and burn in captions. The same times become the `.srt` file uploaded to YouTube.
4. **Script first.** Every lesson starts as `lessons/<lesson>/script.md`, with what is said, what is shown and where each number comes from. Nothing is rendered until the script is approved, and every later edit is approved too.
5. **Landscape, at most 100 seconds.** 1920x1080 suits both the embedded player and YouTube. 100 seconds holds a single idea with one worked example. `narrate.py` stops if the narration runs longer.
6. **Hosted on YouTube, embedded click-to-play.** The site shows a thumbnail and loads the `youtube-nocookie.com` player only when someone taps play, so a page costs no video data until then. Each lesson page also has a written summary, the transcript and a live chart, so the lesson works without the video.
7. **Made on the laptop, uploaded by hand.** Rendering and uploading don't run in GitHub Actions. A video is published only after it has been watched in full.

## Options turned down

- **Recording a human voice or screen captures.** Every correction would mean recording again, and the figures would go out of date with no way to refresh them.
- **AI video services (generated presenters or footage).** They cost money per minute, can't draw the site's exact charts from its data, and change their output from one run to the next.
- **Hosting the MP4 files on the site (Cloudflare Pages).** Pages limits files to 25 MB, there would be no streaming at lower quality for slow connections, and the videos couldn't be found on YouTube.
- **Cloud text-to-speech (paid APIs).** Better voices, but they cost money, need an account key, and a model update can change the voice between lessons. Kokoro is good enough for short explainers.

## Consequences

- The tooling adds a Node project (`videos/package.json`) and a `video` dependency group to `pyproject.toml`, both for the laptop only.
- Each new lesson needs its own scenes written in code. The shared parts (`LessonScene.tsx`, `theme.ts`, `timing.ts`) keep that to the lesson's own animations.
- When the site's data changes a lesson's figures, the video is out of date until it is re-rendered and uploaded again. The script's `Data:` lines say which figures to check.
