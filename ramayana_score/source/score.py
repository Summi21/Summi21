"""30 s background score + dialogue for a Ramayana forest-exile scene.

Everything except the string section (VSCO 2 CE, CC0) and the two voices (Piper Hindi
models) is synthesised here: tanpura, bansuri, temple bells, forest, tabla, manjira, shankh.
Sa = D.  Outputs full mix + stems.
"""
import glob, os, re, sys
import numpy as np, soundfile as sf
from scipy import signal

SR = 48000
DUR = 30.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else HERE

GAP = 0.40
RAM_END = 29.35
# design timeline (where the music was written) -> real timeline (set from the voice lengths in main)
_W_OLD = [0, 22.0, 26.6, 26.9, 29.77, 30.0]
_W_NEW = list(_W_OLD)
def W(t): return np.interp(t, _W_OLD, _W_NEW)
def W_inv(t): return np.interp(t, _W_NEW, _W_OLD)

def t_axis(n): return np.arange(n) / SR
def hz(midi): return 440.0 * 2 ** ((midi - 69) / 12)
NOTE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
def m(name):
    p, o = re.match(r'([A-G]#?)(-?\d)', name).groups()
    return 12 * (int(o) + 1) + NOTE[p]

def stereo(x, pan=0.0):
    a = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1)

def place(bus, x, at, warp=True):
    if warp: at = float(W(at))
    i = int(round(at * SR))
    if i >= len(bus): return
    x = x[: len(bus) - i]
    if i < 0: x, i = x[-i:], 0
    bus[i:i + len(x)] += x

def bp(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x, axis=0)
def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x, axis=0)
def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x, axis=0)

def smooth_env(points, n=N, warp=None):
    """Piecewise-cosine envelope through (time, value) points."""
    if warp is None: warp = (n == N)
    if warp: points = [(float(W(a)), v) for a, v in points]
    t = t_axis(n); out = np.full(n, points[0][1], float)
    for (t0, v0), (t1, v1) in zip(points, points[1:]):
        k = (t >= t0) & (t < t1)
        u = (t[k] - t0) / max(t1 - t0, 1e-9)
        out[k] = v0 + (v1 - v0) * (0.5 - 0.5 * np.cos(np.pi * u))
    out[t >= points[-1][0]] = points[-1][1]
    return out

# ---------------------------------------------------------------- reverb
def make_ir(rt60, length, damp_hz, predelay=0.012, seed=1):
    r = np.random.default_rng(seed)
    n = int(length * SR); t = t_axis(n)
    ir = np.zeros((n, 2))
    for c in range(2):
        noise = r.standard_normal(n) * np.exp(-6.91 * t / rt60)
        # high frequencies die faster
        hf = hp(noise, damp_hz) * np.exp(-6.91 * t / (rt60 * 0.35))
        ir[:, c] = lp(noise, damp_hz) + 0.5 * hf
    ir[: int(predelay * SR)] = 0
    ir *= np.minimum(1, t / 0.02)[:, None]
    return ir / np.sqrt(np.sum(ir ** 2) / 2)

HALL = make_ir(3.4, 4.5, 5000, 0.025, 1)
ROOM = make_ir(0.9, 1.5, 6000, 0.008, 2)

def reverb(x, ir, wet):
    if x.ndim == 1: x = stereo(x)
    y = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], 1)
    return x * (1 - wet) + y * wet

# ---------------------------------------------------------------- tanpura
def tanpura_pluck(f, dur=7.0, seed=0):
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = t_axis(n); y = np.zeros(n)
    nh = int(min(60, 9000 / f))
    centre = 3 + 22 * (1 - np.exp(-t / 1.6))           # jawari: the bright band sweeps upward
    width = 5 + 4 * t / dur
    for k in range(1, nh + 1):
        fk = f * k * (1 + 0.00004 * k * k)
        amp = k ** -0.85 * (0.35 + 0.65 * np.exp(-((k - centre) / width) ** 2))
        dec = np.exp(-t / (4.5 / (1 + 0.04 * k)))
        y += amp * dec * np.sin(2 * np.pi * fk * t + r.uniform(0, 2 * np.pi))
    y *= np.minimum(1, t / 0.012)
    return y * (1 - np.exp(-(dur - t) / 0.3))

