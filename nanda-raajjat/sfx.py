"""Synthesise the music bed + SFX for the Nanda Raj Jat video (no samples, pure numpy).
Writes bed.wav (drone + wind, ducked under voice later) and hits.wav (whooshes, impacts, bells, dhol...)."""
import numpy as np, wave
SR = 44100
T = 59.5
N = int(T * SR)
rng = np.random.default_rng(7)

def write(path, st):
    st = np.clip(st, -1, 1)
    data = (st * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())

def tt(d): return np.arange(int(d * SR)) / SR
def env_ad(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(t / max(a, 1e-4), 1) * np.exp(-np.maximum(t - a, 0) / d)

def fft_filter(x, lo=0, hi=SR / 2):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if hi < SR / 2: m *= 1 / (1 + (f / hi) ** 4)
    if lo > 0: m *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    return np.fft.irfft(X * m, len(x))

def svf_bp(x, fc, q=2.0):
    """state-variable band-pass with per-sample cutoff array"""
    lp = bp = 0.0; out = np.empty_like(x)
    f = 2 * np.sin(np.pi * np.clip(fc, 20, 12000) / SR)
    for i in range(len(x)):
        hp = x[i] - lp - bp / q
        bp += f[i] * hp
        lp += f[i] * bp
        out[i] = bp
    return out

IR = None
def reverb(x, dec=1.8, mix=.35):
    global IR
    if IR is None:
        n = int(dec * SR); t = np.arange(n) / SR
        IR = np.stack([rng.standard_normal(n) * np.exp(-t * 6.9 / dec) for _ in range(2)])
        IR /= np.abs(IR).sum(axis=1, keepdims=True) ** .5 * 8
    L = len(x) + IR.shape[1]
    nf = 1 << int(np.ceil(np.log2(L)))
    X = np.fft.rfft(x, nf)
    wet = np.stack([np.fft.irfft(X * np.fft.rfft(IR[c], nf), nf)[:L] for c in range(2)])
    dry = np.stack([np.pad(x, (0, L - len(x)))] * 2)
    return dry * (1 - mix) + wet * mix

hits = np.zeros((2, N)); bed = np.zeros((2, N))
def add(buf, t0, sig, g=1.0, pan=0.0, rev=None):
    if sig.ndim == 1:
        sig = reverb(sig, *rev) if rev else np.stack([sig, sig])
    sig = sig * g
    sig[0] *= np.sqrt((1 - pan) / 2) * 1.414; sig[1] *= np.sqrt((1 + pan) / 2) * 1.414
    i = int(t0 * SR); j = min(N, i + sig.shape[1])
    if i < N: buf[:, i:j] += sig[:, :j - i]

# ---------------- sound makers ----------------
def whoosh(d=.8, f0=250, f1=3500, f2=500):
    n = int(d * SR); u = np.linspace(0, 1, n)
    fc = np.where(u < .6, f0 * (f1 / f0) ** (u / .6), f1 * (f2 / f1) ** ((u - .6) / .4))
    s = svf_bp(rng.standard_normal(n), fc, 1.6)
    e = np.sin(np.pi * u ** .8) ** 2
    return s * e / (np.abs(s * e).max() + 1e-9)

def riser(d=1.5):
    n = int(d * SR); u = np.linspace(0, 1, n)
    s = svf_bp(rng.standard_normal(n), 200 * (40) ** u, 3) * u ** 2.2
    ph = 2 * np.pi * np.cumsum(90 * 8 ** u) / SR
    s = s / (np.abs(s).max() + 1e-9) + .35 * np.sin(ph) * u ** 2 + .2 * np.sin(ph * 1.5) * u ** 3
    return s / np.abs(s).max()

def impact(d=2.5, f=58):
    n = int(d * SR); t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(f * (0.5 + 0.5 * np.exp(-t * 6))) / SR) * np.exp(-t * 2.2)
    nz = fft_filter(rng.standard_normal(n), hi=1800) * np.exp(-t * 14)
    crack = rng.standard_normal(n) * np.exp(-t * 60) * .5
    s = sub * 1.0 + nz * .9 + crack
    return s / np.abs(s).max()

