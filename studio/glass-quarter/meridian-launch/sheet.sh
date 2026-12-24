#!/usr/bin/env bash
set -euo pipefail
d=../meridian2/qa/opal
for list in '01 03 04 05 06 07' '08 09 10 11 12 13' '14 15 16 17 18 19' '20 21 22 23 24 00'; do
  (for i in $list;do for n in 0 38 76 114;do echo "file '$(realpath $d/$i-$n.jpg)'"; done; done) > work/in
  ffmpeg -v error -y -protocol_whitelist file,pipe -reinit_filter 0 -safe 0 -f concat -i work/in -vf 'scale=300:168,tile=4x6' -frames:v 1 -q:v 3 work/vid-${list:0:2}.jpg
done
