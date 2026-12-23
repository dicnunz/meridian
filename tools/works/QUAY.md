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

## West workshop

The service entrance, loading bay and doors to the engine floor are on fixed survey marks. The workbench, lower shelf, sill and hanging rail use the same reference. The drill body comes from the packed stock. Its plug sits partway up the wall, so the bench carries a raised power socket at that height. The fit test samples the actual three pins from the unpacked model.

A wire cage over the pattern trolley surrounds a 79 mm source. It is one of 71 lights in the indirect solve. Glossy surfaces see an area light at that same point, and the volume integrates its intensity over the beam segment. The noticeboard curves are part of the light solve. Check the decoded lamp bank over the curled sheets after a bake.

```sh
node tools/valley/shopFit.js
node tools/works/overlaps.js workSill,workOil,workRack,workLight,workFuses,workKeys,workTips,workGloves,workLegs 1272
node tools/works/lamplight.js
```

The browser checks for the switchboard and working clearances can run in the same fresh studio. Start from the intake. The first check switches number two off and on at the control itself, then measures the indicated current, line power and pilot lens colours.

```json
{"audit":"feederCycle","out":"panelB","frozen":true}
{"audit":"benchProof","out":"shopA","frozen":true}
```

## East gate

The sliding fit between the end posts at the east apron and the west face of Haven Pier follows a double bend. `pierWay.js` supplies the rail, foot and boat contacts. The bridge drops 1.919 m across a horizontal span of 17.68 m. Each of twelve panels carries eight tapered boards. Every board top receives floor chart density, even at the water end where most surfaces would be submerged. The four bronze guards enclose live light sources in the indirect solve.

Use `node tools/works/lamplight.js` to check the brightness of the deck under each guard against the midway span in the final compressed bank. The service ramp across the other apron follows the same split as the terrain survey. Check its interpolation along both possible diagonals of each slab.

```sh
node tools/valley/forecourt.js "$SURVEY"
node tools/valley/slipKeys.js
node tools/valley/slipTrial.js
node tools/valley/fromDoor.js
```

The slip tests check player support at walk and run speeds on the way to the pier. The Studio audit records the same path from inside the engine hall and follows the passage to the helm and onto the lake.

```json
{"audit":"slipRoute","out":"east","full":true,"frozen":true}
```

## Rebuilding after changes

Run `node tools/works/drape.js` to change the cut and drape of the cloth. The packed positions in `src/works/folds.js` are consumed directly by the game. The offline solver has a rotated backrest collider.

Recompute the static lighting after changing the drawings or furnishings. The full bake also traces the directional field in REFLECTIONS.md.

```sh
bash tools/works/bounce/solve.sh qa/works/tmp/wakeLight 18 3584 120 4
node tools/works/bounce/register.js qa/works/tmp/wakeLight
npm run build
```

Keep the angular reflection image, all three irradiance images and `src/works/sheet.js` together. The worker checks the packed chart against the geometry before uploading the buffers. The isolated lighting survey deliberately omits distant scenery. Verify the lake, sky, foliage and full postprocessing inside the built game.