def bell(f0=480, d=5.0):
    t = tt(d); s = np.zeros_like(t)
    for r, a, dec in [(0.5, .5, 3.5), (1, 1, 2.6), (1.19, .55, 1.6), (1.56, .45, 1.4), (2.0, .35, 1.2), (2.51, .3, .9), (2.66, .25, .8), (3.01, .2, .6), (4.1, .12, .4)]:
        s += a * np.sin(2 * np.pi * f0 * r * t + rng.random() * 6) * np.exp(-t / dec) * (1 + .05 * np.sin(2 * np.pi * 4.5 * t))
    s += rng.standard_normal(len(t)) * np.exp(-t * 80) * .4
    return s / np.abs(s).max()

def shimmer(d=2.0, lo=2500, hi=7000, k=40):
    t = tt(d); s = np.zeros_like(t); u = t / d
    for _ in range(k):
        f = rng.uniform(lo, hi); st = rng.uniform(0, .7) * d
        e = np.clip((t - st) * 30, 0, 1) * np.exp(-np.maximum(t - st, 0) * rng.uniform(2, 6))
        s += np.sin(2 * np.pi * f * t) * e
    s *= np.sin(np.pi * u) ** .5
    return s / np.abs(s).max()

def tick(f=2200):
    t = tt(.05); return np.sin(2 * np.pi * f * t) * np.exp(-t * 140)

def dhol(kind):
    t = tt(.6)
    if kind == 'D':  # bass side
        s = np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 25)) / SR) * np.exp(-t * 7)
        s += fft_filter(rng.standard_normal(len(t)), hi=600) * np.exp(-t * 40) * .6
    else:            # treble stick 'tak'
        s = fft_filter(rng.standard_normal(len(t)), lo=900, hi=5000) * np.exp(-t * 45)
        s += np.sin(2 * np.pi * 420 * t) * np.exp(-t * 30) * .5
    return s / np.abs(s).max()

def conch(d=3.2, f=233):
    t = tt(d); u = t / d
    vib = 1 + .006 * np.sin(2 * np.pi * 5.2 * t)
    ph = 2 * np.pi * np.cumsum(f * vib * (1 + .03 * np.minimum(t * 3, 1))) / SR
    s = sum(np.sin(k * ph) / k ** 1.2 for k in range(1, 9))
    s = fft_filter(s, hi=1600) * np.minimum(u * 5, 1) * np.minimum((1 - u) * 3, 1)
    s += fft_filter(rng.standard_normal(len(t)), lo=600, hi=3000) * .05
    return s / np.abs(s).max()

# ---------------- bed: drone + wind ----------------
t = np.arange(N) / SR
drone = np.zeros(N)
for f, a in [(73.42, 1), (110.0, .6), (146.83, .45), (220.0, .18), (293.66, .1)]:
    drone += a * sum(np.sin(2 * np.pi * f * k * t + k) / k ** 1.6 for k in range(1, 5)) * (1 + .25 * np.sin(2 * np.pi * (.07 + f / 3000) * t))
drone = fft_filter(drone, hi=900)
denv = np.interp(t, [0, 1.5, 3.3, 12, 17.9, 26, 34.3, 44, 48.6, 55.2, 58, 59.5], [0, .2, .55, .7, .9, .75, .8, .7, .9, 1.0, .9, 0])
drone *= denv / np.abs(drone).max()
# pulse (heartbeat-like low thump every beat) to build tension in the map + khadu scenes
pulse = np.zeros(N)
for b in np.arange(18.2, 34.2, 60 / 72):
    i = int(b * SR); s = impact(.5, 45) * .5; pulse[i:i + len(s)] += s[:N - i]
wind = fft_filter(rng.standard_normal(N), lo=120, hi=900)
wind /= np.abs(wind).max()
wenv = np.interp(t, [0, 3.3, 11, 12.1, 34.2, 36, 44.1, 45, 48.4, 49, 59.5], [0, .35, .35, .1, .1, .3, .3, 1.0, 1.0, .1, 0]) * (0.7 + .3 * np.sin(2 * np.pi * .13 * t) ** 2)
wind *= wenv
bed[0] = drone * .55 + pulse * .55 + wind * .32
bed[1] = drone * .55 + pulse * .55 + np.roll(wind, 2205) * .32

