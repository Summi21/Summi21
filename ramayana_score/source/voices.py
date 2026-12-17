"""Render the two Hindi lines with Piper voices, fixing बढ़कर to /bəɽʰkəɾ/ and tightening long pauses."""
import warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from piper.voice import PiperVoice
from piper.config import SynthesisConfig

def render(model, text, out, ls, fix=None):
    v = PiperVoice.load(model)
    ph = v.phonemize(text)[0]
    s = ''.join(ph)
    if fix:
        assert fix[0] in s, (fix[0], s)
        s = s.replace(*fix)
    ids = v.phonemes_to_ids(list(s))
    a = v.phoneme_ids_to_audio(ids, SynthesisConfig(length_scale=ls, noise_scale=0.55, noise_w_scale=0.5))
    sr = v.config.sample_rate
    a = np.asarray(a, dtype=np.float64).ravel()
    a = squeeze_pauses(a, sr, 0.17)
    a /= np.max(np.abs(a))
    sf.write(out, a, sr, subtype='FLOAT')
    i = np.where(np.abs(a) > 0.02)[0]
    print(out, s, 'speech %.2f s' % ((i[-1] - i[0]) / sr))

def squeeze_pauses(a, sr, keep):
    """Shorten silent gaps inside the line to at most `keep` seconds (crossfaded)."""
    hop = int(0.01 * sr)
    rms = np.sqrt(np.convolve(a ** 2, np.ones(hop * 2) / (hop * 2), 'same'))[::hop]
    quiet = rms < 0.012 * rms.max()
    voiced = np.where(~quiet)[0]
    a = a[max(0, voiced[0] * hop - hop * 3): voiced[-1] * hop + hop * 8]
    rms = rms[max(0, voiced[0] - 3): voiced[-1] + 8]; quiet = rms < 0.012 * rms.max()
    out, pos, k, n = [], 0, 0, len(quiet)
    while k < n:
        if quiet[k]:
            j = k
            while j < n and quiet[j]: j += 1
            if j < n and k > 0 and (j - k) * hop > keep * sr:
                cut0 = k * hop + int(keep * sr / 2); cut1 = j * hop - int(keep * sr / 2)
                out.append(a[pos:cut0]); pos = cut1
            k = j
        else:
            k += 1
    out.append(a[pos:])
    f = int(0.01 * sr); res = out[0]
    for seg in out[1:]:
        r = np.linspace(1, 0, f)
        res = np.concatenate([res[:-f], res[-f:] * r + seg[:f] * (1 - r), seg[f:]])
    return res

S = "प्रभु, आपके साथ यह वनवास भी मेरे लिए अयोध्या के सुखों से बढ़कर है।"
R = "सीते, जहाँ तुम हो, वहीं मेरा संसार है।"
render('vits-piper-hi_IN-priyamvada-medium/hi_IN-priyamvada-medium.onnx', S, 'sita_final.wav', 0.86, ('bˈʌr.həkˌəɾ', 'bˈʌɽʰkəɾ'))
render('vits-piper-hi_IN-pratham-medium/hi_IN-pratham-medium.onnx', R, 'ram_final.wav', 0.92)
