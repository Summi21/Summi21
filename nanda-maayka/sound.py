"""Original score + paper/wood foley for the Nanda maayka film. Pure numpy synthesis, no samples.
Writes music.wav and foley.wav; cue times match scenes.js."""
import numpy as np, wave
SR = 44100; T = 60.5; N = int(T * SR)
rng = np.random.default_rng(12)
tt = lambda d: np.arange(int(d * SR)) / SR
norm = lambda s: s / (np.abs(s).max() + 1e-9)
def filt(x, lo=0, hi=None):
    X = np.fft.rfft(x); f = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1); m = np.ones_like(f)
    if hi: m /= 1 + (f / hi) ** 4
    if lo: m /= 1 + (lo / f) ** 4
    return np.fft.irfft(X * m, len(x))
noise = lambda d: rng.standard_normal(int(d * SR))
music = np.zeros((2, N)); fol = np.zeros((2, N))
def add(buf, t0, s, g=1., pan=0.):
    i = int(t0 * SR)
    if i >= N: return
    j = min(N, i + len(s)); s = s[:j - i] * g
    buf[0, i:j] += s * np.cos((pan + 1) * np.pi / 4) * 1.414; buf[1, i:j] += s * np.sin((pan + 1) * np.pi / 4) * 1.414

# ---------- instruments ----------
D4 = 293.66
MAJ = [1, 9/8, 5/4, 3/2, 5/3]           # pahadi / bhupali colour
SAD = [1, 9/8, 6/5, 3/2, 5/3]           # flattened third for longing
def hz(n, sc=MAJ, base=D4): return base * sc[n % 5] * 2 ** (n // 5)
def flute(f, d, f0=None, v=1.):
    t = tt(d + .12); u = t / d; g = np.exp(-t * 22)
    fr = f * (1 + ((f0 / f - 1) * g if f0 else -.03 * g)) * (1 + .0065 * np.sin(2 * np.pi * 5.3 * t) * np.clip(t * 3 - .5, 0, 1))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    s = np.sin(ph) + .32 * np.sin(2 * ph) + .12 * np.sin(3 * ph) + .04 * np.sin(4 * ph)
    s += filt(rng.standard_normal(len(t)), f * .9, f * 3.2) * .16
    e = np.clip(t / .06, 0, 1) * np.clip((d + .12 - t) / .14, 0, 1) * (.86 + .14 * np.sin(np.pi * np.clip(u, 0, 1)))
    return s * e * v / 1.5
def pluck(f, d=1.6, br=.6):
    t = tt(d); s = sum(np.sin(2 * np.pi * f * k * (1 + .0004 * k * k) * t) * np.exp(-t * (2.2 + k * 1.9)) * br ** (k - 1) for k in range(1, 9))
    return norm(s + .25 * filt(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 160)) * np.clip(t / .002, 0, 1)
def pad(fs, d):
    t = tt(d); s = np.zeros_like(t)
    for f in fs:
        for det in (-.0025, .0025): s += sum(np.sin(2 * np.pi * f * (1 + det) * k * t + k) / k ** 1.7 for k in range(1, 6))
    return norm(s) * np.clip(t / .7, 0, 1) * np.clip((d - t) / .9, 0, 1) * (.9 + .1 * np.sin(2 * np.pi * .4 * t))
def dhol(b=1):
    t = tt(.55); s = np.sin(2 * np.pi * np.cumsum(66 + 70 * np.exp(-t * 28)) / SR) * np.exp(-t * 8) + filt(noise(.55), 0, 900) * np.exp(-t * 45) * .7
    return norm(s) * b
def damau(b=1):
    t = tt(.2); s = filt(noise(.2), 700, 4200) * np.exp(-t * 48) + .7 * np.sin(2 * np.pi * 345 * t) * np.exp(-t * 34) + .4 * np.sin(2 * np.pi * 560 * t) * np.exp(-t * 45)
    return norm(s) * b
def manjira(d=.9):
    t = tt(d); return norm(sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * (5 + i)) for i, f in enumerate([2510, 3390, 4720, 6150, 7340])))
def bell(f, d=3.):
    t = tt(d); return norm(sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in [(1, 1, 1.6), (2.02, .6, 2.4), (2.74, .5, 3), (3.76, .3, 4), (5.4, .2, 6)]))

# ---------- foley ----------
def thup(p=1.): # paper sticker landing
    t = tt(.22); return norm(np.sin(2 * np.pi * np.cumsum(150 * p * (.6 + .6 * np.exp(-t * 50))) / SR) * np.exp(-t * 24) + filt(noise(.22), 900, 6500) * np.exp(-t * 60) * .55)
