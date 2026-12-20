# Building and checking Meridian

Run the commands below in the source directory. The game itself runs entirely in the browser. Node, Python and Chromium are for development and testing. The release environment used Linux, Node 24.22.3, npm 11, Python 3.12 and Chromium 156.0.8078.79.

## Short check

```sh
npm ci
npm run build
npm run test:world -- archive quality logbook traffic winch sidestep
MERIDIAN_MESA=1 npm run test:browser -- verify independent map
```

The build produces `dist/index.html`. It already contains the meshes, textures, sound, music and film loops in `assets/`. The encoder round-trips the terrain, lighting and packed geometry as part of the build. Use `MERIDIAN_BUILD=qa/variant` with the build and test commands to keep a separate version.

The world checks exercise the JS modules in `src/`. The browser checks use the compiled HTML. Keep the two in sync. The validator creates a separate directory under `qa/` on each run with a raw height field, one log per test, a growing `checks.json` and selected screenshots. An unsuccessful check makes the command exit with a nonzero status once the other checks finish.

## Browser requirements

The Playwright scripts use `/usr/bin/chromium` by default. Override it with `MERIDIAN_CHROMIUM`. For example, on a Linux machine with Chromium on the path, set these in your shell.

```sh
export MERIDIAN_CHROMIUM="$(command -v chromium)"
export MERIDIAN_MESA=1
```

The Mesa setting uses software OpenGL through ANGLE, surfaceless EGL and llvmpipe. Unset the variable for Chromium's SwiftShader path. The flags in `tools/chromium.js` are for testing trusted local builds in an isolated Linux environment. These tests disable the Chromium sandbox and can enable software rendering. Avoid running them against untrusted files. Playing the game needs none of these flags.

Most tests intercept a local page request and respond with the game file. Others use a one-file loopback server, a standalone document or isolated fixtures. Allow local loopback for these tests. The validator sets the build directory automatically. For a direct invocation of `npm test`, set `MERIDIAN_BUILD=dist` or serve the build on port 3000.

## Full suites

```sh
npm run test:world -- --full
npm run test:browser
node tools/paper.js qa/cards
node tools/compatibility.js dist qa/no-webgl
node tools/landfall.js dist qa/places-day day
node tools/landfall.js dist qa/places-night night --bridge
node tools/live.js dist qa/live
```

These are long tests. A fresh browser process may spend a minute compiling shaders on software graphics. Running several copies simultaneously can substantially increase the startup time and memory use. The log times include process startup and competition for CPU. Use `startup` on its own for timing a cold visit.

| Check | What it exercises |
| --- | --- |
| `world` | The height map, movement, causeway clearance, terrain wrapping, vehicles, navigation, home layouts, streets, sports, visitors, animation, wildlife and transport. |
| `--full` | Full shop and parking inventories plus a larger matrix of straight crossings and guided turns. |
| `browser` | Playable controls, map, presets, travel, interactions, rendered scenes, audio, photographs, gallery, saved state and startup. See `tools/validate.js` for the names. |
| `independent` | The entire HTML document in a network-disabled mobile context with emulated touch input. |
| `antipodes` | A keyboard flight from the farm around the central light structure to the opposite longitude and down into the lake. Measures every motion step across the seam. |
| `lengthwise` | Use cruise and the normal controls to fly from Haven Ridge to the north wall, south to the opposite wall, then back to Haven. Check both end stops and the landing error. |
| `gamepad` | Standard controller input through a simulated Gamepad API. Physical devices can differ. |
| `compatibility.js` | Open the full game with WebGL disabled and check the help message at five screen sizes. |
| `paper.js` | Postcard and dialog layout across a matrix of viewport sizes. This small fixture runs independently of WebGL. |
| `landfall.js` | Click every map marker, render at full and reduced resolution, save each stop, reload and recall the last 24 entries. The night run alternates weather. Add `--bridge` to check the lake reflection, lane paint and junction at Glasswater. The extra pass also drives through the junction from all four directions. |
| `startup` | Start the game, move with keyboard input and sample frame intervals. This is a short software-rendering sample on the test machine. |
| `live.js` | Exercise the ordinary game in a 1280 by 720 window with sound. Walk at all five quality settings, fly, drive, ride the express, visit the rainy waterfront and take a balloon ride. |

