# Through the Waterworks

This camera belongs to the walking player. The opening position is the normal entrance to Haven Water and Power. The look and two stick axes are sampled at 120 Hz. The game integrates each step, constrains the position and decides when the admission handle is within reach. The walk fails if the control has no interaction prompt or the player leaves the floor.

The route passes the live engines, crosses the channel and closes the second admission. The spindle, flywheel, delivery pressure, electrical power and pilot lights follow the same stop event, with different time constants. The player switches on a hand light through the workshop and extinguishes it on the way outside. Boat, wake and helmsman are part of the world.

## Repeating the capture

Rebuild from the source tree. Use an empty output directory and a fresh game for each run, since the closed pump stays off. The browser reads the self-contained page with its test clock enabled. It uses the regular shaders, full-size materials and normal post-processing. Sampling in this way measures no real-time device performance.

```sh
npm run build
mkdir -p qa/works/tmp
MERIDIAN_MESA=1 node tools/valley/studio.js 2560 '' 'intake&prime'
```

Enter one JSON line and wait for the final receipt. For a short rehearsal, add a `times` array of increasing times in seconds and use a different output directory. The shutter needs consecutive frames. Sparse stills only check the framing.

```json
{"audit":"single","out":"master","plan":"waterworks","stream":"rgb4","contacts":0.5,"fps":30,"partSize":75,"maxError":0.14,"frozen":true}
```

Enter `exit` after the last response. The files go to `qa/works/tmp/master`. The encoder saves independently playable RGB fragments, a small number of original PNGs and four JSON files. The walk file carries the contacts, surfaces, valve time and player ear positions. The frames file carries the measured camera, graphics work, grip and live spindle state. Each image also has a SHA-256 of the unencoded PNG. The parts file binds each group of frames to its video file. The take file preserves the intended trajectory.

```sh
node tools/valley/scanTake.js master
```

The verifier checks every requested timestamp against the produced sequence, the player's travel and gaze, step order, handle use, lamp, presentation, monotone shutoff and the shape and duration of every video fragment. Use `--sample` only for an intentionally sparse rehearsal that still crosses the control and finishes at the quay.

## Sound and print

The decoder clock and the game clock advance independently during capture. The sound pass reconstructs the listener, plant, reservoir, air and contacts on a single sample clock from the recorded input. It calls the same Web Audio routines as play. It gives the pump two seconds of history before the first frame, records the wheel and switch events at their own times, and retains the dry and wet step data. The room also receives the early reflection of the foot contact.

```sh
node tools/valley/dub.js master masterMix
OPENBLAS_NUM_THREADS=1 python3 tools/valley/faders.py masterMix
OPENBLAS_NUM_THREADS=1 python3 tools/valley/press.py masterMix
python3 tools/valley/print.py master masterMix cinema
```

`pickup.f32` has four 48 kHz stereo pairs. The sidecar binds them to the walk with a SHA-256. The stereo master uses the original pairs with fixed trims, a 26.4 Hz high-pass, two short edge fades and a linked peak limiter. Each stereo sample is checked at four times the output rate during mastering. No backing music is added.

The film encoder converts the consecutive full-range RGB sources to a single HD matrix, then encodes with H.264, AAC and the MP4 index at the front. It verifies every decode and display time, checks the two track lengths and measures the decoded audio with FFmpeg. The result and a measurement record are at `qa/works/tmp/cinema/Waterworks.mp4` and `Waterworks.json`. For a pipeline test, use a separate destination with `--proof 1` for just one finished fragment.
