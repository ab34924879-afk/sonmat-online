"""늑대가 맞을 때 "깨갱" 소리 후보 만들기 (B-095). CC0 실제 개 녹음만 자르고 빠르기를 바꿉니다. 전자 합성음은 쓰지 않습니다.
사용: python3 tools/build_wolfcry.py 개녹음폴더 출력폴더   결과: wolf_{a,b,c}{1~3}.wav
원본: 9 dog sounds (dog.7z) https://opengameart.org/content/dog-sounds
a = 짧은 깨갱 한 번, b = 깨, 갱 두 마디, c = 거칠게 짖다 끝이 꺾이는 깨갱. 필요한 것: ffmpeg, numpy, scipy"""
import os, subprocess, sys, wave
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import butter, sosfilt
SRC, OUT = [p.rstrip('/') + '/' for p in sys.argv[1:3]]
R = 44100; _c = {}
def rd(n):
    if n not in _c: _c[n] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC + n + '.wav', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
    return _c[n]
def loud(x, ms=30): w = int(ms * R / 1000); c = np.cumsum(np.r_[0, x ** 2]); return np.sqrt((c[w:] - c[:-w]).max() / w)
ph = lambda x: sosfilt(butter(4, 500, 'high', fs=R, output='sos'), x)  # 폰 스피커가 내는 높이
def cut(n, t0, d, r0, r1, g=1, hp=350, att=.006, rel=.6):
    """t0초부터 d초 길이의 소리. 빠르기를 r0에서 r1로 바꿔 끝이 내려가게 합니다"""
    N = int(d * R); pos = t0 * R + np.cumsum(np.linspace(r0, r1, N)); x = map_coordinates(rd(n), [pos], order=3)
    x = sosfilt(butter(2, [hp, 7500], 'band', fs=R, output='sos'), x); a, f = int(att * R), int(d * rel * R)
    x[:a] *= np.linspace(0, 1, a); x[-f:] *= np.linspace(1, 0, f) ** 1.3; return x / loud(ph(x)) * g
A, B, D = 'Sad Dog', 'Dog 1', 'Dog Bark 3'
S = {'a1': [(0, A, .90, .24, 1.3, .95)], 'a2': [(0, A, 3.19, .2, 1.12, .78)], 'a3': [(0, A, 1.77, .23, 1.7, 1.05)],
     'b1': [(0, A, 3.20, .075, 1.0, 1.15), (.095, A, .91, .24, 1.2, .85)], 'b2': [(0, A, .73, .07, 1.5, 1.7), (.09, A, 3.20, .22, 1.05, .7)], 'b3': [(0, A, .905, .07, 1.1, 1.15), (.092, A, 1.77, .23, 1.55, .95)],
     'c1': [(0, B, 1.44, .15, 1.15, 1.2), (.1, A, .93, .2, 1.1, .8, .6)], 'c2': [(0, B, 6.41, .13, 1.35, 1.3), (.085, A, 3.2, .2, .95, .65, .55)], 'c3': [(0, D, .04, .15, 1.0, 1.1), (.1, A, 1.78, .21, 1.4, .9, .6)]}
os.makedirs(OUT, exist_ok=True)
for k, L in S.items():
    d = np.zeros(int((max(t + l[2] for t, *l in L) + .01) * R))
    for t, *l in L:
        x = cut(*l); o = int(t * R); d[o:o + len(x)] += x
    d *= .2 / loud(ph(d)); m = abs(d).max(); d *= min(1, .7 / m)
    with wave.open(f'{OUT}wolf_{k}.wav', 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes((d * 32767).astype('<i2').tobytes())