For timing, run `startup` or `live.js` with no other test browsers or heavy jobs running. The live sample observes animation callbacks with WebGL draw calls and records at least ten draws over at least 5.4 seconds in each case. It includes time for graphics work inside the browser. It cannot tell when a frame first appeared on a physical display. A software run on this particular machine does not predict frame rates on a graphics card.

Some tests run accelerated simulation steps and draw only selected frames. The `?still` query disables automatic stepping and exposes the inspection interface for reproducible views. The player opens the ordinary URL. Map numbers start at 1, while `check.places` and the test configuration use indices starting at 0.

## Inspect a view

Edit `test.json` or pass a separate JSON file to `test.js`. The example below uses the local server in `tools/isolated.js`, whose content policy permits only embedded resources. The input files for the following commands can be created directly from the example.

```sh
mkdir -p qa
cat >qa/bridge.json <<'EOF'
{
  "w": 1280, "h": 720, "firstSite": 2, "clean": true,
  "views": [
    {"site": 2, "name": "meridian-day", "clock": 25.45, "metrics": true,
     "settings": {"scale": "1", "weather": 0, "hour": 14.25}},
    {"name": "meridian-night", "p": {"pitch": -0.05},
     "settings": {"hour": 21}}
  ]
}
EOF
MERIDIAN_FILE=dist/index.html node test.js qa/bridge.json
```

Look for `/tmp/meridian-day.jpg` and `/tmp/meridian-night.jpg`. The test also writes an initial image to `/tmp/test.jpg`. On a bridge, inspect the water on each side, the underside, the extent of the local reflections and the point where the sky reflection takes over. `settings.scale` selects the render resolution. Below 0.6 the compact renderer omits the extra reflection pass.

## Survey a cylinder

```sh
MERIDIAN_BUILD=dist node survey.js sweep 1 704 .94 2099-01-01T00:00:00Z 64 20
python3 tools/report.py
```

The arguments after the script name are a folder name under `qa/`, number of passes, viewport width, render scale, UTC stop time, number of latitude bands and first pass ID. A full pass visits 64 × 64 sectors. Use a new folder name for a new run. The script resumes at the next row of `results.ndjson` if the folder already has results.

Pass IDs from 20 onward vary the hour, six weather presets, altitude and direction. The script samples pixels, logs the camera state, checks for JavaScript and graphics errors and saves selected frames. Inspect the JPEGs alongside the data. For example, a view inside a rain cloud can have very little contrast while the flight instruments remain readable. Pixel statistics alone cannot tell you if an image makes sense. To repeat the flagged views, set `MERIDIAN_SELECTION=qa/sweep/results.ndjson`, keep all numeric arguments the same and choose a fresh output folder. With that selection set, add `MERIDIAN_CLEAR=1` for a repeat at 13:00 in clear weather. This changes the lighting and weather while retaining the same position, direction and simulation time. Each repeat writes an image named for the original sample number.

## Packaging and separate media

The game can be built without running any of the following. The source archive includes the images and chart data used by the printed guide. See [guide production](guide/README.md) for its separate font and Python requirements.

```sh
python3 guide/book.py
python3 guide/check.py
node lookouts/assemble.js
python3 tools/bundle.py portable Meridian-offline.zip
python3 -m zipfile -e Meridian-offline.zip qa/unpacked
python3 tools/portable.py qa/unpacked/Meridian
MERIDIAN_MESA=1 node tools/portableSession.js qa/unpacked/Meridian qa/playing
python3 tools/bundle.py source Meridian-source.zip
```

The bundle script opens the ZIP and checks the SHA-256 of every entry against its input. The portable test starts each mode of the extracted launcher on a temporary loopback port. It requests the game and the panorama viewer separately, checks response headers and verifies that other files remain private. `portableSession.js` then exercises both programs through the actual launcher in a production browser session. It does not pass a test query or call the simulation interface. It travels to the observation balloon, takes off, saves the position, visits Glasswater, downloads a photograph, opens the gallery and tour and recalls the saved ride. The launcher tests use temporary ports.

### Panoramas

`lookouts/plates` contains the game captures used by the standalone 360° viewer. Running `node lookouts/assemble.js` verifies their hashes, source build and camera settings and writes `Meridian-360.html` in the current directory. The pre-rendered pictures have no runtime dependency on Three.js or WebGL. The viewer projects a ray for every pixel in a 2D canvas and uses a lower resolution during gestures. Its close, wide and overhead views all use the same six photographs per location.

