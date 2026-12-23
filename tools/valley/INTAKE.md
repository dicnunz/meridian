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