def tanpura():
    bus = np.zeros((N, 2))
    sa, pa, sa_lo = hz(m('D3')), hz(m('A2')), hz(m('D2'))
    cycle = [(pa, 0.0, -0.25), (sa, 0.85, -0.05), (sa * 1.0006, 1.7, 0.05), (sa_lo, 2.55, 0.25)]
    T = 3.6; c = 0; start = 0.2
    while start < DUR:
        for f, off, pan in cycle:
            place(bus, stereo(tanpura_pluck(f, seed=c), pan), start + off, warp=False); c += 1
        start += T
    env = smooth_env([(0, 0), (1.2, 0.9), (20, 1.0), (22, 0.85), (29, 0.8), (30, 0.0)])
    return bus * env[:, None] / np.max(np.abs(bus))

# ---------------------------------------------------------------- bansuri
SA = m('D4')
SW = {'S': 0, 'r': 1, 'R': 2, 'g': 3, 'G': 4, 'm': 5, 'M': 6, 'P': 7, 'd': 8, 'D': 9, 'n': 10, 'N': 11}
def swar(s):
    """'S' 'R' 'G' 'P' 'D' with ' for upper octave and . for lower: S' D. """
    k = SA + SW[s[0]]
    k += 12 * s.count("'") - 12 * s.count('.')
    return k

def bansuri_phrase(notes, start, amp=1.0, breath=0.05):
    """notes: list of (swar, duration, glide_in_seconds). Continuous breath, meend between notes."""
    total = sum(d for _, d, _ in notes)
    n = int((total + 0.6) * SR); t = t_axis(n)
    pitch = np.zeros(n); vib_gate = np.zeros(n)
    pos = 0.0; prev = None
    for sw, d, glide in notes:
        k = swar(sw); i0, i1 = int(pos * SR), int((pos + d) * SR)
        seg = np.full(i1 - i0, float(k))
        if prev is not None and glide > 0:
            g = min(int(glide * SR), len(seg))
            u = np.linspace(0, 1, g); seg[:g] = prev + (k - prev) * (0.5 - 0.5 * np.cos(np.pi * u))
        pitch[i0:i1] = seg
        # vibrato fades in on held notes
        tt = np.arange(i1 - i0) / SR
        vib_gate[i0:i1] = np.clip((tt - 0.35) / 0.5, 0, 1) * (d > 0.6)
        prev = k; pos += d
    pitch[int(pos * SR):] = prev
    vib = 0.11 * vib_gate * np.sin(2 * np.pi * 5.2 * t + 0.3 * np.sin(2 * np.pi * 0.4 * t))
    f = hz(pitch + vib) * (1 + 0.0015 * lp(rng.standard_normal(n), 6) * 8)
    ph = 2 * np.cumsum(f) / SR * np.pi
    tone = (np.sin(ph) + 0.22 * np.sin(2 * ph + 0.4) + 0.09 * np.sin(3 * ph + 1.1) + 0.03 * np.sin(4 * ph))
    air = lp(rng.standard_normal(n), 900) * np.sin(ph) * 0.6 + bp(rng.standard_normal(n), 1800, 7000) * 0.5
    env = smooth_env([(0, 0), (0.18, 1.0), (total - 0.35, 0.85), (total + 0.25, 0.0)], n)
    # breath swells a little on each note
    env *= 0.92 + 0.08 * np.sin(2 * np.pi * 0.7 * t)
    y = (tone + breath * air) * env * amp
    return y, start

