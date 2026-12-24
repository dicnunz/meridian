#!/usr/bin/env bash
# Local capture sequence. Called in the foreground of one tool command.
# Stop on resource pressure, keep any finished negatives.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
export OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1
for name in "$@"; do
  case "$name" in
    *[!a-z0-9]*) echo "Bad name"; exit 2 ;;
  esac
  stamp=$(date -u +%Y%m%dT%H%M%S)
  echo "[${stamp}] Starting $name"
  if [[ ! -f studio/$name.mjs ]]; then echo "Missing plan for $name"; exit 3; fi
  available=$(df --output=avail -B1 . | tail -1)
  if ((available<295000000)); then echo "Space check: $available before $name"; exit 4; fi
  if [[ -f proof/$name-review.json ]] && grep -q '"checked"' proof/$name-review.json; then echo "Review exists for $name"; continue; fi
  if [[ ! -s takes/$name.mkv ]]; then
    if [[ -s takes/$name.writing.mkv ]]; then echo "Partly shot: $name"; continue; fi
    node studio/boot.mjs job record "$name" take "$name" >"proof/$name.log" 2>&1
    ret=$?
    if ((ret)); then
       tail -15 "proof/$name.log"
       echo "Recording failed on $name: $ret"
       continue
    fi
    tail -1 "proof/$name.log"
  fi
  python studio/master.py --release "$name" 2>&1 | tee "proof/$name-master.log"
  ret=$?
  if ((ret)); then
    echo "Mastering returned $ret for $name"
  fi
  date -u; df -h . | tail -1
done
