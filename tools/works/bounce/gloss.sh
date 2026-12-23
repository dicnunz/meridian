#!/usr/bin/env bash
set -euo pipefail
dir=${1:?path to the irradiance solve}
degree=${2:-4}
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
exe=$(mktemp -p "${TMPDIR:-/tmp}" meridian-specular.XXXXXXXX)
trap 'unlink "$exe"' EXIT
g++ -Wall -Wextra -Wpedantic -Wno-unused-function -std=c++20 -O3 -fopenmp -ffast-math \
  -I"${EMBREE_INCLUDE:-/tmp/meridian-embree/usr/include}" tools/works/bounce/meridian.cpp \
  -l:libembree4.so.4 -o "$exe"
"$exe" "$dir" --coverage >"$dir/probes.log"
"$exe" "$dir" "$degree"
ffmpeg -nostdin -loglevel error -y -f rawvideo -s 1536x3072 -pix_fmt rgb24 -i "$dir/angular.rgb" \
  -frames:v 1 -c:v libwebp -quality 94 -compression_level 5 "$dir/angular.webp"
node tools/works/bounce/reflections.js "$dir"
