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

Most tests intercept a local page request and respond with the game file. Others use a one-file loopback server, a standalone document or isolated fixtures. Allow local loopback for these tests. The validator sets the build directory automatically. `npm test` starts its own server for `dist/index.html`. Use `MERIDIAN_BUILD` to point at another build.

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
| `live.js` | Exercise the ordinary game in a 1280 by 720 window with sound. Walk at all six quality settings, fly, drive, ride the express, visit the rainy waterfront, fair and harbour, then take a balloon ride. |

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

The game works without rebuilding the guide, panoramas or films. Prepared maps, thumbnails and stills for the two guide editions are included. See [guide production](guide/README.md) for the book and [credits](CREDITS.md) for the asset licences.

### Guide and panoramas

```sh
node guide/book.js
node guide/print.js qa/guideProof
python3 guide/check.py qa/guideProof
MERIDIAN_MESA=1 node lookouts/capture.js dist qa/plates360 2048
node lookouts/assemble.js qa/plates360 Meridian-360.html
node lookouts/assemble.js qa/plates360 Meridian-Pocket.html --pocket
node lookouts/project.js qa/projectionTest
node lookouts/check.js Meridian-360.html qa/lookouts
node lookouts/check.js Meridian-Pocket.html qa/pocket
node lookouts/indexCheck.js Meridian-360.html qa/index
node lookouts/indexCheck.js Meridian-Pocket.html qa/indexSmall
```

The gallery assembles 20 views. Each record contains one thumbnail and six square renders with overlap, camera metadata, hashes and a fixed eye. The packer checks the shared build ID and lenses. Use a fresh output folder when changing the world. The smaller viewer uses ImageMagick to resample the original faces. The synthetic projection test compares each displayed pixel with a known 3D direction. Check the standalone document as well as the fixture. The gallery itself needs only a 2D canvas. The index checks cover touch and keyboard selection, including returning to arrow navigation after closing the sheet, the angle sent to the game, auto-pan and downloaded crops.

```sh
node lookouts/spheres.js qa/spheres 8192
python3 tools/bundle.py spheres Meridian-photospheres.zip
```

The optional 8K exporter needs FFmpeg and the six full faces per place under `qa/plates360`. It averages four subpixel rays in each output pixel and blends the overlap of neighbouring faces. It decodes the written JPEGs and checks independent samples on all six faces, including the longitude wrap. The package builder verifies dimensions, GPano metadata and hashes.

### In-game photography

```sh
node tools/fitGlobe.js dist qa/globeFit
node tools/globeGestures.js dist qa/gestures
MERIDIAN_MESA=1 node tools/photowalk.js dist qa/photowalk
python3 tools/exposures.py qa/photowalk --zip Meridian-4K.zip
MERIDIAN_MESA=1 node tools/photosphere.js dist qa/palmProof keys
MERIDIAN_MESA=1 node tools/photosphere.js dist qa/portProof touch
node tools/viewGlobe.js qa/palmProof qa/portProof
python3 tools/printGlobe.py qa/palmProof qa/portProof
```

These steps test the optional panorama in Photo mode, including cancellation, drag and zoom, two kinds of download, restoration of the ordinary camera and WebGL error state. The photo walk uses eight known viewpoints, holds the simulation clock and works the Photo mode controls to export 3,840 × 2,160 captures. Append viewpoint names, for example `dawn court ridge`, to run a shorter selection. `exposures.py` uses Pillow to inspect the JPEGs, colour range, EXIF lens tags and dimensions. Omit `--zip` for a partial walk. A separate touch fixture tests quick button taps after a high-velocity swipe. The independent viewer reopens the downloaded HTML without WebGL. The print inspector uses Pillow and NumPy to compare the decoded JPG and the six source faces, including both poles.

### The Hours Between

