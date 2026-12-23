# The two piers

The launch appears along the port side of Haven Pier and Aurora Quay. The original game already had boat control and a small screen. The east gate now leads from the machine hall to the crossbar at Haven. The deck of the T meets the gangway 1.041 m above datum. Walk along the pier beside the boat and use E. The switch to the boat follows the line over the gunwale to the actual seat. Use W and S for power, A and D for the wheel, Space to slow down, Shift to open up, and C to change the view. On the way back bring the boat alongside at 2 m/s or less. The crew can bring in either end first. The offer disappears if the swept hull would pass through a solid. A turn in the chase camera re-centres over the real throttle before the last step.

The reach on board is part of the same movement. The left glove closes on the 404 mm wheel. The lever was moved inboard to fit the seated pilot. The right palm travels with its pearwood handle. Both shoulders use a two-link arm solve. The opening fingers deform from the knuckles. The throttle, the reduction gear, the tachometer and the sound share the engine model. The voltage and oil indications are illustrative. The chart uses a local patch of terrain and actual roads, pier arms and passing boats. Rain and spray drive one wiper. The blade, swept arcs and return click use the same crank. The pilot is retained in the shadow pass from inside the boat.

The spring lines change length as the hull rises. These are animations driven by hull pose and the timing of casting off. They don't solve a line under load. Contact against large supports uses the hull outline including the steering leg. Fender response is an impulse model. The sea and propeller are approximations. No part of this is a navigation aid or a training simulator.

## Building the models

`node tools/valley/marine/plate.js assets/marine.bin 192` generates five indexed castings. It uses a C++20 compiler with OpenMP and Embree 4. Set EMBREE_INCLUDE to the header directory if it isn't on the compiler search path. The stock command links libembree4.so.4. The script measures the clearance of each side of the surface, stores positions relative to each mesh and compares the decoded indices, positions and normals against the originals. The near vessel has 82,324 triangles in the hull and equipment. The wheel, throttles, clothing, pilot and windshield are separate. The local pier has three distance ranges with 73,272 triangles up close. Distant versions use an index prefix. The generated file in the project is sufficient to play or rebuild the web page.

## Checks

Run the following from the root. Set SURVEY to the RGBA output of this build's surveyImage to reuse it across processes. Omit SURVEY to compute it again.

```
node tools/valley/marine/moor.js
node tools/valley/marine/sill.js
node tools/valley/marine/hand.js
node tools/valley/marine/motor.js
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

The hand test samples the vertices against the nominal cross sections of the timber wheel and the grip on the throttle. It does not establish clearance against every stitch, buckle or curved spoke. The two camera tests include both approaches and both sides of the transition. Their update rates are simulated. The last tool isolates the launch and pier in WebGL. A plain background there is intentional. The full game adds weather, water, shadows, tone mapping and the rest of the station.
