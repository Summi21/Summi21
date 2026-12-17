#!/usr/bin/env python3
"""Hindi reel banane ki script.

Layout (reference reel jaisa):
  - 1080x1920 kaala (black) vertical frame
  - beech mein 16:9 video patti
  - upar safed caption (hook line), neeche safed caption (punch line)
  - dialogue ke peele (yellow) subtitles video ke andar

Use:
  python3 make_reel.py config.json            # final reel
  python3 make_reel.py config.json --demo     # bina clips ke rangeen placeholder se test
"""
import json
import os
import subprocess
import sys
import tempfile

W, H = 1080, 1920
BAND_H = W * 9 // 16              # 607 -> 608 (even)
BAND_H += BAND_H % 2
BAND_Y = (H - BAND_H) // 2 - 4    # reference me patti thodi upar hai
HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "fonts")


def ass_time(t):
    h, rem = divmod(t, 3600)
    m, s = divmod(rem, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def ass_escape(text):
    return text.replace("\\", "\\\\").replace("{", "(").replace("}", ")").replace("\n", "\\N")


def write_ass(cfg, total, path):
    s = cfg.get("style", {})
    font = s.get("font", "Noto Sans Devanagari")
    cap_size = s.get("caption_size", 46)
    sub_size = s.get("subtitle_size", 36)
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{font},{cap_size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,2,90,90,0,1
Style: Sub,{font},{sub_size},&H0000FFFF,&H0000FFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,2.5,1,2,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = []
    top, bottom = cfg.get("top_text", ""), cfg.get("bottom_text", "")
    if top:   # patti ke theek upar, neeche se align
        lines.append(f"Dialogue: 0,{ass_time(0)},{ass_time(total)},Cap,,0,0,0,,{{\\an2\\pos({W//2},{BAND_Y - 40})}}{ass_escape(top)}")
    if bottom:  # patti ke theek neeche
        lines.append(f"Dialogue: 0,{ass_time(0)},{ass_time(total)},Cap,,0,0,0,,{{\\an8\\pos({W//2},{BAND_Y + BAND_H + 70})}}{ass_escape(bottom)}")
    for sub in cfg.get("subtitles", []):
        lines.append(
            f"Dialogue: 1,{ass_time(sub['start'])},{ass_time(sub['end'])},Sub,,0,0,0,,"
            f"{{\\an2\\pos({W//2},{BAND_Y + BAND_H - 22})}}{ass_escape(sub['text'])}")
    with open(path, "w", encoding="utf-8") as f:
        f.write(head + "\n".join(lines) + "\n")


def run(cmd):
    print("+", " ".join(cmd[:6]), "...")
    subprocess.run(cmd, check=True)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    cfg_path = os.path.abspath(sys.argv[1])
    demo = "--demo" in sys.argv
    base = os.path.dirname(cfg_path)
    cfg = json.load(open(cfg_path, encoding="utf-8"))
    shots = cfg["shots"]
    full = cfg.get("layout", "band") == "full"   # full = poora 9:16 frame, koi kaali patti nahi
    vw, vh = (W, H) if full else (W, BAND_H)
    total = sum(sh["duration"] for sh in shots)
    out = os.path.join(base, cfg.get("output", "hindi_reel.mp4"))
    if demo:
        out = out.replace(".mp4", "_demo.mp4")

    tmp = tempfile.mkdtemp(prefix="reel_")
    ass = os.path.join(tmp, "captions.ass")
    write_ass(cfg, total, ass)

    # 1) Har shot ko 16:9 patti ke size me laana (crop to fill)
    parts = []
    palette = ["0x7a3b1d", "0xd9561f", "0x3b2a20", "0xe07b2a", "0x5a4a8a", "0xc8402a"]
    for i, sh in enumerate(shots):
        p = os.path.join(tmp, f"s{i:02d}.mp4")
        fit = (f"scale={vw}:{vh}:force_original_aspect_ratio=increase,"
               f"crop={vw}:{vh},fps=30,format=yuv420p")
        if demo or not sh.get("file"):
            label = f"{i+1}"
            src = ["-f", "lavfi", "-i", f"color=c={palette[i % len(palette)]}:s={vw}x{vh}:r=30:d={sh['duration']}"]
            vf = f"drawtext=fontfile={FONTS}/NotoSansDevanagari-Bold.ttf:text='{label}':fontcolor=white@0.6:fontsize=60:x=(w-tw)/2:y=(h-th)/2,format=yuv420p"
        else:
            src = ["-i", os.path.join(base, sh["file"])]
            vf = fit
        run(["ffmpeg", "-y", "-v", "error", *src, "-t", str(sh["duration"]),
             "-vf", vf, "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", p])
        parts.append(p)

    lst = os.path.join(tmp, "list.txt")
    with open(lst, "w") as f:
        f.writelines(f"file '{p}'\n" for p in parts)
    band = os.path.join(tmp, "band.mp4")
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", band])

    # 2) Kaale 9:16 frame par rakhna + Hindi captions + audio
    inputs = ["-i", band]
    audio_in = []
    for key in ("voice", "music"):
        a = cfg.get(key)
        if a and os.path.exists(os.path.join(base, a)):
            inputs += ["-i", os.path.join(base, a)]
            audio_in.append(key)
    if full and not (cfg.get("top_text") or cfg.get("bottom_text") or cfg.get("subtitles")):
        vf = "[0:v]null[v]"
    else:
        pad = "null" if full else f"pad={W}:{H}:0:{BAND_Y}:black"
        vf = f"[0:v]{pad},ass='{ass}':fontsdir='{FONTS}':shaping=complex[v]"
    fc = vf
    maps = ["-map", "[v]"]
    if audio_in:
        vols = {"voice": cfg.get("voice_volume", 1.0), "music": cfg.get("music_volume", 0.35)}
        chains = [f"[{i+1}:a]volume={vols[k]}[a{i}]" for i, k in enumerate(audio_in)]
        mix = "".join(f"[a{i}]" for i in range(len(audio_in)))
        fc += ";" + ";".join(chains) + f";{mix}amix=inputs={len(audio_in)}:duration=longest:normalize=0[aout]"
        maps += ["-map", "[aout]", "-c:a", "aac", "-b:a", "192k"]
    run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", fc, *maps,
         "-t", str(total), "-c:v", "libx264", "-preset", "medium", "-crf", "18",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", out])
    print("Ban gaya:", out)


if __name__ == "__main__":
    main()
