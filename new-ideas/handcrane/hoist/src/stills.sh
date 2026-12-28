#!/bin/bash
# From hoist, after look.sh still:road:0.43,1.52,5.86:near
# and look.sh still:road:2.29,2.51,3.69:big
set -eu
ffmpeg -v error -y -i out/still-road-0_43_1_52_5_86-near.jpg \
  -filter_complex '[0:v]split=3[a][b][c];[a]crop=240:240:156:62[l];[b]crop=240:240:752:62[m];[c]crop=240:240:236:464[r];[l][m][r]hstack=inputs=3' \
  -q:v 1 out/eyes.jpg
ffmpeg -v error -y -i out/still-road-2_29_2_51_3_69-big.jpg \
  -vf crop=1600:900:3200:0 -q:v 1 out/best.jpg
