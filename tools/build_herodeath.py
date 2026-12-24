"""캐릭터가 쓰러질 때의 목소리 후보 만들기 (B-095). 게임의 피격 목소리(fieldfx/mobatk.js 묶음 h)와 같은 사람의 CC0 녹음만 씁니다. 전자 합성음은 쓰지 않습니다.
사용: python3 tools/build_herodeath.py 원본폴더 출력폴더   결과: 출력폴더/{knight,elf,mage}_{m,f}_dead_{a,b}.wav
원본: yell/ = HaelDB (opengameart.org/content/male-gruntyelling-sounds, 이름 앞 숫자가 같은 것이 한 사람), t1~t3/ = cicifyre (opengameart.org/content/female-rpg-voice-starter-pack)
a = 짧게 "읔" 하고 끝남, b = "읔" 뒤에 숨이 빠지며 쓰러짐. 필요한 것: ffmpeg, numpy, scipy"""
import os, subprocess, sys, wave
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import butter, sosfilt
SRC, OUT = [p.rstrip('/') + '/' for p in sys.argv[1:3]]
R = 44100
def rd(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC + n + '.wav', '-af', 'pan=mono|c0=c0', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def loud(x, ms=50): w = int(ms * R / 1000); c = np.cumsum(np.r_[0, x ** 2]); return np.sqrt((c[w:] - c[:-w]).max() / w)
ph = lambda v: loud(sosfilt(butter(4, 500, 'high', fs=R, output='sos'), v))  # 폰 스피커가 내는 높이
def part(n, t0, d, r0, r1, g, fade):
    """t0초부터 d초 길이. 빠르기를 r0에서 r1로 천천히 낮춰 힘이 빠지게 합니다"""
    x = map_coordinates(rd(n), [t0 * R + np.cumsum(np.linspace(r0, r1, int(d * R)))], order=3)
    x = sosfilt(butter(2, 90, 'high', fs=R, output='sos'), x); x[:260] *= np.linspace(0, 1, 260); f = int(fade * R); x[-f:] *= np.linspace(1, 0, f) ** 1.4; return x / loud(x) * g
# (시작, 원본, 원본 안의 시작, 길이, 처음 빠르기, 끝 빠르기, 크기, 줄어드는 시간)
S = {
 'knight_m': ([(0, 'yell/yell8', .40, .46, .82, .7, 1, .3)], [(0, 'yell/yell4', .52, 1.05, .82, .76, 1, .5)]),
 'elf_m': ([(0, 'yell/3yell5', .57, .42, 1, .88, 1, .28)], [(0, 'yell/3yell2', .29, 1.0, 1, .9, 1, .5)]),
 'mage_m': ([(0, 'yell/2yell2', .39, .44, 1, .86, 1, .3)], [(0, 'yell/2yell8', .2, 1.0, 1, .92, 1, .5)]),
 'knight_f': ([(0, 't3/damaged1', .02, .34, 1, .8, 1, .22)], [(0, 't3/damaged2', .03, .24, 1, .92, 1, .1), (.27, 't3/healed1', .05, .5, .95, .8, .55, .3)]),
 'elf_f': ([(0, 't2/damaged3', .03, .34, 1, .8, 1, .22)], [(0, 't2/damaged2', .03, .24, 1, .92, 1, .1), (.27, 't2/healed1', .04, .48, .95, .8, .55, .3)]),
 'mage_f': ([(0, 't1/attack3', .06, .3, .96, .78, 1, .2)], [(0, 't1/attack1', .04, .22, 1, .88, 1, .1), (.25, 't1/healed1', .06, .52, .98, .82, .55, .32)])}
os.makedirs(OUT, exist_ok=True)
for who, ab in S.items():
    for s, P in zip('ab', ab):
        d = np.zeros(int(max(p[0] + p[3] for p in P) * R) + 100)
        for t, *a in P: x = part(*a); o = int(t * R); d[o:o + len(x)] += x
        if who == 'knight_m': d = d + .35 * sosfilt(butter(1, [140, 420], 'band', fs=R, output='sos'), d) - .25 * sosfilt(butter(1, 5000, 'high', fs=R, output='sos'), d)  # 고른 피격 목소리와 같은 음색 손질
        mid = sosfilt(butter(2, [600, 3000], 'band', fs=R, output='sos'), d)
        for _ in range(15):
            if ph(d) >= .55 * loud(d): break
            d = d + .1 * mid
        d *= .25 / loud(d); b = abs(d) > .55; d[b] = np.sign(d[b]) * (.55 + .13 * np.tanh((abs(d[b]) - .55) / .13))
        with wave.open(f'{OUT}{who}_dead_{s}.wav', 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes((d * 32767).astype('<i2').tobytes())