```sh
MERIDIAN_BUILD=dist MERIDIAN_MESA=1 node film.js scout 864 0
MERIDIAN_BUILD=dist MERIDIAN_MESA=1 node film.js picture 2304 30 0 25
python3 tools/chamber.py
python3 tools/evening.py
python3 tools/hours.py qa/picture qa/noon/film.wav Meridian-The-Hours-Between.mp4
python3 tools/travel.py Meridian-The-Hours-Between.mp4 Meridian-Travel.mp4
node tools/filmAudit.js Meridian-The-Hours-Between.mp4 qa/masterReview
node tools/filmAudit.js Meridian-Travel.mp4 qa/travelReview
node tools/projection.js Meridian-The-Hours-Between.mp4 Meridian-Travel.mp4
MERIDIAN_MESA=1 node tools/printTour.js dist qa/linkedTour
```

The scout command produces a few frames per scene. A full 30 fps render involves 3,750 frames. It can take hours on software WebGL. Separate commands may render ranges with the first shot included and the last excluded. Supply `qa/picture/widths.json` with 25 widths to override the default by shot. The distribution master used widths from 2,064 to 2,560 pixels before the 1080p finish. Its negative predates the harbour expansion. A render from newer sources can show changes in the scenery.

FFmpeg and ffprobe are required for film finishing and analysis. The orchestral render needs Python scientific audio packages and an initial download of CC0 samples via `tools/chamber.py`. The game already includes mixed stems. Use `python3 tools/evening.py --bundle` only to replace those assets. The master has 25 chapters and a timed English sound caption track. The audit extracts SRT and WebVTT. The last two checks also use the separately encoded compact print. You can supply custom file paths to `tools/printTour.js` after the build and output folders. Both prints must retain the screenplay's exact duration, chapter names, metadata and dimensions. Fast-start MP4 files carry the track list near the front.

The linked player test enters through the real front door, selects local media in the scene index, checks a rejected wrong file, seeks through the film, returns to play and switches back to the live tour. The real-time video clock is independent of 3D performance. During linked playback, the video supplies the picture and the game keeps its synchronized music and environment stems.

### Archives

```sh
python3 tools/bundle.py portable Meridian-offline.zip --film Meridian-Travel.mp4 --captions qa/masterReview/English.srt
python3 -m zipfile -e Meridian-offline.zip qa/unpacked
python3 tools/portable.py qa/unpacked/Meridian
MERIDIAN_MESA=1 node tools/portableSession.js qa/unpacked/Meridian qa/playbackSession
MERIDIAN_MESA=1 node tools/guideSession.js qa/unpacked/Meridian qa/guideSession
python3 tools/bundle.py source Meridian-source.zip
```

Append `gallery` or `game` to the `portableSession.js` command to test only that launch path. With both omitted, it checks the panorama link into live play, then opens the game again from a fresh profile. The portable command above pairs the travel print with the two sidecars extracted by the master audit. Omit `--film` to build without those three files. The game and the picture viewer read no unrelated local files. The launcher serves an exact list of HTML names on loopback only. It does not serve movies. The in-game MP4 chooser reads the visitor's selection through a local blob URL.

The archive tool reopens every entry and compares its hash with the source data. The source build excludes working captures, working notes, raw verification logs, private recovery material and platform-specific npm installations. Install dependencies with `npm ci` in the extracted directory before rebuilding.

For a full release, `python3 tools/distribution.py --write` rechecks the offline, source and panorama ZIPs, compares both films with their decode reports, compares captions and writes `Meridian-SHA256.txt`. If `Meridian-4K.zip` is present, it also checks all eight exported pictures and compares the separate `Meridian-Dawn.jpg` with the first photograph. It expects the same file names and test reports as the distribution. Preserve the root-level copy of the game as `Meridian.html`, the guide as `Meridian-Field-Guide.html` and `.pdf`, and both master sidecars as `Meridian-The-Hours-Between.srt` and `.vtt`. From a Mac with all listed downloads in one folder, `shasum -a 256 -c Meridian-SHA256.txt` verifies the set. For one file, use `shasum -a 256 Meridian-offline.zip` and compare the result to its line in the text file.

## Interpreting results

See [release checks](VALIDATION.md) for the scope of the recorded tests. A route test samples specific approaches and velocities. It does not guarantee collision-free travel from every angle. A simulated control test covers state transitions while a live test exercises actual scheduling. Neither directly predicts performance on a particular laptop. Check frame pacing and GPU memory on the intended device before claiming a frame-rate target.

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
