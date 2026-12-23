# Light in polished fittings

The brass and steel reflect their surroundings even at angles where the image plane does not include the windows. This is an approximation. The reflections use the fixed architecture and furnishings and blend across neighbouring sample positions. They do not include the player, vehicles, a moving wheel or other animated objects. The wet floor continues to use a separate camera for moving objects and direct reflections. The sun and local lights have their own analytical highlights.

## Directional light

1. Bake the full transport calculation in QUAY.md. Solves with 72 or more diffuse samples run the angular calculation automatically. For a fast lighting experiment, use `ANGULAR_RAYS=0` and the isolated camera harness. The installer requires a complete angular field.
2. To regenerate only the angular field against an existing calculation, use `bash tools/works/bounce/gloss.sh qa/works/tmp/fitFinal 4` while that directory still contains the matching forms.bin, sheet.json and three raw RGB irradiance banks. The last argument is the number of subdivisions along each edge of a texel.
3. Register the banks and angular image in one transaction with `node tools/works/bounce/register.js qa/works/tmp/fitFinal`. The hash of the survey must agree with that of the installed model. Rebuild and test the packed browser game afterwards.

The four ground columns, two overhead columns and two workshop columns each have eight samples at 6.15 m centres. The optional `--search` argument to the measurement executable finds a nearby position for each column by checking 512 directions at each place against the geometry. The objective favours open space while keeping sample positions close to their original centres. Check `--coverage` after editing the architecture.

Each station has two octahedral projections, one for ambient daylight and one for electric light. Each projection has 160 samples on a side and a 16-pixel folded guard band. This supports four levels of filtering without neighbouring images bleeding together. The total cost for a 4 × 4 solve is 37,748,736 rays. The temporary raw file is about 14 MB. The shipped file is a single WebP image with a different size on each hardware tier after decoding.

The camera computes a reflected direction from the surface normal, intersects a box around the appropriate room, and reads the light along the corresponding direction from the four neighbouring stations. The hall and fitting shop have separate charts. The stored daytime bounce uses a time-average of the three diffuse solar bases. Sky exposure, weather and fixture strength are applied when sampling. The 3D positions and folded borders are checked by `tools/works/bounce/reflections.js`. Its error values are in 8-bit code units.

## Finish

`tools/works/burnisher.cpp` synthesises a seamless field of narrow cuts, scouring, tool marks, oil spots and polishing streaks. Rebuild it on Linux with

```sh
g++ -std=c++20 -Wall -Wextra -O3 tools/works/burnisher.cpp -o /tmp/meridian-polish
/tmp/meridian-polish | ffmpeg -nostdin -loglevel error -y -f rawvideo -s 960x960 -pix_fmt rgb24 -i pipe:0 -frames:v 1 -c:v libwebp -quality 96 -compression_level 6 assets/filemarks.webp
```

The chroma differences describe tangent slope. The luminance describes variation in reflectance and surface finish. A wear layer increases the exposed metal fraction on chipped enamel. The radial mapping on a turned shoulder comes from the same angular sections as its triangles.
