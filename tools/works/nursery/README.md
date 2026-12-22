# Plant surface library

Run these from the source root. The default cache is `qa/works/tmp/flora`. Set NURSERY to change the scratch directory.

```sh
node tools/works/nursery/harvest.mjs calathea_orbifolia_01:Diffuse,Alpha,nor_gl,arm anthurium_botany_01:Diffuse,Alpha,nor_gl,arm shrub_04:Diffuse,Alpha,nor_gl,arm searsia_lucida:Diffuse,Alpha,nor_gl,arm periwinkle_plant:Diffuse,opacity,nor_gl,arm nettle_plant:Diffuse,dry_diff,Alpha,nor_gl,arm
node tools/works/nursery/press.mjs install
node tools/works/nursery/specimens.mjs
node tools/works/botanical.js
node tools/works/nursery/scuff.mjs
node tools/works/nursery/clearance.mjs
MERIDIAN_MESA=1 node tools/works/nursery/canopy.mjs --strict
MERIDIAN_MESA=1 node tools/works/nursery/scanView.mjs
```

The source manifests identify each scan. See CREDITS.md for attribution. The atlas and 34-texel rows must be built together. Each row stores 33 measured transverse sections followed by its UV transform. The largest leaves have twice the texel density. The final proof draws the extracted profiles at uniform scale so missing sections and orientation errors are easy to spot.

The WebGL tray prints the normal, opacity and colour coverage, and fails if a misplaced atlas loses visible leaf area. It requires Chromium and a writable `qa/works/tmp/flora` directory. The motion test checks the scanned contours against the underlying tiles, the collision shapes and two walking replays at different refresh rates. `sillWalk` runs the foot-contact test inside the full game through the valley studio.

The stillhouse checks cover the solid copperwork, terracotta, flowering parts and the surrounding walk. The canopy pass captures the vertex program directly in WebGL through transform feedback at six moments in the draft cycle. It checks the live surface against the glass, mullions, piers, ground and the reserved aisle. Use the `--strict` flag after changing placements.

## Training the growing plants

All seven thousand live leaves are instanced from the same measured strips. A build-time tool adjusts each crown's growth around neighbouring plants. Rerun it after changing flower heads, planting, hardware or the contour deformation. The compiled game reads only the adjustments in `spring.js`.

```sh
node tools/works/nursery/train.mjs install
node tools/works/nursery/clearance.mjs
node tools/works/botanical.js
MERIDIAN_MESA=1 node tools/works/nursery/contacts.mjs
node tools/works/nursery/border.mjs install
node tools/works/clearance.js .087 --strict
```

The trainer voxelises the vessels, petals and stems in 1 cm cells. It tries a range of orientations and sizes about the attached growing point and keeps the closest permitted arrangement. The verification uses independent Chromium transform feedback and Embree 4 segment intersections along triangle edges, including the edges of the curved surfaces. Set EMBREE_INCLUDE to the parent of the embree4 headers. Run the same test with `--raw` to measure the uncorrected layout. The report counts affected leaves across all sampled poses, with one count per category. It checks every blade against the vessels, flower clusters and broad leaves. Fine leaflets can still overlap one another, and the test does not cover every moment in time.

## Soil, lichen and damp masonry

```sh
node tools/works/nursery/harvest.mjs {yellow_flower_mulch,concrete_moss,worn_mossy_plasterwall,mossy_rock}:Diffuse,nor_gl,arm,Displacement:1k
node tools/works/nursery/humus.mjs install
MERIDIAN_MESA=1 node tools/valley/tileCheck.js
```

The layers occupy the last two slots of the scan array. Their channels store colour and roughness, then slopes, height and ambient occlusion. The additional 7.4 MB at full resolution scales to 1.8 MB and 0.46 MB in the other two modes. The tile check compares every byte against the alternate packing path.
