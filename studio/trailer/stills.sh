#!/bin/bash
# Pull native-size release frames from finished shots for evaluation and as cover choices.
set -eu
for spec; do
 k=${spec%:*}
 n=${spec##*:}
 pos=$(awk -v n="$n" 'BEGIN {printf "%.9f", n/30}')
 ffmpeg -v error -y -nostdin -threads 2 -filter_threads 1 -ss "$pos" -i "lab/master/$k.mp4" -an -vf "scale=in_color_matrix=bt709:out_color_matrix=bt601:in_range=tv:out_range=full:flags=lanczos+accurate_rnd+full_chroma_int,format=yuvj444p" -q:v 1 -frames:v 1 -threads 1 "lab/sheets/$k-$n.jpg"
done
