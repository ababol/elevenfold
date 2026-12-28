#!/bin/bash
# Run from this workshop after the helper returns the two big still orders.
set -eu
cd "$(dirname "$0")/../out"
ffmpeg -v error -y -i still-one-3_47_6_11-big.jpg -vf crop=1600:900:1600:0 -q:v 1 best.jpg
# Only remove the time labels and surplus sky on either side. Each pose
# keeps the same projection, the same road height and Sella for scale.
ffmpeg -v error -y -i still-shape-1_75_3_8_5_8-big.jpg -filter_complex \
  "[0]split=3[a][b][c];[a]crop=1120:900:388:0[p];[b]crop=1120:900:1988:0[q];[c]crop=1120:900:3520:0[r];[p][q][r]hstack=inputs=3" \
  -q:v 1 shape.jpg
for f in one.mp4 two.mp4 three.mp4 shape.jpg best.jpg; do
  echo "$f"
  ffprobe -loglevel error -select_streams v:0 -show_entries stream=codec_name,width,height,nb_frames,duration -of csv=p=0 "$f"
  ffmpeg -v error -xerror -i "$f" -f null -
done
