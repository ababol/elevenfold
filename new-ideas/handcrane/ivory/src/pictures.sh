#!/bin/sh
set -eu
# Three unretouched film frames. The helper adds a time strip after row 900.
ffmpeg -loglevel error -y -ss 9.65 -i out/one.mp4 -ss 5.70 -i out/two.mp4 -ss 9.05 -i out/three.mp4 \
  -filter_complex '[0:v][1:v][2:v]hstack=inputs=3' -frames:v 1 -q:v 1 out/shape.jpg
ffmpeg -loglevel error -y -i out/still-one-11_62-big.jpg -vf crop=1600:900:0:0 -q:v 1 out/best.jpg
# Keep the wrist fixed across the five frames as the camera follows Sella.
ffmpeg -loglevel error -y -i out/still-hole0-0_72-big.jpg -i out/still-hole1-0_72-big.jpg \
  -i out/still-hole2-0_72-big.jpg -i out/still-hole3-0_72-big.jpg -i out/still-hole4-0_72-big.jpg \
  -filter_complex '[0:v]crop=900:900:506:0[a];[1:v]crop=900:900:440:0[b];[2:v]crop=900:900:374:0[c];[3:v]crop=900:900:308:0[d];[4:v]crop=900:900:244:0[e];[a][b][c][d][e]hstack=inputs=5' \
  -frames:v 1 -q:v 1 out/holes.jpg
