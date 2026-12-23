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
