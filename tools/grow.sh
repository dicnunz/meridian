#!/bin/sh
set -eu
# Run from the Meridian directory. The dimensions must match botany.cpp.
base="${TMPDIR:-/tmp}/meridian-grove"
g++ -std=c++17 -O3 tools/botany.cpp -o "$base"
"$base" "$base" 576 768 384
cp "$base-trees.dat" assets/trees.dat
convert -size 2304x1152 -depth 8 "rgba:$base-boughs.rgba" -quality 91 -define webp:method=5 assets/boughs.webp
convert -size 3072x2304 -depth 8 "rgba:$base-grove.rgba" -quality 90 -define webp:method=5 assets/stand.webp
convert -size 1536x2304 -depth 8 "rgba:$base-overstory.rgba" -quality 90 -define webp:method=5 assets/overstory.webp
