# Last Boat Home

[**Watch the master**](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Last-Boat-Home.mp4) · [Smaller copy](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Last-Boat-Home-Streaming.mp4) · [Download the edit kit](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/production/Meridian-Last-Boat-Home-Edit.zip)

A note in the watch office connects the engine hall to the boat on the lake. Listen for the clink after the title.

## Reassemble the trailer

Extract the [edit kit](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/production/Meridian-Last-Boat-Home-Edit.zip) to an empty folder. The kit includes the four Python files needed for the edit, all 18 graded shots, the final stereo mix, six Sound recordings and three tracks recorded in the game. Use Python 3.11 or later, FFmpeg and ffprobe. From the extracted folder, run the following.

```sh
python3 edl.py
python3 publish.py
```

The second command produces `lab/deliver/Meridian-Last-Boat-Home.mp4`. It verifies all the frame counts, joins the H.264 picture without an additional encode, encodes the mix to AAC and checks the packet timestamps. The result is 1,440 frames at 30 fps in a 1920 × 960 BT.709 picture with 48 kHz stereo sound.

For a new mix, work on a duplicate of the folder, install NumPy and SciPy, and run `python3 mix.py` before `python3 publish.py`. This replaces `lab/master/final.wav`. The [cue sheet](release/cues.csv) records the source and destination times.

## Camera and finishing

- [Frame timeline](release/timeline.tsv) and [edit decisions](edl.py) give the first frame and duration of each shot. Each frame spans 1,600 audio samples.
- [Camera tracks](track.mjs) and [lenses](lenses.mjs) control the camera, lens, hour, iris and weather in Waterworks. Five moves account for 478 frames. Run `python3 motion.py` here to recalculate the [camera movement](release/camera-movement.txt) from the saved camera positions.
- [Conform](conform.py) and [print.cpp](print.cpp) describe the original per-shot processing. These steps use intermediate camera rolls and exposures. The edit kit starts at the graded shots.
- [Lettering](lettering.cjs) uses the game’s [wordmark](../../src/valley/wordmark.svg). [The title animation](tide.cpp) draws the moving light, ring and water.
- [Stream details](release/streams.json) and [delivery checksums](release/masters.sha256) identify the master and its two cover images. Different FFmpeg builds can change the container or encoded sound.

The production cameras run from the repository root after the normal game build. They use the Linux Chromium setup described in the [press notes](../press-shots). To review five frames of the camera move across the water, run `node studio/trailer/camera.mjs`, type `pass look` and wait for the capture. Type `exit` to close the session.

[Studio index](../README.md)