def bansuri(tail=False):
    phrases = [
        # alaap: slow, floating (Bhoopali flavour: S R G P D)
        ([('G', 0.9, 0), ('R', 0.55, 0.25), ('G', 0.45, 0.12), ('P', 1.2, 0.3), ('G', 0.5, 0.22), ('R', 0.5, 0.15), ('S', 1.4, 0.35)], 1.6, 0.85),
        ([('P.', 0.35, 0), ('D.', 0.35, 0.08), ('S', 0.5, 0.1), ('R', 0.45, 0.1), ('G', 0.6, 0.1), ('P', 0.45, 0.12), ('D', 0.9, 0.2),
          ("S'", 1.5, 0.3), ('D', 0.4, 0.15), ('P', 1.3, 0.3)], 8.2, 0.95),
        # melody over the build
        ([('G', 0.4, 0), ('P', 0.4, 0.08), ('D', 0.8, 0.1), ('P', 0.4, 0.12), ('G', 0.4, 0.1), ('R', 0.8, 0.15), ('G', 0.4, 0.1),
          ('P', 0.4, 0.08), ("S'", 0.8, 0.18), ("R'", 0.6, 0.12), ("S'", 0.5, 0.1), ('D', 1.4, 0.25)], 14.6, 1.0),
        # rising into the peak, lands on S' at 21.9
        ([('P', 0.4, 0), ('D', 0.4, 0.08), ("S'", 0.5, 0.1), ("G'", 0.9, 0.3), ("R'", 0.9, 0.25)], 19.0, 0.9),
        ([("S'", 0.6, 0.0)], 21.75, 0.55),
    ]
    if tail:   # last breath, laid over the end of Shri Ram's line and into the shankh
        phrases = [([('G', 0.3, 0), ('R', 0.25, 0.1), ('S', 1.2, 0.25)], 28.75, 0.5)]
    bus = np.zeros((N, 2))
    for notes, at, amp in phrases:
        total = sum(d for _, d, _ in notes)
        k = float(W(at + total) - W(at)) / total
        notes = [(sw, d * k, gl * min(k, 1.0)) for sw, d, gl in notes]
        y, _ = bansuri_phrase(notes, at, amp)
        place(bus, stereo(y, 0.12), at)
    return bus / np.max(np.abs(bus))

# ---------------------------------------------------------------- bells
def bell(f0, dur, bright=1.0, seed=0):
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = t_axis(n); y = np.zeros(n)
    partials = [(0.5, 0.6, 1.0), (1.0, 1.0, 0.8), (1.19, 0.5, 0.55), (1.5, 0.45, 0.45), (2.0, 0.55, 0.38),
                (2.52, 0.3 * bright, 0.25), (2.66, 0.25 * bright, 0.22), (3.01, 0.2 * bright, 0.18), (4.2, 0.12 * bright, 0.1), (5.43, 0.07 * bright, 0.07)]
    for ratio, a, d in partials:
        for det in (-0.6, 0.6):                         # doublets -> the slow warble of a cast bell
            f = f0 * ratio + det * ratio
            y += a * np.exp(-t / (d * dur)) * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28))
    strike = bp(r.standard_normal(n), 2000, 9000) * np.exp(-t / 0.004) * 0.6
    return (y + strike) * np.minimum(1, t / 0.0015)

def ghanti(start, count, rate, f0, seed):
    """A small hand bell rung by its clapper."""
    out = np.zeros(int((count / rate + 2.5) * SR))
    for i in range(count):
        b = bell(f0 * (1 + 0.002 * np.sin(i)), 2.0, 1.3, seed + i) * (0.75 + 0.25 * np.cos(i * 1.7)) * np.exp(-i * 0.05)
        j = max(0, int(i / rate * SR + rng.uniform(-0.01, 0.01) * SR))
        k = min(len(b), len(out) - j)
        out[j:j + k] += b[:k]
    return out, start

def bells():
    bus = np.zeros((N, 2))
    place(bus, stereo(lp(bell(hz(m('D4')), 9.0, 0.9, 1), 4500) * 1.0, -0.35), 0.05)    # big temple bell, distant
    place(bus, stereo(lp(bell(hz(m('A4')), 7.0, 0.8, 2), 5000) * 0.55, 0.35), 9.5)
    place(bus, stereo(lp(bell(hz(m('D4')), 8.0, 0.9, 3), 4500) * 0.6, -0.3), 18.6)
    y, at = ghanti(3.8, 7, 4.2, hz(m('D6')), 10); place(bus, stereo(y * 0.22, 0.45), at)
    y, at = ghanti(12.3, 5, 4.0, hz(m('A5')), 20); place(bus, stereo(y * 0.16, -0.45), at)
    return bus / np.max(np.abs(bus))

