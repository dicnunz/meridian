#!/usr/bin/env bash
set -euo pipefail
base=${1:-qa/works/lux}
density=${2:-18}
side=${3:-3072}
degree=${4:-48}
steps=${5:-4}
mkdir -p "$base"
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
node tools/works/bounce/export.js "$base" "$density" "$side"
exe=$(mktemp -p "${TMPDIR:-/tmp}" meridian-light.XXXXXXXX)
trap 'unlink "$exe"' EXIT
g++ -Wall -Wextra -Wpedantic -std=c++20 -O3 -ffast-math -fopenmp -I"${EMBREE_INCLUDE:-/tmp/meridian-embree/usr/include}" tools/works/bounce/transport.cpp -o "$exe" -l:libembree4.so.4
"$exe" "$base" "$degree" "$steps"
size=$(node -p 'const m=require("./"+process.argv[1]+"/sheet.json"); m.size+"x"+m.rows' "$base")
for i in 0 1 2;do
 ffmpeg -nostdin -loglevel error -y -threads 1 -s "$size" -pix_fmt rgb24 -f rawvideo -i "$base/bank$i.rgb" -frames:v 1 -c:v libwebp -quality 94 -compression_level 5 "$base/bank$i.webp"
done
if [ "${ANGULAR_RAYS:-auto}" = auto ]; then
 if [ "$degree" -ge 72 ]; then ANGULAR_RAYS=4; else ANGULAR_RAYS=0; fi
fi
if [ "$ANGULAR_RAYS" -gt 0 ]; then
 bash tools/works/bounce/gloss.sh "$base" "$ANGULAR_RAYS"
fi
ls -lh "$base/"*.webp
