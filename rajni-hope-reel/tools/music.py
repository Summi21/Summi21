"""Synthesised underscore for the reel (pad, santoor-like plucks, drone, bells, whooshes, riser, impact), ducked under the voice."""
import sys, wave, numpy as np
voice_wav, out = sys.argv[1], sys.argv[2]
SR = 48000; DUR = 60.0; N = int(SR * DUR)
t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(1)
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR); n = min(len(sig), N - i)
    if n <= 0 or i < 0: return
    L[i:i+n] += sig[:n] * gain * np.cos((pan + 1) * np.pi / 4)
    R[i:i+n] += sig[:n] * gain * np.sin((pan + 1) * np.pi / 4)
def env_adsr(n, a, r):
    e = np.ones(n); na = int(a * SR); nr = int(r * SR)
    e[:na] = np.linspace(0, 1, na) if na else 1
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e
def pad_note(f, dur, a=1.2, r=1.5):
    n = int(dur * SR); tt = np.arange(n) / SR; s = np.zeros(n)
    for det in (-0.12, 0.0, 0.13):
        ff = f * 2 ** (det / 12)
        for k, amp in [(1, 1), (2, 0.45), (3, 0.22), (4, 0.12), (5, 0.06)]:
            s += amp * np.sin(2 * np.pi * ff * k * tt + rng.uniform(0, 6))
    return s * env_adsr(n, a, r) / 6
def pluck(f, dur=2.4):
    n = int(dur * SR); tt = np.arange(n) / SR; s = np.zeros(n)
    for k in range(1, 9):
        fk = f * k * (1 + 0.0009 * k * k)
        s += np.sin(2 * np.pi * fk * tt) * np.exp(-tt * (2.2 + 1.1 * k)) / k
    s *= np.minimum(1, tt / 0.003)
    return s * 0.6
def bell(f, dur=5.0):
    n = int(dur * SR); tt = np.arange(n) / SR; s = np.zeros(n)
    for p, a, d in [(1, 1, 0.9), (2.0, 0.6, 1.3), (2.76, 0.45, 1.8), (5.4, 0.25, 3), (8.93, 0.12, 4.5)]:
        s += a * np.sin(2 * np.pi * f * p * tt) * np.exp(-tt * d)
    return s * np.minimum(1, tt / 0.002) * 0.35
def lowpass(x, k):
    c = np.cumsum(np.concatenate([[0], x])); return (c[k:] - c[:-k]) / k
def whoosh(dur=1.2, rise=True):
    n = int(dur * SR); x = rng.normal(0, 1, n + 64); x = lowpass(x, 24)[:n] - lowpass(x, 64)[:n] * 0.5
    tt = np.linspace(0, 1, n); e = np.sin(np.pi * tt ** (0.6 if rise else 1.4)) ** 2
    return x * e * 0.9
def impact():
    n = int(4 * SR); tt = np.arange(n) / SR
    f = 75 * np.exp(-tt * 3) + 32; ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-tt * 1.3) * 1.2
    nz = lowpass(rng.normal(0, 1, n + 32), 32)[:n] * np.exp(-tt * 5) * 1.5
    return s + nz
def riser(dur):
    n = int(dur * SR); tt = np.arange(n) / SR; p = tt / dur
    x = rng.normal(0, 1, n + 16); x = x[:n] - lowpass(x, 16)[:n]
    f = 200 + 1400 * p ** 2; tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15
    return (x * 0.25 + tone) * p ** 2.5

# chord loop in D: D  A  Bm  G   (memories part uses Bm G D A)
CH = {'D': [50, 57, 62, 66], 'A': [45, 52, 57, 61], 'Bm': [47, 54, 59, 62], 'G': [43, 50, 55, 59], 'Em': [40, 52, 55, 59]}
plan = []
cur = 0.0
def section(end, chords, cl):
    global cur
    i = 0
    while cur < end - 0.01:
        d = min(cl, end - cur); plan.append((cur, d, chords[i % len(chords)])); cur += d; i += 1
