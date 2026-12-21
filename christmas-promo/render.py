"""Render the Hotel Grand Kailash Christmas promo (9 s, 1080x1920, 30 fps)
from the two reference frames. Usage: python3 render.py out.mp4"""
import sys, subprocess, math, os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS, DUR = 1080, 1920, 30, 9.0
N = int(FPS * DUR)
rng = np.random.default_rng(7)

def load(p):
    return np.asarray(Image.open(os.path.join(HERE, p)).convert('RGB').resize((W, H), Image.LANCZOS), np.float32) / 255
A, B = load('frame_start.png'), load('frame_end.png')
A_blur = np.asarray(Image.fromarray((A*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(25)), np.float32)/255

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def gauss(cx, cy, sx, sy):
    return np.exp(-(((xx-cx)/sx)**2 + ((yy-cy)/sy)**2))[..., None]
GOLD = np.array([1.0, 0.78, 0.35], np.float32)

# --- lid + bow sprite cut out of the start frame (colour key on warm pixels) ---
x0, x1, y0, y1 = 80, 975, 600, 1030
box_top = 812
reg = A[y0:y1, x0:x1]
from PIL import ImageDraw
sx_, sy_ = W/941, H/1671
hull = [(105,705),(230,560),(330,535),(440,585),(500,592),(560,545),(680,550),(725,600),(805,705),
        (715,890),(640,845),(560,730),(400,735),(320,800),(225,895),(110,712)]
hm = Image.new('L', (W, H), 0); ImageDraw.Draw(hm).polygon([(x*sx_, y*sy_) for x, y in hull], fill=255)
ImageDraw.Draw(hm).rectangle([80*sx_, 708*sy_, 845*sx_, 850*sy_], fill=255)   # lid body
hm = np.asarray(hm, np.float32)[y0:y1, x0:x1]/255
warm = ((reg[..., 0] + reg[..., 1]) > 2*reg[..., 2] + 0.25).astype(np.float32)
body = np.zeros_like(warm); body[int(708*sy_)-y0:int(850*sy_)-y0, int(80*sx_)-x0:int(845*sx_)-x0] = 1
m = hm*np.maximum(warm, body)
m = np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.5)), np.float32)/255
lid_rgb, lid_a = reg.copy(), m[..., None]
hole = np.zeros((H, W), np.float32); hole[y0:y1, x0:x1] = lid_a[..., 0]
hole = (np.asarray(Image.fromarray((hole*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(30)), np.float32)/255)[..., None]

def ease(t): t = min(max(t, 0), 1); return t*t*(3-2*t)
def seg(t, a, b): return ease((t-a)/(b-a))

# --- particles ---
NS = 220
snow = np.stack([rng.uniform(0, W, NS), rng.uniform(0, H, NS), rng.uniform(1.2, 3.5, NS),
                 rng.uniform(15, 45, NS), rng.uniform(0, 6.28, NS)], 1)
NG = 160
spark = np.stack([rng.normal(W*0.5, 260, NG), rng.normal(H*0.48, 330, NG), rng.uniform(2, 6, NG),
                  rng.uniform(0, 6.28, NG), rng.uniform(2, 5, NG), rng.uniform(0, 1, NG)], 1)

def stamp(img, x, y, r, col, amt, star=False):
    R = int(r*6)+2; xi, yi = int(x), int(y)
    ax0, ax1, ay0, ay1 = max(xi-R, 0), min(xi+R, W), max(yi-R, 0), min(yi+R, H)
    if ax0 >= ax1 or ay0 >= ay1: return
    gx = xx[ay0:ay1, ax0:ax1]-x; gy = yy[ay0:ay1, ax0:ax1]-y
    k = np.exp(-(gx*gx+gy*gy)/(r*r))
    if star:
        k = k + 0.8*np.exp(-(gx*gx)/(0.25*r*r)-(gy*gy)/(9*r*r)) + 0.8*np.exp(-(gy*gy)/(0.25*r*r)-(gx*gx)/(9*r*r))
    img[ay0:ay1, ax0:ax1] += (k*amt)[..., None]*col

def zoom(img, z, cy=0.56):
    cw, ch = W/z, H/z
    l = (W-cw)/2; t = H*cy - ch/2; t = min(max(t, 0), H-ch)
    pil = Image.fromarray((np.clip(img, 0, 1)*255).astype(np.uint8))
    return np.asarray(pil.resize((W, H), Image.BICUBIC, box=(l, t, l+cw, t+ch)), np.float32)/255

text_mask = np.clip((B.mean(2, keepdims=True)-0.72)*4, 0, 1) * ((yy > 330) & (yy < 1260))[..., None]

ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                       '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[1]],
                      stdin=subprocess.PIPE)
