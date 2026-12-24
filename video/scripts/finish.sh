#!/bin/sh
# Evens out the loudness and makes the full and web versions. Run after `npm run render`.
set -e
cd "$(dirname "$0")/.."
raw=$1
sound=${2:-$raw} # A separate sound file, if only the sound was rendered again.
aim="loudnorm=I=-16:TP=-1.5:LRA=11"
stats=$(ffmpeg -hide_banner -i "$sound" -vn -af "$aim:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$stats" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i "$sound" -vn -af "$aim:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true" -ar 48000 -c:a pcm_s16le out/sound.wav
# Two passes give the best picture for a known size. Remotion's colours are BT.601, and HD players expect BT.709.
encode() {
  x="-c:v libx264 -preset slow -tune animation -b:v $1 -maxrate $4 -bufsize 8M -g 90 -passlogfile out/$3 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
  colour="scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv,format=yuv420p"
  ffmpeg -v error -y -i "$raw" -an -vf "$colour" $x -pass 1 -f null -
  ffmpeg -v error -y -i "$raw" -i out/sound.wav -map 0:v -map 1:a -vf "$colour" $x -pass 2 -c:a aac -b:a "$2" -movflags +faststart -metadata title="Margaret Care Simulator demo" "out/$3.mp4"
}
encode 1290k 160k margaret-demo 5M &
encode 530k 96k margaret-demo-web 2500k &
wait
rm -f out/*.log out/*.mbtree
ls -l out/margaret-demo*.mp4
