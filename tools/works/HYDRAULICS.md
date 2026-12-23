# Water on the engine floor

The static survey covers the 50.4 m hall and a narrow margin at 32 cells per metre. To rebuild the two drainage states, run `node tools/works/wet.js qa/works/tmp/bed install` with FFmpeg and a C++17 compiler. The input stone is the 10th tile of the existing foundry material bank. The red and blue channels of cistern.webp give the dry-weather and storm water columns. Green records a combination of sediment and the marks left as water recedes.

Nine measured drop paths start at roof steel, working pumps and a pipe sleeve. The droplet flight has quadratic drag and the timing of each landing determines the acoustic event and surface displacement. Airborne water from a shoe uses the position of each heel and toe. `tools/works/drips.js` traces the drop paths through the installed model.

The live water field is a rolling 48 Hz small-amplitude wave simulation. It inherits fixed boundary conditions from the survey. It approximates surface tension at wavelengths below the mesh spacing with short analytic packets. These capillary packets follow the local coverage mask. At camera cuts the short history is cleared. There is no need to step through every intervening surface. The static survey and pressure field deliberately have different jobs. The standing water does not deplete each time you disturb it.

Run the following from the repository root.

- `node tools/works/drips.js` for the geometry check.
- `node tools/works/ripple.js` for the impact clock, dynamic contact, wet boundaries, fixed-step invariance and warm CPU cost.
- `node tools/works/tread.js /path/to/heights` for the two-floor pedestrian and audio contact checks.
- `node tools/works/listen.js` for an offline room and stereo mix test in a browser.
- `MOMENT=4.219 TREAD=2 node tools/works/render.js qa/works/tmp/evidence footPressure,bead,locus,sparkle,impact 1248` for the close pressure wave and boot comparison. Omit TREAD for roof drops alone.
- In the development studio, submit `{"audit":"wetWalk"}` for a live route from wet paving onto dry stone. The test uses the movement keys, player gait, actual contact material, wet prints and draw path.
