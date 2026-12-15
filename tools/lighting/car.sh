#!/usr/bin/env bash
set -eu -o pipefail
out=${1:-qa/carGI}
asset=${2:-assets/hollis.webp}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
bash tools/lighting/build.sh "$out"
node tools/lighting/hollis.js bake "$out"
stdbuf -oL "$out/trace" "$out/hollis.bin" "$out/hollis.rgb" "${DIRECTIONS:-336}" "${BOUNCE:-160}" "${PASSES:-5}" "${LIGHTS:-36}"
node tools/lighting/hollis.js pack "$out" "$asset"
