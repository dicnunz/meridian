#!/bin/bash
set -e
function pick(){
  ffmpeg -nostdin -v error -y -threads 1 -i "$1" -vf "select='eq(n,$2)',scale=640:360:flags=lanczos" -q:v 1 -frames:v 1 "work/$3.jpg"
}
pick work/halo.mp4 112 cut1
pick ../meridian2/qa/opal/07.mp4 62 cut2
pick ../meridian2/qa/opal/09.mp4 121 cut3
pick ../meridian2/qa/opal/06.mp4 72 cut4
pick ../meridian2/qa/opal/20.mp4 133 cut5
pick ../meridian2/qa/opal/23.mp4 5 cut6
ffmpeg -nostdin -v error -y -start_number 1 -i work/cut%d.jpg -vf tile=2x3 -frames:v 1 -q:v 2 work/match-cut.jpg
