#!/bin/bash
# Rebuild the film: frames (4 workers) + sound, then mux. Needs node+playwright, python3+numpy, ffmpeg.
set -e; cd "$(dirname "$0")"
pids=(); for k in 0 1 2 3; do node render.js $k 4 & pids+=($!); done; python3 sound.py; for p in "${pids[@]}"; do wait $p; done
ffmpeg -loglevel error -y -i voiceover.mp3 -i music.wav -i foley.wav -filter_complex "[0]aresample=44100,pan=stereo|c0=c0|c1=c0,loudnorm=I=-15:TP=-2:LRA=9,aresample=44100,apad=whole_dur=33.5,asplit=3[v][s1][s2];[1]volume=0.62[m];[2]volume=0.72[f];[m][s1]sidechaincompress=threshold=0.04:ratio=3:attack=25:release=300[md];[f][s2]sidechaincompress=threshold=0.1:ratio=1.7:attack=10:release=200[fd];[v][md][fd]amix=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100,alimiter=limit=0.76:level=0,apad=whole_dur=33[o]" -map "[o]" -t 33 mix.wav
ffmpeg -loglevel error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -crf 20 -preset fast -c:a aac -b:a 192k -movflags +faststart kotdwar-vikas.mp4
