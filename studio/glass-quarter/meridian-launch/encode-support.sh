#!/usr/bin/env bash
set -euo pipefail
from=../meridian2/Meridian-The-Hours-Between.mp4
target=work/film
for arg in "1280 1368 152 720p" "768 599 108 Mobile" ;do
 read -r width br audio edition <<<"$arg"
 f="$target/Meridian-$edition.mp4"
 for n in 1 2;do
  sound=(-an -f null /dev/null)
  if (( n == 2 )); then
    sound=(-map 0:a:0 -c:a aac -b:a "${audio}k" -ar 48000 -ac 2 -movflags +faststart+write_colr -metadata title="Meridian — The Hours Between" "$f")
  fi
  ffmpeg -hide_banner -nostdin -y -v error -threads 3 -i "$from" -map 0:v:0 -map_metadata -1 -map_chapters -1 -sn -dn -vf "scale=$width:-2:flags=lanczos+accurate_rnd,setsar=1" -c:v libx264 -preset slow -threads 3 -profile:v high -pix_fmt yuv420p -level:v 4.0 -passlogfile work/v$width -pass $n -g 75 -force_key_frames 'expr:gte(t,n_forced*5)' -x264-params 'ref=4:aq-mode=3:aq-strength=0.79:rc-lookahead=64:deblock=-1,-1' -b:v "${br}k" -maxrate "$((br*2))k" -bufsize "$((br*4))k" -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 "${sound[@]}"
  echo "Film $edition pass $n complete"
 done
 ffprobe -v error -show_entries 'format=size,duration:stream=width,height,nb_frames' -of json "$f"
done
ffmpeg -v error -nostdin -y -threads 2 -i "$target/Meridian-720p.mp4" -vf "select='eq(mod(n,150),75)',scale=384:216:flags=lanczos" -fps_mode vfr -q:v 3 "$target/thumbs/scene-%02d.jpg"
