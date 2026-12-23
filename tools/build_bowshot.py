"""활 공격음 3개 만들기 (B-095, 시험용). 시위를 놓는 소리가 먼저, 바로 이어서 화살이 날아가는 소리. CC0 실제 녹음만 자르고 겹칩니다.
사용: python3 tools/build_bowshot.py 원본폴더 출력폴더   (원본: Bow.wav = Battle Sound Effects, swosh-02·04·06.flac = Swish bamboo stick, 주소는 audio/CREDITS.md)
필요한 것: ffmpeg, numpy, scipy"""
import os, subprocess, sys, wave
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import butter, sosfilt
SRC, OUT = [p.rstrip('/') + '/' for p in sys.argv[1:3]]
R = 44100
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC + f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def loud(x, ms=30): w = int(ms * R / 1000); c = np.cumsum(np.r_[0, x ** 2]); return np.sqrt((c[w:] - c[:-w]).max() / w)
phone = lambda x: sosfilt(butter(4, 500, 'high', fs=R, output='sos'), x)
def cut(x, start, sec, rate, fin, fout):
    x = map_coordinates(x[int(start * R):], [np.arange(0, min(sec * R * rate, len(x) - start * R - 2), rate)], order=3)
    a, b = int(fin * R), int(fout * R); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 1.5; return x
bow = rd('Bow.wav'); e = np.sqrt(np.convolve(bow ** 2, np.ones(88) / 88, 'same')); rel = np.argmax(e > e.max() * .25) / R - .003  # 시위가 풀리는 순간
for i, (f, rate, br) in enumerate((('swosh-04.flac', .8, 1.0), ('swosh-02.flac', .68, 1.07), ('swosh-06.flac', .92, .94)), 1):
    s = sosfilt(butter(2, 260, 'high', fs=R, output='sos'), cut(bow, rel, .16, br, .002, .1)); a = sosfilt(butter(3, 900, 'high', fs=R, output='sos'), cut(rd(f), 0, .3, rate, .03, .16))  # 휘두르는 낮은 바람은 빼고 화살다운 가는 바람만
    d = np.zeros(int(.35 * R)); d[:len(s)] += s / loud(phone(s)); t = int(.045 * R); a = a[:len(d) - t]; d[t:t + len(a)] += a / loud(phone(a)) * .5
    d = sosfilt(butter(2, 90, 'high', fs=R, output='sos'), d); d *= .16 / loud(phone(d), 50); k = .35; b = abs(d) > k; d[b] = np.sign(d[b]) * (k + .2 * np.tanh((abs(d[b]) - k) / .2)); n = len(d) - np.argmax(abs(d[::-1]) > .0012); d = d[:n]; d[-300:] *= np.linspace(1, 0, 300)
    os.makedirs(OUT, exist_ok=True)
    with wave.open(f'{OUT}bow_e{i}.wav', 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes((d * 32767).astype('<i2').tobytes())
