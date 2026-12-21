#!/usr/bin/env bash
# encode.sh <framesDir> <voice.mp3> <music.wav> <outDir>
set -euo pipefail
FR="$1"; VOICE="$2"; MUSIC="$3"; OUT="$4"; mkdir -p "$OUT"
# mix: voice up front, score underneath, loudness for social (-14 LUFS)
ffmpeg -v error -y -i "$VOICE" -i "$MUSIC" -filter_complex \
 "[0:a]aresample=48000,adelay=0|0,apad=whole_dur=60,volume=1.0[v];[1:a]volume=0.24[m];[v][m]amix=inputs=2:normalize=0:duration=longest,atrim=0:59.8,loudnorm=I=-14:TP=-1.0:LRA=11,aresample=48000" \
 -c:a pcm_s16le "$OUT/mix.wav"
ffmpeg -v error -y -framerate 30 -i "$FR/f%05d.jpg" -i "$OUT/mix.wav" -c:v libx264 -preset slow -crf 19 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -profile:v high -movflags +faststart \
 -c:a aac -b:a 256k -shortest "$OUT/Rajni_Hope_Mauli_Reel_1080x1920.mp4"
[ "${SKIP4K:-0}" = 1 ] || ffmpeg -v error -y -i "$OUT/Rajni_Hope_Mauli_Reel_1080x1920.mp4" -vf "scale=2160:3840:flags=lanczos,unsharp=5:5:0.6:5:5:0.0" -c:v libx264 -preset medium -crf 21 -maxrate 40M -bufsize 80M -pix_fmt yuv420p -profile:v high -level 5.2 -movflags +faststart -c:a copy "$OUT/Rajni_Hope_Mauli_Reel_4K_2160x3840.mp4"
rm "$OUT/mix.wav"; ls -la "$OUT"