# ---------------------------------------------------------------- forest
def forest():
    n = N; t = t_axis(n); bus = np.zeros((n, 2))
    for c in range(2):
        wind = lp(rng.standard_normal(n), 500) * (0.5 + 0.5 * lp(rng.standard_normal(n), 0.3) * 30)
        leaves = bp(rng.standard_normal(n), 2500, 7000) * np.clip(lp(rng.standard_normal(n), 1.5) * 25, 0, 1)
        stream = bp(rng.standard_normal(n), 400, 2500) * (0.6 + 0.4 * np.abs(lp(rng.standard_normal(n), 12) * 10))
        bus[:, c] = 0.5 * wind + 0.25 * leaves + 0.12 * stream
    bus /= np.max(np.abs(bus))

    def chirp(dur, f0, f1, wob=0.0):
        k = int(dur * SR); tt = t_axis(k)
        f = f0 + (f1 - f0) * (tt / dur) ** 0.7 + wob * np.sin(2 * np.pi * 38 * tt)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / dur) ** 2

    birds = np.zeros((n, 2))
    # koel: the two-note rising "ku-hoo" of the Indian forest
    for at, pan, g in [(2.6, -0.6, 1.0), (10.8, 0.55, 0.8), (16.9, -0.5, 0.55)]:
        call = np.concatenate([chirp(0.22, 1150, 1250), np.zeros(int(0.07 * SR)), chirp(0.42, 1300, 1850)])
        for rep in range(2):
            place(birds, stereo(call * g * (1 + 0.15 * rep), pan), at + rep * 0.85)
    # small birds
    for _ in range(26):
        at = rng.uniform(0.5, 20.5)
        pan = rng.uniform(-0.9, 0.9); f = rng.uniform(3200, 5600)
        trill = np.concatenate([np.concatenate([chirp(0.045, f, f * rng.uniform(1.1, 1.4), 120), np.zeros(int(0.03 * SR))]) for _ in range(rng.integers(2, 6))])
        place(birds, stereo(trill * rng.uniform(0.15, 0.45), pan), at)
    birds = reverb(birds, ROOM, 0.35)
    env = smooth_env([(0, 0), (2.0, 1.0), (19, 0.85), (22, 0.45), (29.2, 0.4), (30, 0)])
    birds_env = smooth_env([(0, 1), (19.5, 0.8), (21.5, 0.0)])
    return (bus * 0.55 + birds * birds_env[:, None]) * env[:, None]

# ---------------------------------------------------------------- tabla + manjira
def dayan(kind, f0):  # 1 s long, same as bayan
    n = int(1.0 * SR); t = t_axis(n)
    if kind == 'na':
        parts = [(1, 1.0, 0.32), (2, 0.55, 0.22), (3, 0.35, 0.16), (4, 0.25, 0.12), (5, 0.12, 0.08)]
    else:   # 'tin' - damped, ringing on the 2nd mode
        parts = [(1, 0.25, 0.07), (2, 0.9, 0.18), (3, 0.3, 0.07), (4, 0.15, 0.05)]
    y = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f0 * k * t) for k, a, d in parts)
    y += bp(rng.standard_normal(n), 1500, 6000) * np.exp(-t / 0.006) * 0.5
    return y * np.minimum(1, t / 0.001)

def bayan():
    n = int(1.0 * SR); t = t_axis(n)
    f = 78 + 22 * (1 - np.exp(-t / 0.15))             # the palm slides and the pitch rises: "ge"
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.42) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.2)
    y += lp(rng.standard_normal(n), 400) * np.exp(-t / 0.01) * 0.6
    return y * np.minimum(1, t / 0.002)

def manjira():
    n = int(1.4 * SR); t = t_axis(n)
    y = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f, a, d in
            [(2810, 1, 0.5), (2834, 0.8, 0.45), (4130, 0.6, 0.35), (5940, 0.4, 0.25), (7310, 0.25, 0.18)])
    return y + bp(rng.standard_normal(n), 5000, 12000) * np.exp(-t / 0.01) * 0.3

