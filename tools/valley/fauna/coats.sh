#!/usr/bin/env bash
# tools/valley/fauna/coats.sh [samples] [output]
set -euo pipefail
tmp=$(mktemp -d -p "${TMPDIR:-/tmp}" meridian-coats.XXXXXXXX)
trap 'rm -f "$tmp/solver" "$tmp/cast" "$tmp/sectors";rmdir "$tmp"' EXIT
dir=tools/valley/people
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
g++ -O3 -ffast-math -fopenmp -std=c++20 -Wall -Wextra -Wpedantic -I"${EMBREE_INCLUDE:-/tmp/meridian-embree/usr/include}" "$dir/exposure.cpp" -o "$tmp/solver" -l:libembree4.so.4
node tools/valley/fauna/coats.js collect "$tmp/cast"
"$tmp/solver" "$tmp/cast" "$tmp/sectors" "${1:-768}" --coats
node tools/valley/fauna/coats.js pack "$tmp/sectors" "${2:-assets/fleece.bin}"
