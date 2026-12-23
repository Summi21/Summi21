#!/bin/bash
# node+playwright, python3+numpy, ffmpeg. Resumes: frames that already exist are kept (delete frames/ after editing src/).
set -e; cd "$(dirname "$0")"
pids=(); for k in 0 1 2; do node render.js $k 3 & pids+=($!); done; python3 sound.py; ./mix.sh; for p in "${pids[@]}"; do wait $p; done
[ "$(ls frames/*.jpg | wc -l)" = 990 ]
ffmpeg -loglevel error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -crf 19 -preset medium -c:a aac -b:a 192k -movflags +faststart -t 33 kotdwar-3d.mp4; echo BUILT
