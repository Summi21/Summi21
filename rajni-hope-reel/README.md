# Rajni Hope — Mauli village 3D reel (9:16)

A 60-second vertical reel (1080×1920, plus a 2160×3840 upscale) made entirely in code for the Hindi voiceover about Rajni Negi / Rajni Hope and Mauli village, Pauri Garhwal.

## Story and shots (timed to the voiceover)
| Time | Shot |
|---|---|
| 0–9.5 s | Top-down drone view, descending through clouds over the hills of Mauli (title: मोली गाँव) |
| 9.5–16 s | Orbit over the terraced village (memories with grandmother, warm sepia) |
| 16–19.5 s | Dusk; a glowing "dream" rises from the village |
| 19.5–30 s | Night city fly-through (study, hard work, standing on her own feet), dawn over the skyline |
| 30–35.5 s | Fast flight back over the ridges to Mauli at sunrise (घर वापसी) |
| 35.5–40 s | 3D temple rebuilt from the old small shrine, part by part, with golden sparkles |
| 40–44 s | The real temple photo with 3D depth parallax |
| 44–48 s | Rajni's photo with depth parallax; name changes from रजनी नेगी to रजनी होप |
| 48–60 s | HOPE: sunrise above the temple, lanterns rise from the village, end card RAJNI HOPE |

## Build
```
npm install
python3 tools/prep_images.py <screenshot.jpg> <portrait.jpg> assets   # temple cut-out, depth maps
node tools/render.mjs <framesDir> 30 0 59.8 4                        # renders frames with headless Chromium
python3 tools/music.py <voice.wav> <music.wav>                       # synthesised score, ducked under the voice
tools/encode.sh <framesDir> <voice.mp3> <music.wav> output
```
`node tools/stills.mjs <dir> 5 12 40` renders single preview stills.
