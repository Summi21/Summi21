"""Prepare photo assets: temple cut-out from screenshot, corner fill, upscale, heuristic depth maps."""
import sys, numpy as np
from PIL import Image, ImageFilter
shot, portrait, out = sys.argv[1], sys.argv[2], sys.argv[3]

def blur(a, r):
    return np.asarray(Image.fromarray(np.clip(a,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float)

def diffuse_fill(img, known, iters=12):
    """Fill unknown pixels by repeated masked blurs (push-pull style)."""
    img = img.astype(float).copy(); k = known.astype(float)
    acc = img * k[..., None]; w = k.copy()
    for r in [2, 4, 8, 16, 32, 64, 96]:
        ba = np.stack([blur(acc[..., c] / 1.0, r) for c in range(3)], -1)
        bw = blur(w * 255, r) / 255.0
        est = ba / np.maximum(bw[..., None], 1e-3)
        fill = (w < 0.999)
        acc = np.where(fill[..., None], est * np.maximum(bw, 0.0)[..., None], acc)
        w = np.where(fill, np.maximum(w, bw), w)
    res = np.where(known[..., None], img, acc / np.maximum(w[..., None], 1e-3))
    return res

# ---- temple ----
S = np.asarray(Image.open(shot).convert('RGB')).astype(float)
cx, cy, R = 540, 1170, 446
crop = S[cy-R:cy+R, cx-R:cx+R]
yy, xx = np.mgrid[0:2*R, 0:2*R]
Rk = R - 12
dx, dy = xx - R + 0.5, yy - R + 0.5
rr = np.sqrt(dx**2 + dy**2)
known = rr < Rk
# circle inversion: mirror outside pixels back inside, so texture continues naturally
f = np.where(known, 1.0, (Rk**2) / np.maximum(rr**2, 1))
sx = np.clip((R - 0.5 + dx * f).astype(int), 0, 2*R-1)
sy = np.clip((R - 0.5 + dy * f).astype(int), 0, 2*R-1)
mir = crop[sy, sx]
soft = np.clip((rr - Rk) / 30.0, 0, 1)
mb = np.stack([blur(mir[..., c], 3) for c in range(3)], -1)
filled = mir * (1 - soft[..., None]) + mb * soft[..., None]
filled = np.where(known[..., None], crop, filled)
T = Image.fromarray(np.clip(filled, 0, 255).astype(np.uint8)).resize((2048, 2048), Image.LANCZOS)
T = T.filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
T.save(f'{out}/temple.jpg', quality=94)

# depth for temple (0 far .. 1 near), in 2048 space
t = np.asarray(T).astype(float); H = t.shape[0]
r, g, b = t[..., 0], t[..., 1], t[..., 2]
Y, X = np.mgrid[0:H, 0:H] / H
sky = (b > r + 12) & (b > 150) & (Y < 0.55)
depth = np.zeros((H, H))
# ground: grows toward the bottom
depth = 0.35 + 0.65 * np.clip((Y - 0.38) / 0.62, 0, 1) ** 1.2
# hill behind
hill = (~sky) & (Y < 0.62)
depth = np.where(hill, np.minimum(depth, 0.25 + 0.2 * np.clip((Y - 0.2) / 0.4, 0, 1)), depth)
bright = (t.mean(2) > 175) & ((t.max(2) - t.min(2)) < 60)
reddish = (r > 140) & (r > g + 50)
gold = (r > 150) & (g > 110) & (b < 90)
structure = (bright | reddish | gold)
box_t = (X > 0.04) & (X < 0.50) & (Y > 0.15) & (Y < 0.58)
box_g = (X > 0.47) & (X < 0.93) & (Y > 0.22) & (Y < 0.68)
st = structure & (box_t | box_g)
stm = blur(st * 255.0, 6) / 255.0
stm = np.clip(stm * 2.2, 0, 1)
sdepth = np.where(box_g, 0.62, 0.55)
depth = depth * (1 - stm) + sdepth * stm
depth = np.where(sky, 0.0, depth)
depth = blur(depth * 255, 5)
Image.fromarray(depth.astype(np.uint8)).save(f'{out}/temple_depth.png')

# ---- portrait ----
P = Image.open(portrait).convert('RGB')
P.save(f'{out}/portrait.jpg', quality=94)
W, Hh = P.size
Yp, Xp = np.mgrid[0:Hh, 0:W]
d = np.full((Hh, W), 0.15)
def ell(cx, cy, rx, ry):
    return np.clip(1.6 - ((Xp-cx)/rx)**2 - ((Yp-cy)/ry)**2, 0, 1)
people = np.maximum.reduce([
    ell(480, 470, 230, 300), ell(420, 1150, 420, 620),
    ell(1300, 480, 250, 320), ell(1300, 1180, 600, 640)])
d = np.maximum(d, 0.15 + 0.7 * np.clip(people, 0, 1))
sofa = np.clip((Yp - 620) / 200, 0, 1) * 0.45
d = np.maximum(d, sofa)
d = blur(d * 255, 30)
Image.fromarray(d.astype(np.uint8)).save(f'{out}/portrait_depth.png')
print('ok')
