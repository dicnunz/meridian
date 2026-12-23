# Masonry and paving

The survey is in metres. See the quay and pump hall from either side of the north doorway at mid-morning for brick and ashlar, or follow the glazed border beside the tailrace in afternoon light for quarry tile.

## Relief

`fractures.cpp` fires sixteen half-metre samples at four times their stored linear resolution. It propagates separate fractures from corners, joints and impact points and rasterises the loss, then filters physical depth before differentiating it. The lossless WebP has eight extended texels on each side of each sample. The first two channels represent the tangent slopes of that relief. The third holds depth over 12 mm. The shader rotates derivatives, relief and view with the sample and limits travel near the guard. A deep cut collects standing water sooner. The smaller inlaid border keeps its own joint pattern.

`laidBrick.js` stores the bed and head joints in the 960 px factory brick plate from `pigments.mjs`. A common bond has one header course in six. Each visible face selects a measured source rectangle independently. Elevation compensation comes from the median of each bed so the parallax march sees the same neutral height across unlike scans. The local shape and pigment of the face survive the adjustment.

`arris.js` records linear edge distances only on flat convex quads with a recoverable projection. Two distances per corner are already zero. The remaining two replace the planar UVs after charting, without increasing the vertex record. Each quad retains its four original vertex IDs through section sorting. The vertex program recovers both the material projection and the four distances. Tangential joins are suppressed and irregular edges catch highlights at grazing angles. A twisted or custom-mapped face keeps its original UVs. This is surface shading on the original collision and lighting geometry.

## Checks

Run from the project root with the same local Chromium as the game tests.

```sh
node tools/works/quarry.js
node tools/works/quarry.js --compare
node tools/works/arrises.js
node tools/works/bond.js
node tools/valley/tileCheck.js
```

The first test decodes the shipped plate with ffmpeg, verifies all guards, measures slope disagreement and renders the actual sampling function at six scales. The optional binary comparison uses GCC 14.2 on x86-64. Use `--generate` when intentionally updating the release plate. The remaining checks read back the cut geometry with WebGL2 transform feedback, sweep the brick shader over two crossing walls, and compare the surface and tool arrays on both browser packing paths. Set `MERIDIAN_MESA=0` to repeat the WebGL checks on the alternate CPU renderer.
