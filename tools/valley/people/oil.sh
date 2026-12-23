#!/usr/bin/env bash
# Refit after changing any piece of field clothing or the work lamp.
set -euo pipefail
tmp=$(mktemp -d -p "${TMPDIR:-/tmp}" meridian-oilskin.XXXXXXXX)
trap 'rm -f "$tmp/solver" "$tmp/coat" "$tmp/ambient";rmdir "$tmp"' EXIT
base=tools/valley
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
g++ -O3 -ffast-math -fopenmp -std=c++20 -Wall -Wextra -Wpedantic -DFIELDKIT -I"${EMBREE_INCLUDE:-/tmp/meridian-embree/usr/include}" "$base/finish/irradiance.cpp" -o "$tmp/solver" -l:libembree4.so.4
node "$base/people/oil.js" "$tmp/coat"
"$tmp/solver" "$tmp/coat" "$tmp/ambient" "${1:-384}"
cp "$tmp/ambient" "${2:-assets/oilskin.bin}"
