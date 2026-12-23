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

## Taking the launch

Start a new instance with the desired horizontal sample count, such as 1920. Use the same game and the same explicit clock. Submit this line for a second continuous take.

```json
{"audit":"runabout","out":"wake","stream":"rgb4","contacts":1,"fps":30,"partSize":30,"frozen":true}
```

The walk starts on the pier. The E action reaches for the helm. The right stick glances down as the boat accelerates and follows a moving sailboat off the port side. C takes the camera over the pilot's shoulder and the stick follows the wake. The pitch, roll, spray, pilot, engine and the pursuit arm all come from play.

```sh
node tools/valley/scanWake.js wake
node tools/valley/dub.js wake wakeMix
OPENBLAS_NUM_THREADS=1 python3 tools/valley/press.py wakeMix
python3 tools/valley/print.py wake wakeMix launchCinema
```

The validator chooses the launch trace using the recorded plan. It checks the actual moments of boarding, sitting down and operating the camera. It also measures the closest approach to a raised sail and rejects frame repetitions and camera jumps. The engine uses a fifth stereo pair in this take. An alarmed bird triggers its sound on the approach frame that caused it to lift from its perch. The launch recording keeps the frame index and the audio pass uses the same spatial cue as play. The camera's world position and heading feed the listener through the movement out of the cockpit. The output files are `launchCinema/Launch.mp4` and `launchCinema/Launch.json` under `qa/works/tmp`.

## The road from the visitor bay

Start in a fresh studio. Keep the yard's normal starting time and let the driver settle before touching the gas. Applying power while the engine is still spinning up changes the exit line enough to brush three guideposts. The second test starts 0.6 seconds earlier to exercise their contact response. Run this motion check independently of the film.

```sh
node tools/valley/turnTrial.js yardProof --posts
node tools/valley/scanRoad.js yardProof --motion
```

The full check starts from the same walkable position as `?look=yard`. It uses a key press to enter, steers twice to clear the gate, pushes through a bend, switches back into the driving seat and stops. The two changes of camera have to land on the recorded C presses. The rest of the trace has continuous positions and view directions, including the step into the car. Use the same studio commands as the launch with the following line.

```json
{"audit":"turnout","out":"departure","stream":"rgb4","contacts":1,"fps":30,"partSize":30,"frozen":true}
```

The catch, fabric and door impact use the easing values of the operating door. The dry road, tyre, induction and exhaust signals come from the actual suspension, slip, gas, engine and transmission states. The scene uses the same five stereo buses as the launch and separate gain settings for the latch and the wind.

```sh
node tools/valley/scanRoad.js departure
node tools/valley/dub.js departure departureMix
OPENBLAS_NUM_THREADS=1 python3 tools/valley/press.py departureMix
python3 tools/valley/print.py departure departureMix roadCinema
```

## Check the decoded films

Keep the selected original PNG frames and the stereo prints until these checks finish. Use the line for the selected recording. It uses FFmpeg with zimg, Python 3.11, NumPy, Pillow and SciPy.

```sh
OPENBLAS_NUM_THREADS=1 python3 tools/valley/verifyPrint.py qa/works/tmp/cinema/Waterworks.mp4 masterMix
OPENBLAS_NUM_THREADS=1 python3 tools/valley/verifyPrint.py qa/works/tmp/launchCinema/Launch.mp4 wakeMix
OPENBLAS_NUM_THREADS=1 python3 tools/valley/verifyPrint.py qa/works/tmp/roadCinema/Departure.mp4 departureMix
```

Compare each decoded stereo channel against the pre-encode waveform without shifting either. The best correlation should land at zero samples of delay. The picture check hashes a scaled luma copy of every decoded presentation frame. Each must be distinct. At each retained frame it reads back full resolution RGB, matches the source hash to the recorded frame and computes Rec. 709 luma error and mean bias. Keep the resulting `.decoded.json` with the film receipt.

## Lossless location checks

Give the studio a comma-separated list of camera names from `angles.js`. Use `frozen` to keep the loaded shaders unchanged. For a wider survey it can help to split the list into several requests or empty the initial shader watch list. Each frame is taken directly from the active gameplay canvas at the requested time of day. The adjacent JSON contains the camera pose, dimensions, GL errors, exposure readings and SHA-256 of the saved picture. JPEG remains the default for quick comparisons.

```json
{"shots":"intake,pier,yard,green,ridge,rain","out":"locationCheck","frozen":true,"lossless":true,"passes":2}
```