```sh
node lookouts/project.js qa/polar
node lookouts/ear.js qa/listening
node lookouts/check.js --fixture qa/controls
node lookouts/check.js Meridian-360.html qa/panoramas
```

The projection check encodes the three direction components into red, green and blue on six known faces. It compares every displayed pixel with an independent camera calculation at eight orientations and three viewport sizes. The fixture substitutes small images to test the layout at additional sizes. The last command uses the actual photographs. These checks run with WebGL and GPU acceleration disabled. The viewer synthesizes its own directional audio on demand. The audio check measures all eight soundscapes in forward, rear and overhead orientations using an offline stereo context. It also measures a single source after a half turn, which should swap its left and right levels.

To replace the pictures, render into a new directory and have the assembly script read that directory. To update the source package, keep the selected captures and matching JSON records in `lookouts/plates`. The selector in `lookouts/locations.js` uses the same map pins as the player. Each camera pose is held at one time while the script turns it north, east, south, west, up and down. A narrow margin beyond 90 degrees supplies a common set of directions for blending the adjoining views. The graphics pipeline has view-dependent reflections, foliage, light effects and shadows, so some joins can be visible. Changing camera settings or graphics drivers can change the result.

```sh
MERIDIAN_MESA=1 node lookouts/capture.js dist qa/new-plates 1792
node lookouts/assemble.js qa/new-plates Meridian-360.html
```

### Full-sphere photographs

The optional headset photographs use the same cubemaps as the browser viewer. The following steps require FFmpeg with WebP decoding and MJPEG encoding. They use Node and the Python standard library.

```sh
node lookouts/spheres.js qa/spheres 6144
python3 tools/bundle.py spheres Meridian-photospheres.zip --spheres qa/spheres
```

Each equirectangular output pixel averages four directions. Near a face boundary, rays that land on several cameras use a weighted blend of the corresponding samples. The horizon stays level. Each picture is centred on the heading of its opening view and embeds GPano projection and framing information.

The renderer decodes its JPEG, reconstructs a grid of rays from the actual basis of each camera and compares each point to the recorded game image. It also compares the boundary between the last and first column with the differences between neighbouring columns. The packaging step reads the JPEG dimensions and parses the XMP tags independently. The checks cover the photographs and metadata. They do not establish compatibility with a particular headset.

### Day and night flight log

The optional `Meridian-Lap.html` compares two complete laps of the release game. It contains 67 photographs in each direction. To regenerate it, use the unchanged game build. The capture and assembly tools compare its hash with the supplied release record.

```sh
MERIDIAN_MESA=1 node flightlog/circuit24.mjs dist qa/ringFinal east 1 15.5
MERIDIAN_MESA=1 node flightlog/circuit24.mjs dist qa/lapWest west 1 21.47
python3 flightlog/makeLap.py
node flightlog/testLap.mjs qa/lapPage/index.html qa/lapTest
```

Each flight starts at the farm. Keyboard input selects free flight, climbs to about 1,251 metres, travels sideways around the cylinder and returns to the original spot on foot. All motion steps run in the game. Only selected frames are drawn. The test measures the curved distance flown, the corresponding distance at lake level, the seam crossing and the error on landing. It also captures a coasting position for coverage during braking. The gallery omits that extra picture. The two routes use the same height and north coordinate, but the east and west exposures can be up to 402 metres apart along the ground.

Open `qa/lapPage/index.html` to review the result. Use left and right to step, T to change the time and direction, U to go to the opposite side and H to see the whole photograph. The script checks all 134 images with WebGL off and exercises keyboard and touch controls.

### Continuous crossing

The 36-second flight uses the release game and a scripted camera. It covers a similar journey to the `antipodes` test. The camera follows a smooth path that peaks at 13,450 metres above lake level. The keyboard test uses the standard movement model, takes a different path and ends in the water. The recording ends above the causeway.

```sh
MERIDIAN_MESA=1 node tools/overflight.js dist qa/overflight 1280 24
node tools/section.js qa/overflight
python3 tools/chamber.py
python3 tools/farwater.py qa/overflight
node tools/crossingFilm.js qa/overflight Meridian-Crossing.mp4
node tools/filmAudit.js Meridian-Crossing.mp4 qa/playback-crossing
```

