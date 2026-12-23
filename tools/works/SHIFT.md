# Engineer’s watch

The watch office occupies the landward end of the west aisle. The note on the writing desk refers to the same night packet as the poster and the schedule at the landing. The brass fan turns in the window. Its yaw drives the vane rig, the cone of displaced motes and the pressure envelope heard in the room. The spout and cup use small ellipsoidal volumes in the same depth pass as the condensing steam. The kettle sound and the flow use the same thermal cycle. For an A/B comparison visit the `spout` pose at 4 and 38 seconds.

The trim, woven rug, sleeves, copper work, pages and little gold instrument scales sit in the same coordinate system as the castings. One metre is one unit. Keep the exterior and the feet solve in sync with these changes.

## Fabric

* Run `node tools/works/tailor.js` to reproduce the pinned body in `src/works/pattern.js`. The solver uses rounded chair proxies. The shipped file stores positions at 1/16 mm precision. The jacket is static after it settles.
* `node tools/works/sleeve.js --strict` evaluates normals on the cut pieces and checks those pieces, the turned cuffs, flap, collar and badges for intersections. The seam cord and button threads intentionally go through the weave. The hanger points on the top edge correspond to the watch chair in `floorplan.js`.
* `node tools/works/weave.js --strict` checks all drapes, support contacts on the cargo, neighbouring light coordinates at four resolutions and positional continuity across both closed sleeves.
* The body, pocket and sleeves use four contiguous regions in one draw. Vertices down the centre of an underarm seam use different texture coordinates but the same irradiance. The transport pass filters in the local coordinates of each piece and wraps at the two closed edges.

## Vapour

The integration order is a per-instance attribute. Providing just one scalar per draw with the default divisor leaves all remaining instances without a layer count. The regression check verifies buffer coverage, then uses an additive render target to check fragments and integrated light at three quality levels. It places the camera by the kettle at both ends of the thermostat cycle and tests the pressure jets, gland, cups and long views. The fragment count includes regions behind opaque walls. It is an upper estimate of overdraw, separate from the frame time measured in the game.

## Verification

Run the following commands from the repository root. `tools/works/QUAY.md` covers solving and registering a new set of irradiance plates after changes to any drawing or fixture.

```sh
node tools/works/rotating.js
node tools/works/kinematics.js
node tools/works/stores/contact.js --strict
node tools/works/clearance.js .062 --strict
node tools/works/art.js
node tools/works/traverse.js
node tools/works/vapourCheck.js
node tools/works/listen.js
MOMENT=4 node tools/works/render.js qa/works/tmp/nightDesk office,collar,rank,spout,lamplight,dialTone,brassFan 1232
```
