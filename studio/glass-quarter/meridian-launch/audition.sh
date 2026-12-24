#!/bin/bash
set -euo pipefail
export FRAMES="${1:-560,578,585,592,603,648,662,668,673,680,696,745}"
node title.cjs | ffmpeg -v error -y -nostdin -f rawvideo -s 1920x1080 -pixel_format rgba -r 30 -i - -vf "scale=540:304:flags=lanczos,tile=${2:-3x4}" -frames:v 1 -q:v 1 "work/${3:-ident}.jpg"