The camera pass writes 864 JPEGs and a positional record. The diagram pass reads that record to draw the route, altitude and distance. *Far Water* uses the same record to set wind speed and stereo position. The encoder checks every frame, verifies track timing, extracts the subtitles for comparison and decodes the assembled movie. Each film has a selectable English text track. `tools/movieTrack.js` leaves the track disabled at first in players that honour that preference.

### Guided tour film

To make a new tour with the current game, use the programs below in a fresh working tree. This can take hours, with several gigabytes of intermediate files. It needs Chromium, FFmpeg with H.264 and AAC support, FFprobe, curl, NumPy and SciPy. The instrument download uses the pinned CC0 collection in `tools/chamber.json`.

```sh
mkdir -p qa
node --input-type=module -e 'import { surveyImage } from "./tools/encode.js"; import fs from "node:fs"; fs.writeFileSync("qa/terrain.rgba", surveyImage().rgba)'
node tools/passby.js qa/terrain.rgba
python3 tools/chamber.py
python3 tools/score.py
MERIDIAN_BUILD=dist node film.js feature 2560 30
python3 tools/reel.py qa/feature qa/meridian.wav Meridian-tour.mp4
node tools/filmAudit.js Meridian-tour.mp4 qa/playback-tour
```

The film renderer captures one simulation pose for each of 5,250 frames. It writes JPEG checkpoints and short clips and can resume if interrupted. The final assembly reads the JPEGs and adds the music, soundscape, chapter markers and optional English subtitles. Some visual details in the distributed film predate the last lighting and environment changes. Browser and graphics driver differences also affect the images.

The playback check decodes each delivery file. It reads the frame count, optional caption cues, chapter marks and soundtrack levels, then compares 160 by 90 brightness samples from each pair of consecutive frames. For the tour it excludes the scheduled cuts between chapters. Inspect the reported peaks to distinguish a rendering error from nearby objects moving past the camera.

Optional tools for creating source assets may fetch external data and require additional libraries. They were used during production. The included processed assets are sufficient for a complete build. See [credits](CREDITS.md) for provenance.

## Interpreting results

`verification.json` records which version each set of checks covered. A geometry test can sample every shop door along a prescribed route without exhausting every possible approach, player action or animation state. A browser pass confirms its scripted interactions under the recorded conditions. It does not establish performance, visual fidelity or compatibility on a different machine. For a final manual check, try a long walk across an intersection, look both ways on a moving train, turn on rain, open the map, land near a shoreline and take a photo. Try Low and High on the same route.

## Measuring travel in the Glass Quarter

Run these on an otherwise idle test machine. Each command starts its own local HTTP server and closes it with the page. The one-file server accepts only the game HTML. Set `MERIDIAN_MESA=1` on the Linux software test machine.

```sh
npm run build
MERIDIAN_OPEN_AT='?site=34' node tools/startup.js dist qa/cold
PERF_HTML=dist/index.html PERF_WIDTH=960 PERF_HEIGHT=540 PERF_PASSES=1 \
  node tools/perf/traverse.mjs 'http://127.0.0.1/?site=34'
node tools/perf/materials.js dist qa/materials '34@.4,34@1' 5
MERIDIAN_PROFILE=1 MERIDIAN_BUILD=qa/cpu npm run build
MERIDIAN_SITE=34 node tools/pacing.js qa/cpu qa/cpuReport 6 concourse,street,walk,drive,air .4
```

* `startup.js` records startup stages, JS long tasks, graphics calls and the first walk on a live clock. The WebGL counters add a measurement cost. A synchronous call can include time for earlier queued commands.
* `traverse.mjs` waits for actual readiness and sends keyboard events to a live page. Its report includes screenshots and frame intervals for each segment. Each mark starts a new interval. The first interval after a mark is discarded, so very short samples on slow devices need longer sections. Paused or stationary scenes can hold an image while still receiving animation callbacks. Use moving segments and inspect the screenshots. Repeat separately with `PERF_GL=1` to count active submissions and triangles.
* `materials.js` freezes the simulation and reads one pixel after each frame to include completion. The JSON records submitted triangles, material, render target, view and pass for each draw. An optional fifth argument lists comma-separated mesh-name patterns to withhold during additional diagnostic samples. Changes in other surfaces' occlusion and overdraw affect these differences.
* `pacing.js` uses a separate instrumented build. It advances simulation in 1/60-second steps with scene submission disabled. Its output includes CPU costs for startup, streaming, simulation and view culling. Nested costs overlap. This test cannot measure graphics performance.
