#!/usr/bin/env bash
# tools/valley/people/polar.sh [linear supersampling]
# Run after light.sh and comb.js. All new measurements are made from
# the current close model including its ambient and directional bake.
set -euo pipefail
d=$(mktemp -d -p "${TMPDIR:-/tmp}" meridian-projection.XXXXXXXX)
trap 'rm -f "$d/trace" "$d/cast" "$d/range" "$d/map" "$d/atlas.webp";rmdir "$d"' EXIT
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
dir=tools/valley/people
g++ -Wall -Wextra -Wpedantic -std=c++20 -I${EMBREE_INCLUDE:-/tmp/meridian-embree/usr/include} -ffast-math -fopenmp -O3 tools/valley/people/polar.cpp -o "$d/trace" -l:libembree4.so.4
node "$dir/polarMesh.js" "$d/cast"
"$d/trace" "$d/cast" "$d/range" "$d/map" "${1:-4}"
convert -size 1024x768 -depth 8 rgba:"$d/map" -quality 92 -define webp:method=6 "$d/atlas.webp"
node "$dir/azimuth.js" "$d/range"
cp "$d/atlas.webp" assets/bystanders.webp
