"""여명기사 남자가 맞을 때의 목소리 후보 만들기 (B-095). 후보마다 한 사람의 실제 녹음(CC0)만 씁니다. 전자 합성음은 쓰지 않습니다.
사용: python3 tools/build_knightvoice.py 원본폴더 출력폴더   결과: 출력폴더/{f,g,h}/knight_m_{light1~4,heavy1~2}.wav
원본: adv/ = wolfwoot, RPG Male Adventurer (opengameart.org/content/voice-clip-pack-male-adventurer-rpg), yell/ = HaelDB (opengameart.org/content/male-gruntyelling-sounds)
f = wolfwoot 조금 낮게, g = 같은 사람을 더 낮고 굵게, h = HaelDB의 번호 없는 사람. 필요한 것: ffmpeg, numpy, scipy"""
import glob, os, subprocess, sys, wave
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import butter, sosfilt
SRC, OUT = [p.rstrip('/') + '/' for p in sys.argv[1:3]]
R = 44100
A = ['adv/hurt0', 'adv/attack1', 'adv/attack5', 'adv/attackbig3', 'adv/hurt5', 'adv/hurt1']
H = ['yell/yell3', 'yell/yell7', 'yell/yell13', 'yell/yell4', 'yell/yell6', 'yell/yell8']
SETS = {'f': (A, .93), 'g': (A, .84), 'h': (H, .82)}  # 한 후보 안에서는 여섯 소리를 똑같은 비율로 낮춰 한 사람으로 들리게 합니다
NAMES = ['light1', 'light2', 'light3', 'light4', 'heavy1', 'heavy2']
def rd(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', glob.glob(SRC + n + '.*')[0], '-af', 'pan=mono|c0=c0', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def loud(x, ms=50): w = int(ms * R / 1000); c = np.cumsum(np.r_[0, x ** 2]); return np.sqrt((c[w:] - c[:-w]).max() / w)
for s, (takes, rate) in SETS.items():
    os.makedirs(OUT + s, exist_ok=True)
    for name, n in zip(NAMES, takes):
        x = rd(n); x = map_coordinates(x, [np.arange(0, len(x) - 2, rate)], order=3); heavy = name[0] == 'h'
        e = np.sqrt(np.convolve(x ** 2, np.ones(441) / 441, 'same')); i = np.argmax(e > e.max() * .2); k = np.argmax(e > e.max() * .8)
        i = max(0, i - 200, k - int((.085 if heavy else .065) * R)); x = x[i:i + int((.4 if heavy else .24) * R)]  # 외침이 0.1초 안에 가장 커지도록
        x = sosfilt(butter(2, 90, 'high', fs=R, output='sos'), x); x = x + .35 * sosfilt(butter(1, [140, 420], 'band', fs=R, output='sos'), x) - .25 * sosfilt(butter(1, 5000, 'high', fs=R, output='sos'), x)  # 가슴 울림은 조금 더, 날카로운 끝은 조금 덜
        ph = lambda v: loud(sosfilt(butter(4, 500, 'high', fs=R, output='sos'), v))  # 폰 스피커가 내는 높이
        mid = sosfilt(butter(2, [600, 3000], 'band', fs=R, output='sos'), x)
        for _ in range(15):
            if ph(x) >= .55 * loud(x): break
            x = x + .1 * mid
        x[:260] *= np.linspace(0, 1, 260); f = min(int(.09 * R), len(x) // 2); x[-f:] *= np.linspace(1, 0, f) ** 1.5
        x *= (.25 if heavy else .21) / loud(x); b = abs(x) > .55; x[b] = np.sign(x[b]) * (.55 + .13 * np.tanh((abs(x[b]) - .55) / .13))
        with wave.open(f'{OUT}{s}/knight_m_{name}.wav', 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes((x * 32767).astype('<i2').tobytes())
