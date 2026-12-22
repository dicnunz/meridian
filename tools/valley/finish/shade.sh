#!/usr/bin/env bash
set -euo pipefail
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-5}
base=tools/valley/finish
tmp=$(mktemp -d -p "${TMPDIR:-/tmp}" meridian-auto.XXXXXXXX)
trap 'rm -f "$tmp/solve" "$tmp/dies" "$tmp/dies.json" "$tmp/ambient";rmdir "$tmp"' EXIT
part=dies
defines=()
if [[ ${CABIN:-0} = 1 ]]; then
  part=interiors
  defines+=(-DCABIN)
fi
g++ "${defines[@]}" -Wall -Wextra -Wpedantic -O3 -std=c++20 -ffast-math -fopenmp -I"${EMBREE_INCLUDE:-/tmp/meridian-embree/usr/include}" "$base/irradiance.cpp" -o "$tmp/solve" -l:libembree4.so.4
node "$base/$part.js" "$tmp/dies"
"$tmp/solve" "$tmp/dies" "$tmp/ambient" "${1:-96}"
if [[ "$part" == dies ]]; then node "$base/dies.js" "$tmp/dies" "$tmp/ambient"; fi
destination=assets/coach.bin
if [[ "$part" == interiors ]]; then destination=assets/cabin.bin; fi
cp "$tmp/ambient" "${2:-$destination}"