section(9.6, ['D', 'A', 'Bm'], 3.2)
section(19.6, ['Bm', 'G', 'D', 'A'], 2.5)
section(30.1, ['D', 'A', 'Bm', 'G'], 2.625)
section(48.0, ['G', 'D', 'A', 'Bm', 'G', 'A'], 3.0)
section(60.0, ['D', 'A', 'Bm', 'G'], 2.9)
for st, d, c in plan:
    gain = 0.55 if st < 48 else 0.85
    for j, m in enumerate(CH[c]):
        add(pad_note(midi(m), d + 1.4, a=0.8, r=1.4), st, pan=(-0.4 + 0.27 * j), gain=gain * (0.8 if st < 9.6 else 1))
    # santoor arpeggio
    step = 0.4 if st < 19.6 else (0.2 if st < 30.1 else (0.3 if st < 48 else 0.2))
    notes = [m + 12 for m in CH[c][1:]] + [CH[c][2] + 24]
    k = 0; tt0 = st
    while tt0 < st + d - 0.01:
        m = notes[[0, 1, 2, 3, 2, 1][k % 6]]
        g = 0.22 if st < 48 else 0.28
        add(pluck(midi(m)), tt0, pan=0.5 * np.sin(k), gain=g * (0.85 + 0.3 * rng.random())); k += 1; tt0 += step
# tanpura-like drone (D, A)
n = N; dr = np.zeros(n)
for f, a in [(midi(38), 1), (midi(45), 0.6), (midi(50), 0.5)]:
    for k in range(1, 7): dr += a * np.sin(2 * np.pi * f * k * t * (1 + 0.0003 * k)) * (0.6 ** k) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.25 * t + k))
dr *= np.clip(t / 3, 0, 1) * 0.06
L += dr; R += dr
# city pulse (soft heartbeat) 19.6 - 30
for b in np.arange(19.6, 30.0, 60 / 92):
    n2 = int(0.35 * SR); tt = np.arange(n2) / SR
    add(np.sin(2 * np.pi * (55 * np.exp(-tt * 8) + 40) * tt) * np.exp(-tt * 9), b, gain=0.5)
# bells while the temple is built + at HOPE
for bt, f in [(35.6, 880), (37.0, 1175), (38.4, 880), (48.15, 1318), (52.6, 1175), (55.6, 880)]:
    add(bell(f), bt, pan=0.2, gain=0.55)
# transitions
for wt in [9.2, 19.2, 29.8, 35.0, 39.6, 43.7]: add(whoosh(1.0), wt, pan=0, gain=0.35)
add(riser(2.4), 45.7, gain=0.55)
add(impact(), 48.05, gain=0.7)
add(impact() * 0.5, 19.62, gain=0.5)
# master: fade in/out, normalise
fade = np.clip(t / 1.5, 0, 1) * np.clip((59.9 - t) / 2.2, 0, 1)
L *= fade; R *= fade
# duck under voice
with wave.open(voice_wav) as w:
    v = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
    vs = w.getframerate(); ch = w.getnchannels()
v = v.reshape(-1, ch).mean(1)
hop = vs // 50
env = np.array([np.sqrt(np.mean(v[i:i+hop] ** 2)) for i in range(0, len(v), hop)])
env = np.convolve(env, np.ones(9) / 9, mode='same')
duck = 1 - 0.45 * np.clip(env / (env.max() * 0.35), 0, 1)
duck_t = np.arange(len(duck)) / 50
dk = np.interp(t, duck_t, duck, right=1)
L *= dk; R *= dk
peak = max(np.abs(L).max(), np.abs(R).max()); L /= peak; R /= peak
st = (np.stack([L, R], 1) * 0.89 * 32767).astype(np.int16)
with wave.open(out, 'w') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
print('ok')
