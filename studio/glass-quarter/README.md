# The Glass Quarter · Production

## Meridian in a Minute

[One-minute compilation](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/gameplay/Meridian-in-a-Minute.mp4) · [Nine original clips](../../docs/Downloads.md#gameplay) · [Edit kit](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/production/Meridian-in-a-Minute-Edit.zip)

The [timeline](meridian-captures/studio/plan.py) has 21 edits across 3,600 frames at 60 fps. The kit has the final mix, the score, the nine location audio tracks and the assembly scripts. Download the nine individual gameplay MP4s and keep their filenames. Put them in `Clips` beside the extracted kit’s README. Keep the finished compilation outside that folder.

With Python 3.11+, NumPy, SciPy, FFmpeg with libx264 and ffprobe installed, run `python3 studio/plan.py` in the extracted kit folder to print the cut list. Run `python3 studio/launchcut.py` there to verify the input hashes and encode both passes. The exact file size and encoded bytes can vary with FFmpeg versions. The [capture scripts](meridian-captures/studio) use the previous game build described below.

## Use the second edition

From the root of a full Git clone, set up a separate worktree for the Glass Quarter source. If you cloned only the tip of `main`, fetch the tag first.

```sh
git fetch origin tag glass-quarter
git worktree add --detach studio/glass-quarter/meridian2 glass-quarter
cd studio/glass-quarter/meridian2
npm ci
npm run build
cp dist/index.html Meridian.html
```

The following sections use paths relative to `studio/glass-quarter`. Keep the worktree and production directories side by side so that relative imports resolve.

## The Hours Between

[Film](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/Meridian-The-Hours-Between.mp4) · [Shots and tracks](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/production/Meridian-The-Hours-Between-Edit.zip) · [Caption file](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/Meridian-The-Hours-Between.srt)

The archive contains all 25 silent 1080p shots, a full mix, separate score and ambience tracks, the timing metadata and the two extra camera moves and dedicated mix for the launch. Copy the extracted `meridian2/opal` and `meridian2/noon` directories into the worktree’s `qa` directory. From the worktree root, run the following command with Node.js, Python, FFmpeg and ffprobe available.

```sh
python3 tools/hours.py qa/opal qa/noon/film.wav Meridian-The-Hours-Between.mp4
```

## The launch

[Watch the launch](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/Meridian-Glass-Quarter-Launch.mp4) · [Cut list](meridian-launch/plan.json) · [Typography](meridian-launch/title.cjs)

Keep the film shots in `meridian2/qa/opal` and copy the extracted `meridian-launch/work` folder into `meridian-launch`. The launch source includes [Manrope](meridian-launch/type/OFL-Manrope.txt) and [Marcellus](meridian-launch/type/OFL-Marcellus.txt) with their SIL Open Font Licenses. The original tools used Node.js 24 with `@napi-rs/canvas`, Python with NumPy and SciPy, and FFmpeg. Run `python3 final.py` from `meridian-launch` to assemble the 25-second cut. Use a fresh directory for reruns.

## A home run, a piano & a whale

[Interactive album](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/Meridian-Secrets.html) · [Page source](meridian-facts/album.html)

Run `node pack.mjs` from `meridian-facts` to rebuild the single-file album from the packaged audio, measurements and the second edition’s guide images. The browser test is `node check.mjs` and expects Chromium at `/usr/bin/chromium` on Linux.

[Studio index](../README.md)
