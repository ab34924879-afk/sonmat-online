#!/usr/bin/env python3
"""망령, 정령 타격음 후보 3개 (audio/sonmat_new/monsters/spirit_hit1~3.wav). hit_spirit1~3의 원본(Organic Wooshes) 이용 조건을 확인하지 못해 준비한 것.
재료는 모두 저장소에 있고 파일마다 원본이 확인된 CC0 녹음이다(audio/SOURCES-FILES.csv): 바람을 가르는 소리 miss_a, 숨소리와 신음 spirit_c, 부드러운 휘두름 back_b, 바위가 떨어지는 녹음 stone_d의 낮은 울림(180Hz 아래).
기존 파일은 읽기만 한다. 크기는 기존 hit_spirit의 최대 400ms 음량에 맞추고 피크는 -1.9dB를 넘지 않는다. 사용: python3 tools/build_spirithit.py"""
import subprocess, wave, os
import numpy as np
from scipy.signal import butter, sosfilt
SR = 32000
A = os.path.join(os.path.dirname(__file__), '..', 'audio')
def load(p, rate=1.0):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(A, p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    return x / np.abs(x).max()
def rms(x):
    n = int(.4 * SR); x = np.pad(x, (0, max(0, n - len(x)))); c = np.cumsum(np.pad(x * x, (1, 0)))
    return ((c[n:] - c[:-n]).max() / n) ** .5
def put(o, x, t, g):
    a = int(t * SR); n = min(len(x), len(o) - a); o[a:a + n] += x[:n] * g
os.makedirs(os.path.join(A, 'sonmat_new', 'monsters'), exist_ok=True)
for i in (1, 2, 3):
    ref = load(f'sfx/hit_spirit{i}.wav'); raw = np.zeros(int(.7 * SR))
    put(raw, load(f'wep/back_b{i}.wav', .8), 0, .9)
    put(raw, load(f'wep/miss_a{i}.wav', .72), .01, .8)
    put(raw, load(f'mob/spirit_c{i}.wav', .85), .03, .7)
    low = sosfilt(butter(4, 180, 'low', fs=SR, output='sos'), load('mob/stone_%s.wav' % ['d2', 'c1', 'd3'][i - 1], .8))
    # 맞는 순간이 처음에 오도록 가장 큰 곳 직전부터 쓴다
    e = np.convolve(np.abs(raw), np.ones(160) / 160, 'same'); s = max(0, int(np.argmax(e > .55 * e.max())) - 60); raw = raw[s:] / np.abs(raw).max()
    e = np.abs(low); a = max(0, int(np.argmax(e > .5 * e.max())) - 40); put(raw, low[a:] / e.max(), 0, 1.1)
    t = np.arange(len(raw)) / SR; raw = raw * np.minimum(1, t / .002) * np.exp(-t / .16) * np.minimum(1, (t[-1] - t) / .05)
    g = 10 ** (-1.9 / 20); want = rms(ref * g); y = raw * want / rms(raw)
    y = np.tanh(y / g) * g if np.abs(y).max() > g else y
    with wave.open(os.path.join(A, 'sonmat_new', 'monsters', f'spirit_hit{i}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
