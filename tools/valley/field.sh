#!/bin/bash
# A 128^3 periodic vapour field packed as slices in raw row order.
set -eu -o pipefail
mkdir -p qa/lab
g++ -O3 -std=c++17 -fopenmp -ffp-contract=off tools/cumulus.cpp -o qa/lab/cumulus-field
OMP_NUM_THREADS=3 qa/lab/cumulus-field | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 2048x1024 -i - -frames:v 1 -pred mixed -compression_level 9 -update 1 qa/lab/cumulus-new.png
cp qa/lab/cumulus-new.png assets/cumulus.png
