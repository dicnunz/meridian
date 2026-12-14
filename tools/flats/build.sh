#!/usr/bin/env bash
set -euo pipefail
dest=${1:-qa/glass}
mkdir -p "$dest"
g++ -std=c++20 -Wall -Wextra -O3 -ffast-math -fopenmp -I"${EMBREE_INCLUDE:-/tmp/meridian-embree/usr/include}" tools/flats/render.cpp -o "$dest/windows" -l:libembree4.so.4 -l:libwebp.so.7
g++ -std=c++20 -Wall -Wextra -O3 tools/flats/contact.cpp -o "$dest/contact" -l:libwebp.so.7
