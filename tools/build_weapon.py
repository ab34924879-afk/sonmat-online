"""무기 휘두르는 소리 후보 만들기 (B-095). CC0 실제 녹음만 자르고 겹칩니다. 전자 합성음은 쓰지 않습니다.
사용: python3 tools/build_weapon.py OGA폴더 출력폴더   결과: 출력폴더/{모양}_{a,b}{1~3}.wav   (원본 주소는 audio/CREDITS.md의 후보 항목)
a = 바람을 가르는 소리만, b = 바람에 칼날 울림이나 나무 손잡이 소리를 아주 작게 더한 것. 필요한 것: ffmpeg, numpy, scipy"""
import os, subprocess, sys, wave
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import butter, sosfilt
OG, OUT = [p.rstrip('/') + '/' for p in sys.argv[1:3]]
R = 44100
DIR = {'o': ('m/swoshes/swosh-', '.flac'), 'i': ('m/swishes/swish-', '.wav'), 'b': ('m/bat/swish_', '.wav'), 'r': ('80-CC0-RPG-SFX_0/', '.ogg'), 'w': ('m/weapons-apparel/', '.wav')}
_c = {}
def rd(key):
    if key not in _c:
        k, n = key.split(':'); f = OG + DIR[k][0] + n + DIR[k][1]; assert os.path.exists(f), f
        _c[key] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
    return _c[key]
def loud(x, ms=30): w = int(ms * R / 1000); c = np.cumsum(np.r_[0, x ** 2]); return np.sqrt((c[w:] - c[:-w]).max() / w)
ph = lambda x: sosfilt(butter(4, 500, 'high', fs=R, output='sos'), x)  # 폰 스피커가 내는 높이
def lay(key, rate, at, g=1, hp=600, lp=8500):
    """원본 한 겹. 가장 큰 순간이 at초에 오도록 놓습니다. hp로 낮은 웅웅거림을, lp로 날카로운 끝을 덜어 냅니다"""
    x = rd(key); x = map_coordinates(x, [np.arange(0, len(x) - 2, rate)], order=3)
    x = sosfilt(butter(3, [hp, lp], 'band', fs=R, output='sos'), np.r_[x, np.zeros(600)]); e = np.sqrt(np.convolve(ph(x) ** 2, np.ones(660) / 660, 'same')); return x / loud(ph(x)) * g, at - e.argmax() / R
# 모양: (가장 큰 순간, 전체 길이, 바람 세 가지 (원본, 속도), b에 더하는 재료 (원본들, 속도, 크기, 늦춤))
BL = ['r:blade_01', 'r:blade_02', 'r:blade_03']
S = {
 'side': (.085, .24, [[('o:04', 1.0), ('i:1', .75)], [('o:02', .95), ('i:5', .75)], [('o:09', 1.05), ('i:8', .8)]], (BL, .95, .2, .03)),
 'back': (.08, .22, [[('o:02', 1.15), ('i:5', .9)], [('o:04', 1.18), ('i:1', .9)], [('o:21', 1.3), ('i:6', .9)]], (BL, 1.02, .18, .03)),
 'over': (.12, .28, [[('o:06', .95), ('i:3', .62)], [('o:09', .8), ('i:7', .62)], [('o:13', .95), ('i:9', .65)]], (BL, .86, .2, .02)),
 'thrust': (.07, .16, [[('b:4', 1.5), ('o:04', 1.5)], [('o:02', 1.6), ('b:4', 1.35)], [('o:27', 1.4), ('o:04', 1.6)]], (BL, 1.1, .2, .02)),
 'dagger': (.045, .13, [[('o:04', 1.75)], [('o:02', 1.8)], [('b:4', 1.7)]], (['w:knife-unsheathe-01', 'w:knife-unsheathe-02', 'w:knife-unsheathe-03'], 1.2, .22, .01)),
 'two': (.165, .46, [[('o:06', .62), ('o:24', .95)], [('o:13', .6), ('o:33', 1.0)], [('o:09', .55), ('o:30', 1.0)]], (BL, .7, .22, .03)),
 'staff': (.12, .3, [[('o:39', .9), ('i:9', .6)], [('o:21', .8), ('i:4', .6)], [('o:13', .85), ('i:3', .58)]], (['r:wood_01', 'r:wood_02', 'r:wood_03'], .9, .16, -.05)),
 'spin': (.2, .5, [[('o:24', 1.1), ('o:06', .75)], [('o:33', 1.05), ('o:13', .7)], [('o:30', 1.05), ('o:09', .62)]], (BL, .82, .22, .02)),
 'miss': (.07, .2, [[('o:27', 1.1)], [('o:21', 1.2)], [('o:39', 1.3)]], (['w:boots-leather-jump-01', 'w:boots-leather-jump-02', 'w:boots-leather-jump-03'], 1.1, .2, .04))}
HP = {'side': 750, 'back': 900, 'over': 600, 'thrust': 1100, 'dagger': 1300, 'two': 480, 'staff': 520, 'spin': 560, 'miss': 800}  # 가벼운 무기일수록 높은 바람만 남깁니다
os.makedirs(OUT, exist_ok=True)
for name, (at, n, airs, (mat, mr, mg, late)) in S.items():
    for s in 'ab':
        for i in range(3):
            L = [lay(k, r, at, 1 if j == 0 else .6, HP[name]) for j, (k, r) in enumerate(airs[i])]
            if s == 'b': L.append(lay(mat[i], mr, at + late, mg * 2.6, 700, 7000))
            d = np.zeros(int(n * R))
            for x, t in L:
                o = int(t * R); x = x[max(0, -o):]; o = max(0, o); x = x[:len(d) - o]; d[o:o + len(x)] += x
            a, f = int(min(.02, at * .4) * R), int((n - at) * .7 * R); d[:a] *= np.linspace(0, 1, a) ** 1.5; d[-f:] *= np.linspace(1, 0, f) ** 1.6
            e = np.sqrt(np.convolve(d ** 2, np.ones(660) / 660, 'same')); m = int(at * R) - e.argmax(); d = np.r_[np.zeros(m), d][:len(d)] if m > 0 else np.r_[d[-m:], np.zeros(-m)]  # 겹친 뒤의 가장 큰 순간을 다시 맞춤
            d *= .16 / loud(ph(d), 30); k = .5; b = abs(d) > k; d[b] = np.sign(d[b]) * (k + .15 * np.tanh((abs(d[b]) - k) / .15))
            with wave.open(f'{OUT}{name}_{s}{i + 1}.wav', 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes((d * 32767).astype('<i2').tobytes())