def percussion():
    bus = np.zeros((N, 2))
    f0 = hz(m('D4'))
    beat = 60 / 78
    bols = ['dha', 'ge', 'na', 'tin', 'na', 'ke', 'dhi', 'na']    # keherwa
    t0 = float(W(12.4)); t_end = float(W(21.93)) - 1.03; k = 0
    while True:
        at = t0 + k * beat / 2
        if at > t_end: break
        b = bols[k % 8]
        g = 0.35 + 0.65 * (at - t0) / (t_end - t0)
        g *= 1.0 if k % 2 == 0 else 0.62
        if b in ('dha', 'na', 'dhi'): place(bus, stereo(dayan('na' if b != 'dhi' else 'tin', f0) * g, 0.18), at, False)
        if b in ('tin',): place(bus, stereo(dayan('tin', f0) * g * 0.8, 0.18), at, False)
        if b in ('dha', 'ge', 'dhi'): place(bus, stereo(bayan() * g * 0.9, -0.12), at, False)
        if b == 'ke': place(bus, stereo(lp(rng.standard_normal(int(0.08 * SR)), 900) * np.exp(-t_axis(int(0.08 * SR)) / 0.015) * g * 0.6, -0.12), at, False)
        if k % 8 in (0, 4): place(bus, stereo(manjira() * g * 0.35, -0.4), at, False)
        k += 1
    # tihai-like roll into the peak: ti-re-ki-ta ... dha (lands on 21.95)
    land = float(W(21.93)); roll_start = land - 0.98
    for i in range(8):
        g = 0.5 + 0.5 * i / 7
        place(bus, stereo(dayan('tin', f0 * (1 + 0.01 * (i % 2))) * g * 0.8, 0.18 - 0.05 * (i % 2)), roll_start + i * 0.115, False)
    place(bus, stereo((dayan('na', f0) + 1.3 * bayan()) * 1.1, 0.0), land, False)
    place(bus, stereo(manjira() * 0.5, -0.4), land, False)
    return bus / np.max(np.abs(bus))

