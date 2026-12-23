"""캐릭터가 맞을 때 내는 목소리 초안 만들기 (B-095). 실제 사람 목소리를 녹음한 CC0 원본만 자르고 크기를 맞춥니다.
사용: python3 tools/build_herovoice.py OGA폴더 출력폴더   (OGA폴더/v 아래에 받은 원본을 풀어 둠, 출처는 공용 폴더의 SOURCES.txt)
이름: {knight,elf,mage}_{m,f}_{light1~4,heavy1~2}.wav. 필요한 것: ffmpeg, numpy, scipy"""
import glob, os, subprocess, sys, wave
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import butter, sosfilt
OG, OUT = [p.rstrip('/') + '/' for p in sys.argv[1:3]]
R = 44100
RP = 'v/RPG_Voice_Starter_Pack/*/Type %d/%s.wav'; YL = 'v/yelling_sounds/*/%s.wav'; SS = 'v/slightscreams/slightscream-%02d.flac'; HT = 'v/hurt_0%s.mp3'
def fem(t, light, heavy): return [RP % (t, n) for n in light], [RP % (t, n) for n in heavy]
VOICES = {  # 이름: (약하게 맞을 때 네 개, 세게 맞을 때 두 개, 재생 속도)
 'knight_f': (*fem(3, ['damaged1', 'jump1', 'jump2', 'attack1'], ['damaged2', 'damaged3']), .97),
 'elf_f': (*fem(2, ['damaged1', 'jump1', 'jump2', 'jump3'], ['damaged2', 'damaged3']), 1),
 'mage_f': (*fem(1, ['damaged1', 'jump1', 'jump3', 'attack1'], ['damaged2', 'damaged3']), .92),
 'knight_m': ([YL % n for n in ('yell8', 'yell7', 'yell13', 'yell12')], [YL % n for n in ('yell6', 'yell3')], .88),
 'elf_m': ([SS % n for n in (1, 3, 8, 14)], [SS % n for n in (6, 9)], .95),
 'mage_m': ([HT % n for n in ('1_0', '2', '3', '4')], [HT % n for n in ('5', '6')], .9)}
def rd(pat):
    f = sorted(glob.glob(OG + pat)); assert f, pat
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f[0], '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, '<f4').astype(float)
def make(name, pat, rate, cut, loud):
    x = rd(pat); e = np.sqrt(np.convolve(x ** 2, np.ones(441) / 441, 'same')); i = max(0, np.argmax(e > e.max() * .2) - 300)
    x = map_coordinates(x[i:], [np.arange(0, len(x) - i - 2, rate)], order=3)[:int(cut * R)]
    x = sosfilt(butter(2, 110, 'high', fs=R, output='sos'), x); x[:130] *= np.linspace(0, 1, 130); f = min(int(.09 * R), len(x) // 2); x[-f:] *= np.linspace(1, 0, f) ** 1.5
    w = int(.05 * R); c = np.cumsum(np.r_[0, x ** 2]); x *= loud / np.sqrt((c[w:] - c[:-w]).max() / w)
    k = .6; b = abs(x) > k; x[b] = np.sign(x[b]) * (k + .1 * np.tanh((abs(x[b]) - k) / .1))
    n = len(x) - np.argmax(abs(x[::-1]) > .002); x = x[:n]; os.makedirs(OUT, exist_ok=True)
    with wave.open(OUT + name + '.wav', 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes((x * 32767).astype('<i2').tobytes())
for v, (light, heavy, rate) in VOICES.items():
    for i, p in enumerate(light): make(f'{v}_light{i + 1}', p, rate, .26, .2)
    for i, p in enumerate(heavy): make(f'{v}_heavy{i + 1}', p, rate, .42, .24)
print(len(glob.glob(OUT + '*.wav')), '개')
