# Plant surface library

Run these from the source root. The default cache is `qa/works/tmp/flora`. Set NURSERY to change the scratch directory.

```sh
node tools/works/nursery/harvest.mjs calathea_orbifolia_01:Diffuse,Alpha,nor_gl,arm anthurium_botany_01:Diffuse,Alpha,nor_gl,arm shrub_04:Diffuse,Alpha,nor_gl,arm searsia_lucida:Diffuse,Alpha,nor_gl,arm periwinkle_plant:Diffuse,opacity,nor_gl,arm nettle_plant:Diffuse,dry_diff,Alpha,nor_gl,arm
node tools/works/nursery/press.mjs install
node tools/works/nursery/specimens.mjs
node tools/works/botanical.js
node tools/works/nursery/scuff.mjs
MERIDIAN_MESA=1 node tools/works/nursery/scanView.mjs
```

The source manifests identify each scan. See CREDITS.md for attribution. The atlas and 34-texel rows must be built together. Each row stores 33 measured transverse sections followed by its UV transform. The largest leaves have twice the texel density. The final proof draws the extracted profiles at uniform scale so missing sections and orientation errors are easy to spot.

The WebGL tray prints the normal, opacity and colour coverage, and fails if a misplaced atlas loses visible leaf area. It requires Chromium and a writable `qa/works/tmp/flora` directory. The motion test checks the scanned contours against the underlying tiles, the collision shapes and two walking replays at different refresh rates. `sillWalk` runs the foot-contact test inside the full game through the valley studio.
