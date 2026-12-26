"""Check the three spirit hits against the mix recipe from commit 554062a.
Fit one gain per recording since the reference loudness has changed.
Read only. Requires ffmpeg, numpy and scipy.
"""
import subprocess, wave, os
import numpy as np
from scipy.signal import butter, sosfilt
SR = 32000
A = os.path.join(os.path.dirname(__file__), '..', 'audio')
def load(p, rate=1.0):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(A, p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    return x / np.abs(x).max()
def put(o, x, t, g):
    a = int(t * SR); n = min(len(x), len(o) - a); o[a:a + n] += x[:n] * g
from scipy.optimize import minimize_scalar
for i in (1, 2, 3):
    raw = np.zeros(int(.7 * SR))
    put(raw, load(f'wep/back_b{i}.wav', .8), 0, .9)
    put(raw, load(f'wep/miss_a{i}.wav', .72), .01, .8)
    put(raw, load(f'mob/spirit_c{i}.wav', .85), .03, .7)
    low = sosfilt(butter(4, 180, 'low', fs=SR, output='sos'), load('mob/stone_%s.wav' % ['d2', 'c1', 'd3'][i - 1], .8))
    # 맞는 순간이 처음에 오도록 가장 큰 곳 직전부터 쓴다
    e = np.convolve(np.abs(raw), np.ones(160) / 160, 'same'); s = max(0, int(np.argmax(e > .55 * e.max())) - 60); raw = raw[s:] / np.abs(raw).max()
    e = np.abs(low); a = max(0, int(np.argmax(e > .5 * e.max())) - 40); put(raw, low[a:] / e.max(), 0, 1.1)
    t = np.arange(len(raw)) / SR; raw = raw * np.minimum(1, t / .002) * np.exp(-t / .16) * np.minimum(1, (t[-1] - t) / .05)
    g = 10 ** (-1.9 / 20)
    with wave.open(os.path.join(A, 'sfx', f'hit_spirit{i}.wav')) as w:
        assert w.getframerate()==SR and w.getnchannels()==1 and w.getsampwidth()==2
        target=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)
    def mix(v):
        return np.tanh(raw*v/g)*g*32767
    gain=minimize_scalar(lambda v:np.mean((mix(v)-target)**2),bounds=(0,5),method='bounded',options={'xatol':1e-13}).x
    error=np.max(np.abs(np.trunc(mix(gain))-target))
    print(i,'gain',gain,'maximum PCM error',error)
    if error>3:
        raise ValueError('Mix mismatch')