for f in range(N):
    t = f/FPS
    # ---------- scene A: push-in, glowing ribbon, lid lifts ----------
    lift = seg(t, 3.6, 5.4)
    glowA = seg(t, 2.4, 4.0)
    sceneA = A.copy()
    if lift > 0:
        sceneA = sceneA*(1-hole*min(lift*4, 1)) + (A_blur*0.75 + GOLD*0.35)*hole*min(lift*4, 1)
        inner = gauss(W*0.5, box_top+90, 380, 90+120*lift)
        sceneA = sceneA + inner*GOLD*(0.8*lift)
        rays = (0.5+0.5*np.cos((xx-W*0.5)/38 + t*2))[..., None]*gauss(W*0.5, box_top-150*lift, 300, 360*lift+1)
        sceneA = sceneA + rays*GOLD*0.5*lift
        dy, sc = -330*lift, 1+0.06*lift
        lw, lh = int((x1-x0)*sc), int((y1-y0)*sc)
        sprite = np.concatenate([lid_rgb, lid_a], 2)
        sp = np.asarray(Image.fromarray((sprite*255).astype(np.uint8)).resize((lw, lh), Image.BICUBIC), np.float32)/255
        px = int(W/2 - lw/2); py = int(y0 + dy - (lh-(y1-y0))/2)
        ys0, ys1 = max(py, 0), min(py+lh, H)
        sl = sp[ys0-py:ys1-py]
        under = gauss(W*0.5, box_top+dy+40, 420, 60)[ys0:ys1, px:px+lw]
        sceneA[ys0:ys1, px:px+lw] = sceneA[ys0:ys1, px:px+lw]*(1-sl[..., 3:]) + (sl[..., :3] + under*GOLD*0.5*lift)*sl[..., 3:]
    # ribbon / bow glow
    sceneA = sceneA + gauss(W*0.5, 760-330*lift, 330, 230)*GOLD*0.35*glowA*(0.85+0.15*math.sin(t*6))
    # ---------- reveal of the final frame from the box opening ----------
    rev = seg(t, 4.9, 6.4)
    if rev > 0:
        r = 1400*rev
        d = np.sqrt((xx-W*0.5)**2 + ((yy-930)*0.8)**2)[..., None]
        mk = np.clip((r-d)/180, 0, 1)
        img = sceneA*(1-mk) + B*mk
    else:
        img = sceneA
    flash = math.exp(-((t-5.6)/0.35)**2)
    img = img + gauss(W*0.5, 1050, 700, 900)*GOLD*0.4*flash
    # camera: push-in on the closed box, then ease to the exact final framing
    z = 1 + 0.09*seg(t, 0, 5.4)
    z = z*(1-seg(t, 5.0, 7.0)) + 1.0*seg(t, 5.0, 7.0)
    out = zoom(img, z)
    # text shimmer sweep across the golden lettering
    if 6.6 < t < 8.0:
        p = (t-6.6)/1.4
        band = np.exp(-(((xx + yy*0.45) - (-200 + p*2100))/90)**2)[..., None]
        out = out + band*text_mask*0.45
    # particles (faded out in the last 0.5 s so the final frame matches the reference)
    pf = 1 - seg(t, 8.3, 8.85)
    if pf > 0:
        for sx, sy, sr, sv, ph in snow:
            y = (sy + sv*t) % H; x = sx + 12*math.sin(t*0.8+ph)
            stamp(out, x, y, sr, np.array([1, 1, 1], np.float32), 0.55*pf)
        sp_on = seg(t, 1.0, 3.5)
        for gx, gy, gr, ph, fr, delay in spark:
            if t < 1.0 + delay*2.5: continue
            tw = max(0, math.sin(t*fr+ph))**3
            gy2 = gy - 25*t
            stamp(out, gx, gy2, gr, GOLD, 0.9*tw*sp_on*pf, star=True)
    ff.stdin.write((np.clip(out, 0, 1)*255).astype(np.uint8).tobytes())
# hold the exact final reference frame for the last beat
ff.stdin.close(); ff.wait()
