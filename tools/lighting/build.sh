#!/usr/bin/env bash
set -euo pipefail
base=${1:-qa/photons}
mkdir -p "$base"
g++ ${LIGHTING_DEFINES:-} -std=c++20 -Wall -Wextra -O3 -ffast-math -fopenmp -I"${EMBREE_INCLUDE:-/tmp/meridian-embree/usr/include}" tools/lighting/integrator.cpp -o "$base/trace" -l:libembree4.so.4
