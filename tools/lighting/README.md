# Interior light transport

The production renderer evaluates direct sunlight, weather, the inspection lamp and surface reflections in the game. The build ships a diffuse solution for two farmhouses, the barn, Orbit Café and Ridgeline Bakery. It comes from the same vertices, colours and coordinates used to render those places. The second house and second coffee house share a plan with the first. Changes of furniture and lighting in this collection should be followed by a fresh solve.

The generated WebP stores two registered images. The upper half holds bounced daylight. The lower half holds the light from switches, pendants, sconces, hearth and strips. The shader can change the balance without smearing a second copy of the moving window shadow onto the floor. Each surface is padded and addressed in half-pixel units. The fixed sheet is a single sampler on both quality paths. There is no graphics or ray-tracing dependency on a visitor’s machine beyond WebGL 2.

## Build on Linux

Install a C++20 compiler with OpenMP, the Embree 4 headers and shared library, ffmpeg with libwebp, and the normal project dependencies. Run in the project root.

```sh
mkdir -p qa/radiance
node --input-type=module -e "import {surveyImage} from './tools/encode.js';import fs from 'node:fs';fs.writeFileSync('qa/radiance/map.rgba',surveyImage().rgba)"
EMBREE_INCLUDE=/usr/include OMP_NUM_THREADS=4 bash tools/lighting/rooms.sh qa/radiance/map.rgba
cp qa/radiance/registry.json tools/lighting/registry.json
npm run test:world -- energy facets workshop
```

The output includes a registry of hashes of the uncompressed scene inputs. The energy check complains if an object's placement or its optical properties change without updating the registry. It also checks that the CPU and game charts fit, do not intersect, and match between the buildings that share them. Run `node tools/lighting/rooms.js qa/radiance/map.rgba` to inspect packing even when it overflows.

For drafts set DIRECTIONS=40, BOUNCE=16, PASSES=2 and LIGHTS=5. The first gather integrates a cosine-weighted sky and samples emitters explicitly. Each subsequent pass gathers from the previous diffuse surface solution through a robust Embree triangle scene. Vertex normals are interpolated on hand-shaped objects. A short edge-aware filter is restricted to individual charts. The estimates use the authors’ broad material pigments and a fixed sky environment. They approximate the light returned by surfaces. Small moving objects do not change this diffuse field in real time.

The bespoke paper and fabric collection has its own build command `node tools/finishBook.js`. This uses the project’s Chromium harness to paint original patterns, illustrated labels, a valley scene, a local newspaper and book spines. The resulting atlas is shipped so that the browser does not have to draw the designs on startup.
