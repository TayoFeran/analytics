# Learn videos

Short explainer videos for the **Learn** section of OpenPurse (#44): basic economics with Nigerian examples and the site's own data. Each video is generated from code, not filmed or edited by hand: animated charts drawn with [Remotion](https://www.remotion.dev), a computer voice from [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), and captions burned in. The reasons are in [`docs/decisions/0005`](../../../docs/decisions/0005-learn-videos-from-code.md).

Rules every lesson follows:

- Landscape, 1920x1080, at most 100 seconds.
- Voice `bm_george` at normal speed.
- Every number on screen comes from the site's data (`../src/data/*.json`), so a video never disagrees with the site.
- The script is approved before anything is rendered.

## Layout

| Path | What it is |
|---|---|
| `lessons/<lesson>/script.md` | The script: one `## Scene` block per part of the video, with `Say:` (narration and captions), `Show:` (what appears on screen) and `Data:` (where each number comes from) |
| `narrate.py` | Reads the `Say:` lines and writes the voice, the scene timings and the YouTube captions |
| `src/Root.tsx` | One Remotion composition per lesson, sized from its narration |
| `src/lessons/<lesson>/` | The lesson's scenes (`scenes.tsx`), its figures read from the site's data (`data.ts`) and the composition that strings them together |
| `src/LessonScene.tsx`, `src/theme.ts`, `src/timing.ts` | Shared by every lesson: scene frame and captions, colours and sizes, timing helpers |
| `public/audio/<lesson>/` | Narration written by `narrate.py` (not in git) |
| `out/` | Rendered videos, captions and voice samples (not in git) |

## One-time setup (laptop only)

1. Download the Kokoro model files `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases) into a folder outside the repo, for example `~/.cache/kokoro`.
2. Set `KOKORO_MODEL_DIR` to that folder in `.env` (see `.env.example`).
3. Install the video tools, from this folder: `npm ci`.
4. Export the site's data once, so `../src/data/` exists (see the [site README](../README.md#exporting-the-data-locally)).

Nothing here runs in GitHub Actions: videos are made on the laptop and uploaded by hand.

## Making a lesson

1. **Write the script** in `lessons/<lesson>/script.md`. The voice reads about 2.3 words a second, so 100 seconds is about 220 words. Wait for approval (`status: approved <date>` in the front matter) before going further.
2. **Narrate it**, from the repo root:

   ```bash
   uv run --group video python dashboards/nigeria-data-web/videos/narrate.py <lesson>
   ```

   This writes one `.wav` per scene and `timings.json` to `public/audio/<lesson>/`, and the captions to `out/<lesson>.srt`. Each sentence is spoken on its own, so caption times are measured, not guessed. The script stops if the narration runs over 100 seconds. To hear the other voices, run it with `--samples`.
3. **Build the scenes** in `src/lessons/<lesson>/` and add the composition to `src/Root.tsx`. Use `timing.ts` to start animations on the sentence they belong to (`cues`, `within`), so they stay in step if the narration changes.
4. **Preview** in the browser, from this folder: `npm run studio`. Type-check with `npm run check`.
5. **Render**, from this folder:

   ```bash
   npx remotion render src/index.ts <Composition> out/<lesson>.mp4
   ```

6. **Watch it in full** and approve every edit before rendering again.
7. **Upload** to YouTube by hand, with `out/<lesson>.srt` as the captions. The site embeds it with a click-to-play player from `youtube-nocookie.com`, so no video data is used until someone taps play.

## Lessons

| # | Lesson | Status |
|---|---|---|
| 1 | Inflation: "Inflation fell. So why are prices still rising?" | Script approved, rendered (96 s), waiting for review |
| 2 | Nominal vs real GDP | Planned |
| 3 | Economic growth | Planned |
| 4 | Growth vs development | Planned |
| 5 | The naira exchange rate | Planned |
| 6 | What FAAC is and how it's shared | Planned |
| 7 | External debt | Planned, needs a DMO data source |
| 8 | Domestic debt | Planned, needs a DMO data source |
| 9 | Budget deficit | Planned |
| 10 | Macroeconomics and microeconomics | Planned |
