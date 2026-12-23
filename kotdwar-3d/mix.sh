#!/bin/bash
# voice first: music sits ~20 LU under it and ducks further while someone speaks
set -e; cd "$(dirname "$0")"; F="ffmpeg -hide_banner -loglevel error -y"
lufs(){ ffmpeg -hide_banner -nostats -i $1 -af ebur128 -f null - 2>&1 | grep -E '^ +I:' | tail -1 | awk '{print $2}'; }
$F -i voiceover.mp3 -af "aresample=44100,pan=mono|c0=c0,highpass=f=75,equalizer=f=260:t=q:w=1.1:g=-1.5,equalizer=f=3300:t=q:w=1.2:g=2,acompressor=threshold=0.12:ratio=2.2:attack=8:release=140:makeup=1.6,loudnorm=I=-15:TP=-2:LRA=8,aresample=44100,pan=stereo|c0=c0|c1=c0,apad=whole_dur=33" -t 33 voice.wav
gm=$(python3 -c "print(round(-27.5-($(lufs music.wav)),1))"); gf=$(python3 -c "print(round(-28-($(lufs foley.wav)),1))"); echo "music gain $gm dB, sfx gain $gf dB"
$F -i music.wav -i voice.wav -filter_complex "[0]volume=${gm}dB[m];[m][1]sidechaincompress=threshold=0.05:ratio=2.2:attack=30:release=420[o]" -map "[o]" -t 33 m2.wav
$F -i foley.wav -i voice.wav -filter_complex "[0]volume=${gf}dB[m];[m][1]sidechaincompress=threshold=0.12:ratio=1.5:attack=10:release=200[o]" -map "[o]" -t 33 f2.wav
$F -i voice.wav -i m2.wav -i f2.wav -filter_complex "amix=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100,alimiter=limit=0.78:level=0" -t 33 mix.wav
for f in voice m2 f2 mix; do echo "$f $(lufs $f.wav) LUFS"; done
