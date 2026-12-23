# Steam admission and the power train

In the pumping hall, walk up to the red handwheel beneath the gauges on any of the three working engines. Face it and use E, the gamepad action button or the local touch control. From a steady stance within arm's reach, the operator opens the glove, slides it around the spindle and starts to turn after 384 ms. The handwheel travels for 1.081 seconds. You can reverse it after that stroke even while the engine is still slowing. The isolated third engine stays out of service.

## Grip and stance

The shoulder and elbow share the hiking and torch rig. The hand holds the spinning grip around the rim with 303 mm and 259 mm upper and lower links. A shift at the waist makes room to bend the elbow. The angular travel is over one turn. The outer sleeve of the grip spins freely as the valve moves so that the palm stays upright. The spindle reaches 89 mm out from the plane of the rim. The wardrobe vertex program, cast shadow and wet-floor mirror all use the same glove shape.

The action retains its wider targeting distance. A moving player, a crouch or an occupied hand can operate the wheel outside the glove pose. Backing away or turning aside can release the grip without cancelling a stroke.

Run `node tools/valley/crankProof.js` for the arm lengths, reach, timing, mesh groups and handle tracking across all three working engines. Run `node tools/valley/crankFit.js` for a separate sweep of the moving leather vertices against the contour of the valve. The latter checks vertex proximity to an analytic profile. It can miss small contacts inside a triangle.

## Motion and sound

The wheel cuts steam first. Pressure, rotor speed, water at the outlet and the spray tail have their own delays. Integrating the smooth speed curve gives the exact crank angle. The solver accumulates turns in double precision and reduces each phase into its own period before sending it to WebGL. This preserves precision in long sessions. A short timestamped history lets a parcel of vapour pass a stopped machine, or a slug of water reach the pool after the outlet has gone dry. The engine room mix shares the same admission records.

The two throws are a quarter turn apart. Each big end, link and crosshead rotates or slides about the centres in `crank.js`. The outer shaft carries the lower pulley. Its open belt follows two straight tangents and two circular arcs. The upper wheel, the riveted joiner, the stitches and the rubbed leather use the same displacement. The jointed flyballs govern the height of a sliding sleeve. Their position follows quasi-static force balance, with a stop at low speed. This models the visible response of a regulator. It does not simulate the thermodynamics of a boiler.

## Visibility

The split journals have both a direct shadow pass and a periodic visibility model. The second model is made once for each vertex on one press. The other three use the same coefficients with their own crank angles. An ambient term and the first sine and cosine coefficients represent the effect of surrounding metal. Two additional sets of coefficients, up to the second harmonic, model the two local lamps. Twelve bytes per vertex include the mean levels of those lamps as two four-bit fields. The GPU reconstructs the three curves in the vertex program. This is a low-order approximation. Sharp sunlight also uses live depth maps.

The drive belt, fluid and flyball assembly are outside the periodic model. They either have a different period or depend on speed. Their moving surfaces have their own transforms, and the solid parts cast live shadows. The drawing range on the main and depth passes uses conservative swept boxes. These include the entire path of the splice on the belt.

## Checking the installation

From the project root run

```sh
node tools/works/kinematics.js
node tools/works/admissionProof.js
node tools/works/driveCheck.js
node tools/works/contactMotion.js 256 0,1,2,3 --all --strict
node tools/works/wattFit.js 512 --all --strict
node tools/works/sections.js
node tools/works/journalLight.js --check
MERIDIAN_MESA=1 node tools/works/bearingProof.js 44
MERIDIAN_MESA=1 node tools/works/admissionAudio.js
MERIDIAN_MESA=1 node tools/works/vapourCheck.js
```

The native checks require a C++20 compiler, OpenMP and Embree 4. Set `EMBREE_INCLUDE` if needed. The moving contact tests intersect triangle edges against the other rigid bodies in their own frames. They sample the motion and reject grazing contact under 0.24 mm. Coincident parts of the same rigid body, fasteners inside their parent casting and the flexible joiner are outside that test. `driveCheck.js` tests the joiner against the pulley envelopes. `bearingProof.js` reads positions, normals, texture travel and visibility back from the production vertex shader using WebGL 2 transform feedback.

After changing the geometry, rebuild the journals and then run the independent diffuse and angular solves in QUAY.md and REFLECTIONS.md.

```sh
node tools/works/journalLight.js 80 192 --install
node tools/works/journalLight.js --check
```

To exercise a live pump from the packed site, build the game, start `tools/valley/studio.js` at the intake, and enter `{"audit":"steamCycle","unit":3}`. The audit approaches the wheel with keyboard input, closes it, waits in simulation time, opens it from the on-screen button and checks agreement across all render passes. Use a fresh unit or page for a second test.

## Auxiliary boards

The six cubicles in the fitters' shop receive two secondary supplies. Each of the four outer ammeters follows one pump's auxiliaries, including a small fluctuation on the two delivery strokes. The shaft is driven by steam. Closing the handwheel cuts steam first, then auxiliary demand falls as delivery ceases. The idle third set draws no current. Two sets of instruments on the centre cubicles read the loaded voltages and the real power inferred from feeder current, secondary voltage and power factor. In particular both voltmeters remain live with every engine isolated. The feeder model approximates the electrical load.

The index plate, meter movement and pilot light use the six physical centres in the survey. The three electrical scales have different arc limits from the pressure gauges. Their sectors occupy a spare part of the same typography sheet. The register and configuration of each light chart remain unchanged. Rebuild lettering with `node tools/works/print.mjs`.

Run `node tools/works/feederProof.js` to check the painted areas, connections, direction of travel, conservation of power and range across simultaneous closures and reversals. The `feederCycle` studio audit uses real key events. It aims a test camera at the bank and projects the lamp centres back onto the screen to check the actual change in red and green light.
