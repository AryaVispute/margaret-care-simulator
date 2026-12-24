#!/bin/sh
# Turns raw/<session>/frames into a steady 30 fps clip in public/clips. Usage: scripts/assemble.sh home-1 [more ...]
mkdir -p public/clips
for s in "$@"; do
  seconds=$(awk '/^duration/{t+=$2}END{print t}' "raw/$s/list.txt")
  ffmpeg -v error -y -f concat -safe 0 -i "raw/$s/list.txt" -vf "fps=30:start_time=0,format=yuv420p" -c:v libx264 -preset veryfast -crf 14 -g 15 -t "$seconds" -an "public/clips/$s.mp4" &
done
wait
