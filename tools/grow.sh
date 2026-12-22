#!/bin/sh
set -eu
# Run from the Meridian directory. The optional destination lets the
# studio compare matching crown atlases and limb buffers without a build.
out=${1:-assets}
work=$(mktemp -d "${TMPDIR:-/tmp}/meridian-grove.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$out"
base="$work/grove"
g++ -std=c++17 -O3 tools/botany.cpp -o "$base"
python3 tools/valley/plates.py "$work"
"$base" "$base" 576 768 384 "$work"
cp "$base-trees.dat" "$out/trees.dat"
convert -size 2304x1152 -depth 8 "rgba:$base-boughs.rgba" -quality 91 -define webp:method=5 "$out/boughs.webp"
convert -size 3072x2304 -depth 8 "rgba:$base-grove.rgba" -quality 90 -define webp:method=5 "$out/stand.webp"
convert -size 1536x2304 -depth 8 "rgba:$base-overstory.rgba" -quality 90 -define webp:method=5 "$out/overstory.webp"
