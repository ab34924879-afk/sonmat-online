"""소리 묶음 검사 (B-095). 사용: python3 tools/check_soundpack.py 묶음폴더 [세트글자]   (monster_attack, hero_hurt 폴더가 든 곳, 기본 세트 c)
요청 글의 이름·형식·길이·시작·크기를 재고, 어긋난 것을 표시합니다. 필요한 것: numpy, scipy"""
import os, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt
D, SET = sys.argv[1].rstrip('/') + '/', (sys.argv[2:] or ['c'])[0]
LEN = {'small': (.15, .25), 'human': (.2, .3), 'big': (.2, .35), 'giant': (.3, .45), 'beast': (.2, .35), 'bear': (.3, .45), 'boar': (.2, .3), 'lizard': (.2, .35), 'undead': (.25, .4),
       'bone': (.2, .3), 'stone': (.3, .45), 'metal': (.25, .4), 'insect': (.15, .25), 'slime': (.15, .3), 'spirit': (.3, .45), 'bow': (.15, .3), 'bolt': (.3, .45), 'fire': (.3, .45)}
HERO = [f'{c}_{g}' for c in ('knight', 'elf', 'mage') for g in 'mf']
want = {f'monster_attack/{k}_{SET}{i}.wav': r for k, r in LEN.items() for i in (1, 2, 3)}
want |= {f'hero_hurt/{h}_{k}{i}.wav': r for h in HERO for k, n, r in (('light', 4, (.12, .25)), ('heavy', 2, (.25, .4))) for i in range(1, n + 1)}
have = {f'{d}/{f}' for d in ('monster_attack', 'hero_hurt') if os.path.isdir(D + d) for f in os.listdir(D + d) if f.endswith('.wav')}
print('누락', sorted(set(want) - have) or '없음', '/ 이름이 다른 파일', sorted(have - set(want)) or '없음')
db = lambda v: 20 * np.log10(v + 1e-9)
def loud(x, w): c = np.cumsum(np.r_[0, x ** 2]); return db(np.sqrt(max(0, (c[w:] - c[:-w]).max()) / w))
print('파일 | 길이 | 빈 시간ms | 들리기 시작ms | 최대 순간ms | 피크dB | 크기dB | 폰 크기dB | 500Hz 위% | 7k 위% | 중심Hz')
for f in sorted(have & set(want)):
    h = wave.open(D + f); R = h.getframerate(); fmt = (R, h.getnchannels(), h.getsampwidth()); x = np.frombuffer(h.readframes(-1), '<i2').reshape(-1, fmt[1]).mean(1) / 32768
    w = int(.05 * R); y = sosfilt(butter(4, 500, 'high', fs=R, output='sos'), x); n = len(x) / R; S = abs(np.fft.rfft(x)) ** 2; q = np.fft.rfftfreq(len(x), 1 / R)
    e = np.sqrt(np.convolve(y ** 2, np.ones(220) / 220, 'same')); on = np.argmax(abs(x) > .003) / R * 1e3; hear = np.argmax(e > e.max() * .4) / R * 1e3; pk = e.argmax() / R * 1e3
    bad = [t for c, t in ((fmt != (44100, 1, 2), '형식'), (not want[f][0] - .005 <= n <= want[f][1] + .005, '길이'), (on > 10, '빈 시간'), (pk > 100, '늦은 최대'), (db(abs(x).max()) > -3, '피크')) if c]
    print(f"{f[:-4].split('/')[1]:16s} {n:.2f} {on:4.0f} {hear:4.0f} {pk:4.0f} {db(abs(x).max()):6.1f} {loud(x, w):6.1f} {loud(y, w):6.1f} {S[q > 500].sum() / S.sum() * 100:4.0f} {S[q > 7000].sum() / S.sum() * 100:4.0f} {(S * q).sum() / S.sum():6.0f} {' '.join(bad)}")