# ---------------------------------------------------------------- strings (VSCO 2 CE samples)
VSCO = os.path.join(HERE, 'vsco', 'Strings')
_cache = {}
def measure_f0(x):
    s = x[int(0.6 * SR): int(0.6 * SR) + 16384]; s = s * np.hanning(len(s))
    S = np.abs(np.fft.rfft(s, 1 << 18)); fr = np.fft.rfftfreq(1 << 18, 1 / SR)
    h = S.copy()
    for k in (2, 3): h[: len(S) // k] *= S[::k][: len(S) // k]
    mk = (fr > 30) & (fr < 2200)
    return fr[mk][np.argmax(h[mk])]

def load_section(pattern_soft, pattern_loud):
    key = pattern_soft
    if key in _cache: return _cache[key]
    soft, loud = [], []
    for pat, lst in ((pattern_soft, soft), (pattern_loud, loud)):
        for f in sorted(glob.glob(os.path.join(VSCO, pat))):
            x, sr = sf.read(f, always_2d=True)
            if sr != SR: x = signal.resample_poly(x, SR, sr, axis=0)
            if x.shape[1] == 1: x = np.repeat(x, 2, 1)
            lst.append((12 * np.log2(measure_f0(x.mean(1)) / 440) + 69, x))
    _cache[key] = (soft, loud)
    return soft, loud

SECTIONS = {
    'vln': ('Violin Section/susVib/*_v1.wav', 'Violin Section/susVib/*_v2.wav', 0.25),
    'vla': ('Viola Section/susvib/*_v1_1.wav', 'Viola Section/susvib/*_v2_1.wav', -0.15),
    'vc':  ('Cello Section/susvib/*_v1_1.wav', 'Cello Section/susvib/*_v3_1.wav', -0.3),
    'cb':  ('Solo Contrabass/SusVib/*_v1_rr1.wav', 'Solo Contrabass/SusVib/*_v3_rr1.wav', 0.0),
}

def pick(bank, midi):
    p, x = min(bank, key=lambda b: abs(b[0] - midi))
    ratio = 2 ** ((midi - p) / 12)
    # resample by ratio (pitch shift by changing playback speed)
    idx = np.arange(0, len(x) - 2, ratio)
    i0 = idx.astype(int); fr = (idx - i0)[:, None]
    return x[i0] * (1 - fr) + x[i0 + 1] * fr

def string_note(sec, midi, start, dur, dyn, attack=0.6, release=1.4):
    """dyn: function of absolute time -> 0..1, crossfades soft and loud layers (real crescendo)."""
    soft, loud = load_section(*SECTIONS[sec][:2])
    a, b = pick(soft, midi), pick(loud, midi)
    total = dur + release
    n = int(total * SR); off = int(0.15 * SR)          # skip the bow-noise onset; we fade in instead
    a = a[off:off + n]; b = b[off:off + n]
    n = min(len(a), len(b)); a, b = a[:n], b[:n]
    tt = t_axis(n); ta = W_inv(start + tt)
    d = dyn(ta)[:, None]
    y = a * (1 - d) * 1.6 + b * d                      # soft layer is quieter in the source; level-match roughly
    env = np.minimum(1, tt / attack) ** 1.5
    env *= np.clip((dur + release - tt) / release, 0, 1) ** 1.3
    y *= env[:, None]
    pan = SECTIONS[sec][2]
    return y * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.41, start

def strings():
    bus = np.zeros((N, 2))
    # (start, end, {section: [notes]})
    chords = [
        (8.0, 11.7, {'vc': ['D3', 'A3'], 'vla': ['A3']}),                              # open fifth, pp
        (11.6, 15.3, {'vc': ['B2', 'F#3'], 'vla': ['D4'], 'cb': ['B2']}),            # Bm
        (15.2, 18.7, {'vc': ['G2', 'D3'], 'vla': ['B3', 'D4'], 'vln': ['G4'], 'cb': ['G2']}),      # G
        (18.6, 20.4, {'vc': ['A2', 'E3'], 'vla': ['A3', 'D4'], 'vln': ['E4', 'A4'], 'cb': ['A2']}),  # Asus4
        (20.3, 22.1, {'vc': ['A2', 'E3'], 'vla': ['A3', 'C#4'], 'vln': ['E4', 'A4', 'C#5'], 'cb': ['A2']}),  # A
        (21.95, 26.7, {'vc': ['D2', 'A2', 'F#3'], 'vla': ['A3', 'D4'], 'vln': ['F#4', 'A4', 'D5', 'F#5'], 'cb': ['D2']}),  # D - the peak
        (26.6, 29.1, {'vc': ['D2', 'G2', 'D3'], 'vla': ['B3', 'D4'], 'vln': ['G4', 'B4', 'D5'], 'cb': ['D2']}),  # G/D
        (29.0, 30.6, {'vc': ['D2', 'A2'], 'vla': ['F#3'], 'vln': ['A4', 'D5']}),       # D, resolve
    ]
    dyn = lambda tt: np.interp(tt, [8, 14, 18, 21.9, 23.5, 26.5, 29, 30], [0.0, 0.15, 0.45, 1.0, 0.85, 0.6, 0.25, 0.1])
    for s, e, voices in chords:
        att = 1.2 if s < 12 else 0.5
        if abs(s - 21.95) < 0.01: att = 0.25
        for sec, notes in voices.items():
            for nm in notes:
                s2, e2 = float(W(s)), float(W(e))
                y, at = string_note(sec, m(nm), s2, e2 - s2, dyn, attack=att)
                place(bus, y * (0.8 if sec == 'cb' else 1.0), at, False)
    level = smooth_env([(0, 0), (8, 0.0), (9.5, 0.45), (14, 0.6), (18, 0.8), (21.9, 1.0), (24, 0.95), (29, 0.8), (30, 0.6)])
    bus *= level[:, None]
    return bus / np.max(np.abs(bus))

# ---------------------------------------------------------------- shankh
def shankh(dur=1.4):
    n = int(dur * SR); t = t_axis(n)
    f = hz(m('D4')) * 0.5 * 2 ** (-0.6 * np.exp(-t / 0.25) / 12)    # D3-ish, bends up into pitch
    f *= 1 + 0.004 * lp(rng.standard_normal(n), 8) * 10
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.zeros(n)
    for k in range(1, 28):
        fk = f.mean() * k
        formant = np.exp(-((fk - 1300) / 700) ** 2) * 1.4 + np.exp(-((fk - 500) / 300) ** 2) * 0.8
        y += (k ** -1.1 + 0.15) * formant * np.sin(k * ph + 0.3 * k)
    rough = 1 + 0.12 * np.sin(2 * np.pi * 31 * t) * (t > 0.2)
    y = y * rough + bp(rng.standard_normal(n), 600, 3000) * 0.25
    env = smooth_env([(0, 0), (0.35, 0.7), (0.8, 1.0), (dur - 0.35, 0.6), (dur, 0)], n)
    return y * env

# ---------------------------------------------------------------- voices
def load_voice(path, polish=True):
    x, sr = sf.read(path)
    if x.ndim > 1: x = x.mean(1)
    x = signal.resample_poly(x, SR, sr)
    x = hp(x, 90)
    if polish:   # a touch of presence and warmth for the plain TTS voice
        x = x + 0.25 * bp(x, 2500, 5000) + 0.15 * bp(x, 150, 350)
    i = np.where(np.abs(x) > 0.02 * np.max(np.abs(x)))[0]
    x = x[i[0]: i[-1] + int(0.05 * SR)]
    # match loudness on the speech itself, not on peaks
    a = np.abs(x); active = a > 0.05 * a.max()
    return x / np.sqrt(np.mean(x[active] ** 2)) * 0.1

SITA = load_voice(os.path.join(HERE, 'tts', 'sita_aarohi.wav'), polish=False)
RAM = load_voice(os.path.join(HERE, 'tts', 'ram_natural.wav'))
RAM_AT = RAM_END - len(RAM) / SR
SITA_AT = RAM_AT - GAP - len(SITA) / SR
_W_NEW[:] = [0, SITA_AT, SITA_AT + len(SITA) / SR, RAM_AT, RAM_END, 30.0]

def voices():
    sita, ram, ram_at = SITA, RAM, RAM_AT
    bus = np.zeros((N, 2))
    place(bus, stereo(sita, -0.06), SITA_AT, False)
    place(bus, stereo(ram, 0.06), ram_at, False)
    dry = bus.copy()
    bus = reverb(bus, ROOM, 0.10) + reverb(bus, HALL, 0.0) * 0          # small natural space
    bus = bus * 0.9 + 0.1 * (reverb(dry, HALL, 1.0))
    return bus, ram_at, ram_at + len(ram) / SR

# ---------------------------------------------------------------- mix
def main():
    tan = tanpura(); ban = bansuri(); bel = bells(); fo = forest(); per = percussion(); stg = strings()
    vo, ram_at, ram_end = voices()
    sh = np.zeros((N, 2)); sh_at = ram_end - 0.65
    place(sh, stereo(shankh(DUR - sh_at + 0.2), 0.0), sh_at, False)
    print(f'Sita {SITA_AT:.2f}-{ram_at - GAP:.2f}s  Ram {ram_at:.2f}-{ram_end:.2f}s  shankh from {sh_at:.2f}s')

    music = (0.30 * lp(tan, 4500) + 0.55 * reverb(ban, HALL, 0.38) + 0.32 * reverb(bel, HALL, 0.45) + 0.20 * fo
             + 0.42 * reverb(per, ROOM, 0.22) + 0.62 * reverb(stg, HALL, 0.30))
    tail = 0.42 * reverb(bansuri(tail=True), HALL, 0.45) + 0.34 * reverb(sh, HALL, 0.5)

    arc = smooth_env([(0, 0.42), (7, 0.5), (12, 0.66), (17, 0.82), (21.9, 1.0), (30, 1.0)])   # the long build
    music *= arc[:, None]

    # sidechain duck: follow the dialogue envelope (fast attack, slower release)
    env = np.abs(vo).max(1)
    env = signal.sosfilt(signal.butter(1, 12, fs=SR, output='sos'), env)
    env = np.clip(env / (0.25 * env.max()), 0, 1)
    att, rel = np.exp(-1 / (0.03 * SR)), np.exp(-1 / (0.35 * SR))
    g = np.zeros(N); s = 0.0
    for i in range(N):
        e = env[i]; c = att if e > s else rel; s = c * s + (1 - c) * e; g[i] = s
    duck_db = -6.0 * g - 2.0 * smooth_env([(0, 0), (SITA_AT - 0.4, 0), (SITA_AT, 1), (ram_end, 1), (ram_end + 0.2, 0)], warp=False)
    music *= (10 ** (duck_db / 20))[:, None]
    music += tail * (10 ** (-11.0 * g / 20))[:, None]   # the ending ducks only lightly

    master_fade = smooth_env([(0, 0), (0.25, 1), (29.72, 1), (30.0, 0)], warp=False)
    music *= master_fade[:, None]

    def norm(x, peak_db): return x * (10 ** (peak_db / 20) / np.max(np.abs(x)))
    mix = music + vo * (np.max(np.abs(music)) / np.max(np.abs(vo))) * 1.15
    scale = 10 ** (-1.0 / 20) / np.max(np.abs(mix))
    mix *= scale
    os.makedirs(OUT, exist_ok=True)
    sf.write(os.path.join(OUT, 'ramayana_vanvas_30s_full_mix.wav'), mix, SR, subtype='PCM_24')
    sf.write(os.path.join(OUT, 'stem_music_ducked.wav'), music * scale, SR, subtype='PCM_24')
    sf.write(os.path.join(OUT, 'stem_dialogue.wav'), mix - music * scale, SR, subtype='PCM_24')
    print('written', len(mix) / SR, 's')

if __name__ == '__main__':
    main()