def swish(d=.35, hi=7000):
    n = int(d * SR); u = np.linspace(0, 1, n); return norm(filt(rng.standard_normal(n), 900, hi) * np.sin(np.pi * u) ** 2 * (.6 + .4 * np.repeat(rng.random(n // 300 + 1), 300)[:n]))
def tear(d=.8):
    n = int(d * SR); u = np.linspace(0, 1, n); s = np.zeros(n)
    for _ in range(int(520 * d)):
        i = int(rng.random() ** .8 * n); l = int(rng.uniform(20, 190)); e = min(n, i + l); s[i:e] += rng.standard_normal(e - i) * rng.uniform(.3, 1) * np.linspace(1, 0, e - i)
    return norm(filt(s, 1100, 9000) * np.sin(np.pi * u ** .7) ** .6)
def crackle(d=1.):
    n = int(d * SR); s = np.zeros(n)
    for _ in range(int(60 * d)):
        i = rng.integers(0, n - 400); s[i:i + 300] += rng.standard_normal(300) * np.exp(-np.arange(300) / 40) * rng.uniform(.2, 1)
    u = np.linspace(0, 1, n); return norm(norm(filt(s, 700, 8000)) + .5 * norm(filt(rng.standard_normal(n), 0, 500))) * np.sin(np.pi * u) ** .5
def creak(d=.95):
    t = tt(d); u = t / d; r = 26 + 34 * np.sin(np.pi * u) + 6 * np.sin(2 * np.pi * 3.1 * t); ph = np.cumsum(r) / SR; saw = (ph % 1) ** 6
    s = sum(filt(saw, f * .85, f * 1.15) * a for f, a in [(420, 1), (980, .8), (1730, .5)]); return norm(s) * np.sin(np.pi * u) ** .5
def thunder(d=3.2):
    t = tt(d); s = norm(filt(noise(d), 25, 190)) * np.exp(-t * 1.25) * (.65 + .35 * np.sin(2 * np.pi * 2.3 * t + 1)) + .5 * norm(filt(noise(d), 300, 3500)) * np.exp(-t * 11); return norm(s)
def block(f):
    t = tt(.16); return norm(np.sin(2 * np.pi * f * t) * np.exp(-t * 42) + .4 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 70))
def step():
    t = tt(.12); return norm(filt(noise(.12), 250, 2600) * np.exp(-t * 42) * np.clip(t / .008, 0, 1))
def knock():
    t = tt(.3); return norm(np.sin(2 * np.pi * 135 * t) * np.exp(-t * 22) + .6 * np.sin(2 * np.pi * 310 * t) * np.exp(-t * 36) + filt(noise(.3), 300, 2500) * np.exp(-t * 90) * .5)

# ================= SCORE =================
def tune(t0, beat, notes, sc=MAJ, v=.5, oct=0):
    x = t0; last = None
    for n, l in notes:
        if n is not None:
            f = hz(n + 5 * oct, sc); add(music, x, flute(f, l * beat * .97, last, v), 1, -.15); last = f
        else: last = None
        x += l * beat
def arp(t0, t1, beat, pat, sc=MAJ, g=.2, oct=-1):
    x = t0; k = 0
    while x < t1 - .05:
        n = pat[k % len(pat)]
        if n is not None: add(music, x, pluck(hz(n + 5 * oct, sc)), g * (1.15 if k % 4 == 0 else .85), .35 * (-1) ** k)
        x += beat; k += 1
def groove(t0, t1, bpm, pat, g):
    x = t0; k = 0; b = 60 / bpm / 4
    while x < t1:
        ch = pat[k % len(pat)]; h = rng.uniform(-.004, .004)
        if ch in 'DB': add(music, x + h, dhol(), g, -.2)
        if ch in 'tB': add(music, x + h, damau(), g * .55, .28)
        if ch == 'r': add(music, x, damau(), g * .3, .28); add(music, x + b / 2, damau(), g * .36, .28)
        x += b; k += 1
P1 = [D4 / 2, D4 * 3 / 4];
# A hook: curious plucks
add(music, 1.2, pad([D4 / 2, D4 * .75, D4], 7.6), .16); arp(1.95, 8.2, .24, [0, 2, 3, 5, 4, 3, 2, 3]); tune(1.95, .48, [(3, 1), (4, 1), (5, 2), (4, 1), (3, 1), (2, 2), (None, 1), (2, 1), (3, 1), (1, 1.6)], v=.3)
# B wedding: lilting, manjira
add(music, 8.4, pad([D4 / 2, D4 * 5 / 8, D4 * .75], 5.7), .18); arp(8.6, 13.7, .2, [0, 3, 2, 5, 3, 2, 4, 3, 2], g=.2); groove(10.7, 13.6, 96, 'D.t.t.D.t.tt', .28)
tune(8.6, .4, [(5, 1.5), (6, .5), (7, 1), (6, 1), (5, 1), (4, 1), (3, 2), (4, .5), (5, .5), (7, 1), (6, 1), (5, 2)], v=.32)
for x in np.arange(10.7, 13.7, .625): add(music, x, manjira(), .1, .3)
# C longing: solo flute over thin pad
add(music, 13.8, pad([D4 / 2, D4 * .6, D4 * .75], 6.6), .17); tune(14.0, .62, [(2, 1.6), (1, .4), (0, 2), (3, 1.4), (2, .6), (1, 2), (2, .7), (1, .5), (0, 1.8)], SAD, .4)
# D wrath: low cluster + slow drum
add(music, 20.0, pad([D4 / 4, D4 / 4 * 1.0595, D4 / 2, D4 / 2 * 1.414], 6.4), .34)
for x in [20.75, 21.37, 22.0, 23.06, 23.98, 24.91, 25.75]: add(music, x, dhol(), .62)
tune(23.1, .7, [(2, 1.5), (1, 1), (0, 1.8)], SAD, .17, -1)
# E counsel: warm light returns
add(music, 26.5, pad([D4 / 2, D4 * .75, D4 * 9 / 8], 5.1), .18); arp(26.7, 31.3, .3, [0, None, 3, 2, 5, None, 4, 3], g=.2); tune(29.3, .4, [(3, 1), (4, 1), (5, 1.2), (7, 1.8)], v=.3)
# F1 homecoming with drums, F2 tender farewell
add(music, 31.4, pad([D4 / 2, D4 * 5 / 8, D4 * .75], 4.6), .19); arp(31.7, 35.8, .1875, [0, 3, 5, 3, 2, 5, 3, 2], g=.2); groove(33.1, 35.75, 104, 'D.tDt.D.D.tDtrt.', .42)
tune(33.0, .29, [(5, 1), (6, 1), (7, 2), (6, 1), (5, 1), (4, 1), (5, 2)], v=.34)
add(music, 35.7, pad([D4 / 2, D4 * .625, D4 * 5 / 6], 4.2), .18); arp(36.0, 39.4, .4, [0, 2, 4, 2], g=.17); tune(36.1, .5, [(4, 1.5), (3, .5), (2, 1.5), (1, .5), (0, 2.6)], v=.34)
# G march
add(music, 39.6, pad([D4 / 2, D4 * .75], 6.6), .2); groove(39.7, 45.8, 112, 'D..tD.t.D.rtD.t.', .4); arp(39.7, 45.8, 60 / 112 / 2, [0, 0, 3, 2, 0, 0, 4, 3], g=.18); tune(41.7, 60 / 112, [(3, 1), (4, 1), (5, 2), (4, 1), (3, 1), (2, 1.5)], v=.26)
# H jaikara: full dhol-damau
add(music, 46.0, pad([D4 / 2, D4 * .75, D4], 3.6), .22); groove(47.5, 49.3, 132, 'BrtDtrBtDrtBtrDt', .62)
for x in np.arange(47.5, 49.3, 60 / 132): add(music, x, manjira(), .15, .4)
# I love
add(music, 49.4, pad([D4 / 2, D4 * 5 / 8, D4 * .75], 6.4), .22); arp(49.6, 55.5, .3, [0, 2, 3, 5, 7, 5, 3, 2], g=.2); tune(51.4, .52, [(2, 1), (3, 1), (5, 2), (4, 1), (3, 1), (4, .8), (5, 1.4)], v=.36)
# J finale
add(music, 55.6, pad([D4 / 2, D4 * 5 / 8, D4 * .75, D4], 4.8), .3); groove(55.65, 58.7, 120, 'B.tDtrB.DrtBtrDt', .55); add(music, 58.75, dhol(), .8); add(music, 58.75, damau(), .4)
tune(56.9, .25, [(5, 1), (6, 1), (7, 2), (8, 1), (7, 1), (6, 1), (7, 1), (10, 4)], v=.36); arp(55.7, 58.7, .125, [0, 3, 5, 7, 5, 3], g=.17)
for x in np.arange(55.65, 58.8, .5): add(music, x, manjira(), .16, .4)
for f, p in [(587, -.3), (740, .3)]: add(music, 55.7, bell(f), .3, p)
add(music, 58.75, bell(587, 2.), .28)

# ================= FOLEY =================
add(fol, .02, knock(), .5); add(fol, .22, knock(), .38)
add(fol, 1.08, creak(), .42); add(fol, 1.95, knock(), .3); add(fol, 1.3, swish(.9, 3000), .2)
for i in range(12): add(fol, 2.57 + i * .095, block(520 * 2 ** (i / 12)), .3, -.5 + i / 11)      # twelve petals
add(fol, 4.7, swish(.6), .45)
for x, p in [(2.15, .9), (2.3, 1.1), (5.36, 1), (6.56, .8), (8.6, .9), (10.14, 1.1), (10.75, .9), (11.6, .8), (11.78, 1), (12.2, .9), (14.1, 1), (14.4, 1.1), (17.34, .8), (21.1, .6), (23.06, .7), (22.35, .9), (23.95, .9), (24.25, 1.1), (24.91, .8),
             (26.75, .6), (26.85, 1), (27.15, 1.1), (27.45, .9), (28.32, 1), (29.25, .9), (29.42, 1.1), (30.45, .9), (31.6, .8), (32.01, .9), (33.3, 1), (34.37, 1), (37.36, .9), (38.26, 1), (39.9, .8), (42.36, 1), (43.3, .8),
             (47.45, .9), (47.7, .8), (48.6, .7), (50.16, 1), (51.7, 1), (51.95, .9), (53.92, .9), (54.76, .8), (55.88, .8), (56.37, .65)]: add(fol, x + .1, thup(p), .5, rng.uniform(-.25, .25))
for i in range(11): add(fol, 14.49 + i * .19, swish(.17, 9000), .38, rng.uniform(-.4, .4))          # year pad
add(fol, 13.4, swish(.75), .5); add(fol, 45.65, swish(.75), .5)                                    # page turns
for x in [8.1, 31.1]: [add(fol, x + k * .1, swish(.5, 5000), .4, k * .3 - .3) for k in range(3)]     # paper hills
add(fol, 55.3, swish(.7, 5000), .5)
for x in [26.15, 39.25]: add(fol, x, tear(.8), .55)
add(fol, 17.82, tear(.25), .4)
add(fol, 19.8, crackle(1.1), .55)
for x, g in [(20.85, .8), (21.42, .95), (21.95, .7)]: add(fol, x, thunder(), g, rng.uniform(-.3, .3))
w = filt(noise(6.2), 180, 850); u = np.linspace(0, 1, len(w)); add(fol, 20.4, norm(w) * np.sin(np.pi * u) ** .7 * (.7 + .3 * np.sin(u * 19)), .26)
for i in range(8): add(fol, 22.75 + i * .1, crackle(.12), .25, rng.uniform(-.5, .5))
add(fol, 35.4, swish(.8, 4000), .4)
for x in np.arange(4.95, 8.2, .262): add(fol, x, step(), .14, rng.uniform(-.4, .4))
for x in np.arange(33.2, 34.8, .175): add(fol, x, step(), .13)
for x in np.arange(39.8, 45.6, .197): add(fol, x, step(), .2, rng.uniform(-.4, .4))
for x in np.arange(39.85, 45.6, .394): add(fol, x, bell(1568 * rng.uniform(.98, 1.02), .5), .13, .4) # khadu's bell
w = filt(noise(3.4), 300, 1500); u = np.linspace(0, 1, len(w)); add(fol, 42.8, norm(w) * np.sin(np.pi * u) ** .8, .2)
for i in range(4): add(fol, 46.19 + i * .24 + .29, knock(), .75, -.4 + i * .27); add(fol, 46.19 + i * .24 + .29, thup(.6), .5)
add(fol, 49.05, swish(.6), .45)
for i in range(5): add(fol, 51.36 + i * .09, block(420 * [1, 9/8, 5/4, 3/2, 2][i]), .26, -.3 + i * .15)
for i in range(5): add(fol, 56.1 + i * .09, block(700 * [1, 9/8, 5/4, 3/2, 2][i]), .22, -.4 + i * .2)
add(fol, 59.2, creak(.8), .4); add(fol, 60.05, knock(), .7); add(fol, 60.1, thup(.6), .4)

# shared room reverb on the music, tiny bit on foley
def room(b, dec, mix):
    n = int(dec * SR); t = np.arange(n) / SR; nf = 1 << int(np.ceil(np.log2(N + n))); o = np.empty_like(b)
    for ch in range(2):
        ir = filt(rng.standard_normal(n), 150, 5000) * np.exp(-6.9 * t / dec); ir /= np.sqrt((ir ** 2).sum())
        o[ch] = b[ch] + mix * np.fft.irfft(np.fft.rfft(b[ch], nf) * np.fft.rfft(ir, nf), nf)[:N]
    return o
fade = np.clip((T - np.arange(N) / SR) / .35, 0, 1)
for name, b in [('music.wav', room(music, 1.6, .28)), ('foley.wav', room(fol, .5, .12))]:
    b = b * fade; b = np.tanh(b / np.abs(b).max() * 1.6) / np.tanh(1.6) * .92
    with wave.open(name, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b.T * 32767).astype('<i2').tobytes())
