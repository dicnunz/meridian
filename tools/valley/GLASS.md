# Glass and rubber

The first moving image on a droplet comes from the colour in the active render target immediately before the transparent batch draws. The view ray refracts into a rounded cap, then out through the pane. The projected offset is limited by the four edges of a pane. Rays near the critical angle pick up a reflected image. The normal at the edge is averaged across a pixel, which keeps highlights from blinking on a moving train. Body paint uses the same cap with a rough coat and a reflected view of the street.

The local water field lives in `src/valley/runnels.js`. Static beads pin until runoff wins, coalesce, leave a trail and lose volume. There is one field per class of surface in range. Separate panes offset the field. This is a repeated finite patch, not an all-weather simulation of the whole building. At the limit of range an away-and-back cut in rain primes a new field. Deflection is screen-space, so disocclusion, reflection behind the camera and multiple layers are approximated. Distant glass only reflects. No screen readback is involved in play.

`src/motors/cabin/sweep.js` is the motor and two reservoirs, each divided along the blade into twenty sections. The windshield coordinates, contact path and span used by the mechanical model, cleared film, angled jets off the tips and shadows share one drawing. A blade in contact with the pane follows the triangulated surface of that specific car. The mirror has its own rake and is mounted inside the glass on a bonded pad.

## Reproducing the checks

Run from the project root with Node and Chrome available to Playwright. Set `MERIDIAN_MESA=1` to exercise the Mesa path on a compatible host.

* `node tools/valley/dropProof.js` exercises the liquid budget, pinning and reproducible rasterisation.
* `node tools/valley/windowProof.js` checks the actual WebGL copy, including render targets using half floats and multisampling. The following draw must still write to its original framebuffer.
* `node tools/valley/squeegee.js` checks clearance at the previous and current motor angles, pickup, carry, release, drainage and parked state.
* `node tools/valley/rubberProof.js 164` measures animated vertex outputs against a separate solution of the triangle surface.
* `node tools/valley/mirrorFit.js` checks all eight rear-view assemblies. Rebuild the ambient visibility bank after a topology change.
* `node tools/valley/eaves.js` evaluates above and below the roofs, pit and foot level, every 62.5 mm on a 48 by 80 metre survey. It covers the arched landing, gables, receiving shed and watch room. Edge splash and individual holes in the roof are separate effects.
* `node tools/valley/link.js motors windows driver weather` links the production materials in Chromium. Check the interior mirror, entering a car on a rainy street, one reversal, a glance through the side window, and moving close to a window in both the Waterworks and a city concourse on the full build too.

## Inside the car

A ray strikes the actual curved windscreen, reflects and meets the pressed upper deck of this particular dashboard. In the workshop the deck triangles are rasterised at a 3.625 mm pitch. Only the active car uploads a 512 by 192 map. Its two normal components, visible brightness and height let the ray refine the intersection with a louver, a seam or an instrument cover. A weaker displaced return approximates the other side of the laminate. Shadows from the cabin sun map fall across these surfaces too. The top projection has no second depth layer. It omits the steering wheel, people and the undersides of overhangs in the reflection.

For the interior and wing mirrors, the viewer's movement relative to a piece of glass changes which part of the rear view is visible. They still share a wide rear camera. Full quality draws a fresh view. On the fast path any intermediate views are reprojected by rotation, curvature and translation using the captured depth. Turns over 0.055 radians, major changes of grade and translations over 1.94 m, a change in weather or light above the threshold and non-advancing clocks force a new capture. Depth is from the most recent image, so a vehicle moving independently can still skip between captures. The mirrors don't have a view behind an occluder.

* `node tools/valley/returnProof.js` transfers all eight geometry packets and walks a bundle of rays over each screen from three driving postures.
* `node tools/valley/rearProof.js` checks the projection against independent survey points and 24-bit quantised depths across frame intervals and camera cuts. The precision bound is for fixed points at known depth. The presentation intentionally limits measured translation near cars.
* The `laminate` studio test overlays a control in which reflection rays miss the dashboard. Each cockpit uses the same windscreen, exposure, time, sky and road for both renders. The `rolling` test records each use of the intermediate rear projection.

## Looking in from the street

Each full-detail body owns two outer wiper blades with flexible pressure strips. In the player's car the phase follows the cabin motor through a camera cut. Other moving cars have individual offsets. Empty vehicles park both arms. At each sample the lip sits on a triangle of the extended windscreen, sampled after the wheel station adjustment. Exterior droplets use the time since the most recent pass as a statistical approximation to the fluid in the cockpit. The mount for the centre mirror, the outer housing and the heater lines on rear glass are part of the car too.

The fallback reflection map contains eight pairs of local surveys made at midday and after dark. Nearby street facades and traffic are projected separately. The panorama cannot capture motion or the precise view from every vehicle. To re-survey after changing the environment, build first and run `node tools/probes.js`, then rebuild. Each panorama uses six square views at one instant, with actors, lens effects and the exterior of the player's car omitted. The atlas generator checks all sixteen locations and times before packing the file.

* `node tools/valley/pinion.js` measures clearances and motion from packed bodies and glass.
* The studio audit `linkage` crops the rendered driving view, records the uniforms in each vehicle draw and checks for a full stroke, continuity through the cut and a return to rest after rain.
