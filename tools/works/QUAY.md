# Haven landing

The promenade and the engine floor share one coordinate system. A metre in the plans is a metre in the station. The camera faces negative Z when it looks down the main aisle from the delivery entrance. The lake wall crosses the floor at Z = −25.2.

The doorway, landing pillars, public benches and mooring heads have their dimensions in `src/works/portico.js`. The open leaves have separate angles. The player collision shape uses the same hinge origins as the rendering. A trolley 2.428 metres across can still round the door and reach the orchard lane.

The two vents have five pitched blades apiece. Their reference vertices use mechanism code seven in the camera and shadow passes. The second motion coordinate is the signed shaft position across the wall. Each pressure envelope uses the rotor angle retarded by the sound travel time from the wall. The hall and the lake hear different sides of the rain baffles.

## Window beds

The live eye now varies the contour resolution of each measured stand continuously. Close leaves have 33 cross sections with five points per section. The camera checks the real roots in nearby beds because the box around a trailing stem can extend several metres into the empty aisle. One axis at a time closes onto the next sparser outline. The rib, outline, tangent normal and plate coordinates move together. All 15 vertices used by shadows and the water reflection remain fixed throughout the transition. No individual plant vanishes at a cut.

## Verification

Run from the project root with the dependencies installed. Set EMBREE_INCLUDE to the parent of the Embree 4 include folder.

```sh
node tools/works/kinematics.js
node tools/works/coil.js
node tools/works/folds.js
node tools/works/sight.js
node tools/works/nursery/bank.mjs
node tools/works/traverse.js
node tools/works/clearance.js .056 --strict
node tools/works/closeSun.js
node tools/works/listen.js
node tools/works/sections.js
node tools/works/overlaps.js wharf,hawser,hitch,openDoors,upperBay,ceramic,scupper,portico,deckside,jetty 726
```

The overlap test checks visible faces at the selected poses. The clearance test samples standing points with a radius of 28 cm. The separate traverse test follows service lanes, upper and lower stairs, handrails and door stops with different support radii. The rope test measures segment spacing, clearance to the base plate and contact around the drum.

## Rebuilding after changes

Run `node tools/works/drape.js` to change the cut and drape of the cloth. The packed positions in `src/works/folds.js` are consumed directly by the game. The offline solver has a rotated backrest collider.

Recompute the static lighting after changing the drawings or furnishings. The full bake also traces the directional field in REFLECTIONS.md.

```sh
bash tools/works/bounce/solve.sh qa/works/tmp/wakeLight 18 3584 108 4
node tools/works/bounce/register.js qa/works/tmp/wakeLight
npm run build
```

Keep the angular reflection image, all three irradiance images and `src/works/sheet.js` together. The worker checks the packed chart against the geometry before uploading the buffers. The isolated lighting survey deliberately omits distant scenery. Verify the lake, sky, foliage and full postprocessing inside the built game.
