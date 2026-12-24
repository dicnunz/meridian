#!/usr/bin/env bash
set -euo pipefail
tag=$1
cols=$2
rows=$3
sz=${4:-320}
shift 4 || true
ffmpeg -nostdin -y -v error -framerate 30 -i work/$tag-%03d.jpg -frames:v 1 -vf "scale=$sz:-1,tile=${cols}x${rows}" -q:v 2 work/${tag}-v.jpg