# ---------------- hits timeline ----------------
REV = (2.2, .4)
# intro: typewriter ticks, riser -> 2027 slam
for i, x in enumerate(np.linspace(.08, 1.05, 12)): add(hits, x, tick(1800 + (i % 3) * 300), .25, (i % 2) * .4 - .2)
add(hits, .2, riser(1.35), .45, rev=REV)
add(hits, 1.55, impact(3), .95, rev=REV); add(hits, 1.58, shimmer(2.2), .25, rev=REV)
# scene transitions
for x in [3.05, 11.95, 17.8, 26.1, 34.1, 43.95, 48.45, 55.05]: add(hits, x, whoosh(.75), .5, rev=(1.2, .3))
add(hits, 4.4, shimmer(2.5, 1800, 5000), .22, -.3, rev=REV)
add(hits, 9.95, impact(2, 70), .45, rev=REV)
# Maa Nanda: temple bell + low hit
add(hits, 12.37, bell(520, 5), .55, -.2, rev=(3, .45)); add(hits, 12.37, impact(2.5, 50), .6, rev=REV)
add(hits, 14.6, tick(1500), .4); add(hits, 16.1, tick(1700), .4)
add(hits, 14.6, shimmer(.8), .15); add(hits, 16.1, shimmer(.8), .15)
# map: pings at waypoints, route sweep
for x in [18.3, 19.9, 20.7, 21.1, 21.9, 22.7, 23.6]: add(hits, x, bell(1320, .8), .14, rng.uniform(-.5, .5), rev=REV)
add(hits, 18.9, whoosh(4.9, 300, 1800, 900), .18, rev=REV)
add(hits, 23.0, riser(1.37), .45, rev=REV); add(hits, 24.37, impact(3), .9, rev=REV); add(hits, 24.4, bell(390, 4), .3, rev=(3, .45))
# khadu: drawing scribble + callout ticks + reveal
add(hits, 26.5, whoosh(1.6, 1200, 4000, 1500), .15, .3)
add(hits, 28.0, tick(1900), .4); add(hits, 29.6, tick(1700), .4)
add(hits, 28.7, impact(2.4, 62), .65, rev=REV); add(hits, 28.75, shimmer(2), .25, rev=REV)
add(hits, 31.3, shimmer(2.4, 1500, 4500), .25, rev=REV)
# 280 km counter ticks (accelerating then slowing)
cnt = 34.6 + 2.7 * np.array([.5 - .5 * np.cos(np.pi * u) for u in np.linspace(0, 1, 40)])
for i, x in enumerate(cnt): add(hits, x, tick(2600), .16, .2)
add(hits, 37.3, bell(1046, 1.5), .3, rev=REV)
# procession: pahadi dhol groove + pills + bells
beat = 60 / 132
pat = 'D.tD.tt.D.tD.Dt.'
x = 38.25; k = 0
while x < 43.7:
    c = pat[k % len(pat)]
    if c != '.': add(hits, x, dhol(c), (.55 if c == 'D' else .32) * (1.15 if k % 8 == 0 else 1), (-.25 if c == 'D' else .25))
    x += beat / 2; k += 1
for x in [38.4, 40.8, 41.7]: add(hits, x, tick(1400), .35); add(hits, x, shimmer(.6), .12)
for x in [40.8, 42.4]: add(hits, x, bell(700, 2.5), .22, .5, rev=(2, .4))
# homkund: deep bell, farewell shimmer rising
add(hits, 44.4, impact(2.5, 55), .6, rev=REV)
add(hits, 46.3, bell(330, 6), .5, rev=(3, .5)); add(hits, 46.4, shimmer(2.5, 1200, 6000, 60), .25, rev=(3, .5))
# finale
add(hits, 47.4, riser(1.4), .5, rev=REV)
add(hits, 48.8, impact(3), 1.0, rev=REV)
for x in [50.3, 51.6, 53.2]: add(hits, x, whoosh(.45, 600, 5000, 1200), .35)
add(hits, 51.6, impact(1.5, 80), .4)
add(hits, 54.0, impact(2.5, 50), .85, rev=REV)
add(hits, 55.35, impact(4, 48), 1.0, rev=REV)
add(hits, 55.35, conch(3.4), .35, rev=(3, .5))
add(hits, 55.4, bell(520, 5), .45, -.3, rev=(3, .5)); add(hits, 55.6, bell(780, 4), .3, .3, rev=(3, .5))
add(hits, 55.4, shimmer(3, 2000, 7000, 70), .3, rev=(3, .5))

bed /= np.abs(bed).max() / .9
hits /= np.abs(hits).max() / .95
fade = np.clip((T - t) / 1.2, 0, 1)
write('bed.wav', bed * fade); write('hits.wav', hits * fade)
print('ok')
