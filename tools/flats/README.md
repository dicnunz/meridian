# Street windows

Forty original model sets for Bellwether. These are views through the glazing. The playable Hall, residences, offices and other destinations use their own free-standing models and collisions.

A set is 3.62 m by 3.262 m high, with the street at zero and the back 4.083 m behind it. Build the walls and ceiling on layers 0 through 4. A room can have furniture at three depths on layers 5 through 7. The first layer is 3.471 m from the front, the middle layer is 2.164 m and the nearest is 0.817 m. Furniture uses a single perspective centre 5.721 m in front of the window. During lighting, the rays see all eight layers regardless of the projection being baked. Direct lighting integrates disc sources and indirect samples estimate occlusion and colour bleed across pieces.

The resulting WebP has two sets per row and eight plots per set. The 160-pixel pitch includes a duplicated five-pixel gutter on all edges. The browser generates premultiplied mip levels. The fragment shader in `src/borough/roomCards.js` intersects the returns and uses up to three additional texture reads. It draws moving silhouettes and fabric in front of the fitted surfaces. These layers do not give full 3D views behind the furniture. They keep the street geometry cost independent of the furnishings.

## Rebuilding

Requires a C++20 compiler with OpenMP, Embree 4 with ray masks and the WebP shared library. Set `EMBREE_INCLUDE` to the parent of `embree4`. The bundled image is all the game needs. Run these steps from the project root to change the scenes.

```sh
bash tools/flats/build.sh qa/glass
node tools/flats/rooms.js qa/glass/full.bin
OMP_NUM_THREADS=3 qa/glass/windows qa/glass/full.bin qa/glass/full.webp 160 3 28
qa/glass/contact qa/glass/full.webp 5 .5 244 > qa/glass/window.ppm
qa/glass/contact qa/glass/full.webp 5 -.85 244 > qa/glass/oblique.ppm
cp qa/glass/full.webp assets/flats.webp
```

For a quick proof use `160 2 5`. The last three numbers are plot pitch, square sampling grid and indirect rays per sample. Keep the frontages and the order of `guilds` in `src/borough/trades.js` in sync. A commercial address occupies the bottom four bits of the panel exposure attribute.
