#!/usr/bin/env bash
set -euo pipefail
# ARG1 is the heightmap as raw RGBA from tools/encode.js surveyImage().
map=${1:?Supply a height map}
dir=${2:-qa/radiance}
out=${3:-assets/indirect.webp}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
bash tools/lighting/build.sh "$dir"
node tools/lighting/compile.js "$map" "$dir"
for room in farm cafe barn; do
   "$dir/trace" "$dir/$room.bin" "$dir/$room.rgb" "${DIRECTIONS:-384}" "${BOUNCE:-160}" "${PASSES:-4}" "${LIGHTS:-32}"
done
node tools/lighting/pack.js "$dir" "$out"
