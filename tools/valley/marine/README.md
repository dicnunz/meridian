# The two piers

The launch appears along the port side of Haven Pier and Aurora Quay. The original game already had boat control and a small screen. The east gate now leads from the machine hall to the crossbar at Haven. The deck of the T meets the gangway 1.041 m above datum. Walk along the pier beside the boat and use E. The switch to the boat follows the line over the gunwale to the actual seat. Use W and S for power, A and D for the wheel, Space to slow down, Shift to open up, and C to change the view. On the way back bring the boat alongside at 2 m/s or less. The crew can bring in either end first. The offer disappears if the swept hull would pass through a solid. A turn in the chase camera re-centres over the real throttle before the last step.

The reach on board is part of the same movement. The left glove closes on the 404 mm wheel. The lever was moved inboard to fit the seated pilot. The right palm travels with its pearwood handle. Both shoulders use a two-link arm solve. The opening fingers deform from the knuckles. The throttle, the reduction gear, the tachometer and the sound share the engine model. The voltage and oil indications are illustrative. The chart uses a local patch of terrain and actual roads, pier arms and passing boats. Rain and spray drive one wiper. The blade, swept arcs and return click use the same crank. The pilot is retained in the shadow pass from inside the boat.

The spring lines change length as the hull rises. These are animations driven by hull pose and the timing of casting off. They don't solve a line under load. Contact against large supports uses the hull outline including the steering leg. Fender response is an impulse model. The sea and propeller are approximations. No part of this is a navigation aid or a training simulator.

## Building the models

`node tools/valley/marine/plate.js assets/marine.bin 192` generates five indexed castings. It uses a C++20 compiler with OpenMP and Embree 4. Set EMBREE_INCLUDE to the header directory if it isn't on the compiler search path. The stock command links libembree4.so.4. The script measures the clearance of each side of the surface, stores positions relative to each mesh and compares the decoded indices, positions and normals against the originals. The near vessel has 82,324 triangles in the hull and equipment. The wheel, throttles, clothing, pilot and windshield are separate. The local pier has three distance ranges with 73,272 triangles up close. Distant versions use an index prefix. The generated file in the project is sufficient to play or rebuild the web page.

## Pressure wake

The waterline darkens at the actual beam of the launch, through pitch, heave and roll. A moving launch displaces two separate crests above that lake. The chine wave and central boil are driven by the contact history. A sharp reversal breaks the strip into sections. Each older crest can still expand while the boat comes back the other way. Strike at the bow drives both the sound and the spray. The spray uses instanced packets launched at a fixed cadence. Their release velocities include instantaneous heading, speed, heel and the local wave field. One packet may resolve to mist or several beads at a distance. This is a real-time approximation, with a finite history of five to six seconds. The separate twin-pontoon wake of the floatplane still stops on lift-off.

The supplied `assets/spindrift.webp` contains three channels of periodic turbulence and cellular coverage. To regenerate it on Linux with libwebp 7, run

```
g++ -std=c++20 -fopenmp -O3 tools/valley/marine/cavitation.cpp -l:libwebp.so.7 -o /tmp/m3-rolling-foam
/tmp/m3-rolling-foam assets/spindrift.webp
```

## Checks

Run the following from the root. Set SURVEY to the RGBA output of this build's surveyImage to reuse it across processes. Omit SURVEY to compute it again.

```
node tools/valley/marine/moor.js
node tools/valley/marine/sill.js
node tools/valley/marine/hand.js
node tools/valley/marine/motor.js
node tools/valley/marine/rouse.js
node tools/valley/marine/trim.js
node tools/valley/marine/return.js
node tools/valley/marine.js
node tools/valley/slipTrial.js
node tools/valley/slipKeys.js
node tools/valley/pilings.js
node tools/valley/underWay.js
node tools/valley/marine/render.js qa/works/tmp/port 960
```

The isolated inspector loads the same skin and hair assets as the main pass. To inspect the pilot from an external camera pass `'{"seated":{"power":14,"pitch":-0.18,"linked":true,"outside":true,"angle":[97.8,1.877,-25843.07],"target":[95.422,1.182,-25842.129],"fov":37}}'` as a JSON argument after the width and scan level `1`.

`slipKeys` sends browser events to the normal controls on the walk from the hall to the pier. It boards, changes camera, moors, boards again, accelerates into a port turn and stops. The Studio request `{"audit":"slipRoute","full":true}` repeats the walk on the full release with the production renderer and keeps the pictures.

The sill test projects the gangway and both piers onto the contact boxes using the source vertices plus closely spaced samples along the edges of larger triangles. It also checks the rails and walking surfaces. Boat contacts include 44 mm of fender space on each box.

The hand test samples the vertices against the nominal cross sections of the timber wheel and the grip on the throttle. It does not establish clearance against every stitch, buckle or curved spoke. The two camera tests include both approaches and both sides of the transition. Their update rates are simulated. The last tool isolates the launch and pier in WebGL. A plain background there is intentional. Pass `'{"wake":{"view":1,"drive":{"seconds":7},"linked":true,"boost":true,"outside":true,"angle":[3.195,4.33,7.16],"target":[0,0.4,0],"fov":52}}'` after the width and scan level for an exterior test above a neutral reference plane. The plane still follows the wave field. The full game adds weather, water, shadows, tone mapping and the rest of the station.

### From wheel to wake

The C switch runs on the same clock as the boat. During the pull the two reference views follow the boat axes and the orbit is applied after levelling the camera. Tapping C again reverses the pull. With reduced motion, a long lens, or a look over the shoulder from the seat, a cut avoids panning the world across the screen. The line for the chase view is tested against the dock deck, upper fittings and bridge supports. Low timber has finite height.

Run `node tools/valley/marine/lookout.js <survey.rgba>` for the camera moves and reversals. The script also measures how far outside the lens the head is when it is revealed. Run `node tools/valley/pilings.js` with SURVEY pointing at the same height map for the separate concrete clearance test.

On browsers with parallel shader compilation, approaching the cockpit or launch starts linking at most one new program after each submitted picture. The 3D scene and camera stay live. For the isolated WebGL check run `node tools/valley/marine/render.js qa/works/tmp/early 480 1 '{"prelink":true}'`. It compares the two render paths to their cold versions. It checks the final colour hashes and counts actual WebGL program links, including the separate cabin shadow pass. The extra water surface used by the test is built on demand. Timings in this fixture depend on the browser, graphics driver, and concurrent load.

### Cockpit materials

`node tools/valley/finish/palm.js assets/palm.bin 448` fits the 21,248 car and launch clothing vertices against the two rims and throttle using the same Embree setup. It traces 38,076,416 short rays over four poses per rig. Each unsigned byte quartet holds exposure in the straight, two locked and released positions. At play time the right hand follows the lever independently of the wheel. Compute is confined to a vertex interpolation, with no new texture, geometry, shader variant or draw call. This is an approximation of near occlusion. The marine direct shadow and the shadow of the hands on the controls are separate.

The generator needs to be rerun after changing the mesh profiles, steering geometry or grip solver. Verify packets with `node tools/valley/finish/checkGrip.js`. In the saloon and marine test rigs, inspect the cuff ribs, the perforated palm panel and the welt on the thumb at steering lock and in the chase view. Cloth yarn and raised seams fade at the pixel footprint.
