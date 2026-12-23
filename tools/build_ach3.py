"""성취음 3차 후보 만들기 (B-095). 실제 연주와 실제 타격을 녹음한 CC0 원본만 겹치고 자릅니다. 전자 합성음은 쓰지 않습니다.
사용: python3 tools/build_ach3.py VCSL폴더 VSCO2CE폴더 OGA폴더 출력폴더   (원본 주소는 audio/CREDITS.md)
울림은 짧은 잔향을 계산해 더합니다. 필요한 것: ffmpeg, numpy, scipy"""
import glob, os, re, subprocess, sys, wave
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import fftconvolve, butter, sosfilt
VC, VO, OG, OUT = [p.rstrip('/') + '/' for p in sys.argv[1:5]]
R = 44100; ID = VC + 'Idiophones/Struck Idiophones/'; BD = VC + 'Membranophones/Struck Membranophones/'
INST = {  # 악기마다 음 높이별 녹음 파일
 'harp': VC + 'Chordophones/Composite Chordophones/Concert Harp/*_mf[13].wav', 'glock': ID + 'Glockenspiel/glock_medium*.wav',
 'tub': ID + 'Tubular Bells 1/*_ff_*.wav', 'organ': VC + 'Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/*.wav',
 'horn': VO + 'Brass/F Horn/sus/*_v3_*.wav', 'tpt': VO + 'Brass/Trumpet/sus/*_v3_*.wav', 'tbn': VO + 'Brass/Tenor Trombone/sus/*_v3_*.wav',
 'tuba': VO + 'Brass/Tuba/sus/*_v3_*.wav', 'vln': VO + 'Strings/Violin Section/susVib/*_v2.wav', 'vla': VO + 'Strings/Viola Section/susvib/*_v2_1.wav',
 'vc': VO + 'Strings/Cello Section/susvib/*_v3_1.wav'}
PLUCK = {'harp', 'glock', 'tub'}

def rd(f):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, '<f4').astype(float); i = np.argmax(abs(x) > abs(x).max() * .006)
    return x[max(0, i - 40):]
def tune(x, f):  # 원본 음이 살짝 어긋난 만큼(센트)을 찾습니다
    a = x[int(.15 * R):int(.15 * R) + 32768]; S = abs(np.fft.rfft(a * np.hanning(len(a)), 131072)); q = np.fft.rfftfreq(131072, 1 / R)
    c = np.linspace(-45, 45, 91); v = [sum(np.interp(f * 2 ** (k / 1200) * h, q, S) / h ** .5 for h in (1, 2, 3, 4)) for k in c]
    return c[int(np.argmax(v))]
_bank = {}
def bank(k):
    if k not in _bank:
        _bank[k] = {}
        for f in sorted(glob.glob(INST[k])):
            n, o = re.findall(r'_([A-G]#?)(\d)_', os.path.basename(f))[0]
            m = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[n[0]] + ('#' in n) + 12 * (int(o) + (1 if k == 'harp' else 2))
            _bank[k].setdefault(m, f)
        assert _bank[k], k
    return _bank[k]
_smp = {}
def shift(x, r): return x if abs(r - 1) < 1e-4 else map_coordinates(x, [np.arange(0, len(x) - 2, r)], order=3)
class Mix:
    def __init__(s, sec): s.d = np.zeros(int(sec * R) + R); s.n = int(sec * R)
    def add(s, x, t, g):
        i = int(t * R); x = x[:len(s.d) - i]; s.d[i:i + len(x)] += x * g
    def note(s, k, midi, t, dur, g, att=.02, rel=.25):
        """실제로 녹음된 가장 가까운 음을 골라 그 음으로 옮깁니다"""
        B = bank(k); m = min(B, key=lambda a: abs(a - midi))
        if (k, m) not in _smp:
            x = rd(B[m]); _smp[k, m] = (x, tune(x, 440 * 2 ** ((m - 69) / 12)))
        x, c = _smp[k, m]; y = shift(x, 2 ** ((midi - m - c / 100) / 12))[:int((dur + rel) * R)].copy()
        y /= abs(y).max() if k in PLUCK else np.sqrt((y[int(.1 * R):int(.9 * R)] ** 2).mean()) * 4
        if att and k not in PLUCK: a = int(att * R); y[:a] *= np.linspace(0, 1, a) ** 1.5
        e = min(int(rel * R), len(y)); y[-e:] *= np.linspace(1, 0, e) ** 1.5; s.add(y, t, g)
    def hit(s, f, t, g, rate=1, cut=None, fade=.08, start=0):
        x = shift(rd(f), rate)[int(start * R):].copy()
        if cut: x = x[:int(cut * R)]
        e = min(int(fade * R), len(x)); x[-e:] *= np.linspace(1, 0, e); s.add(x / abs(x).max(), t, g)
    def swell(s, f, t, dur, g):  # 심벌 등을 점점 세게, 목표 순간에 멎게
        x = rd(f); p = int(np.argmax(np.convolve(x ** 2, np.ones(2000), 'same'))); x = x[max(0, p - int(dur * R)):p + int(.15 * R)].copy()
        x *= np.concatenate([np.linspace(0, 1, len(x) - int(.15 * R)) ** 2, np.linspace(1, 0, int(.15 * R))]); s.add(x / abs(x).max(), t, g)
    def out(s, name, loud, room=.18, tail=.6, low=60):
        rng = np.random.default_rng(7); n = int(tail * 1.6 * R); ir = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / R / tail)
        ir = sosfilt(butter(1, 5200, 'low', fs=R, output='sos'), ir); ir[:int(.012 * R)] = 0; ir /= np.sqrt((ir ** 2).sum())
        x = s.d + room * fftconvolve(s.d, ir)[:len(s.d)]; x = sosfilt(butter(2, low, 'high', fs=R, output='sos'), x)[:s.n]
        f = min(int(.35 * s.n), int(.9 * R)); x[-f:] *= np.linspace(1, 0, f) ** 1.6
        w = int(.05 * R); c = np.cumsum(x ** 2); x *= 10 ** (loud / 20) / np.sqrt((c[w:] - c[:-w]).max() / w)
        k = .5; b = abs(x) > k; x[b] = np.sign(x[b]) * (k + .33 * np.tanh((abs(x[b]) - k) / .33))  # 짧은 첫 충격만 둥글게
        os.makedirs(os.path.dirname(OUT + name), exist_ok=True)
        with wave.open(OUT + name + '.wav', 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes((x * 32767).astype('<i2').tobytes())
AN = ID + 'Anvil/Anvil_Hit%d_v3_rr1_Mid.wav'; BR = ID + 'Brake Drum/'; TR = ID + 'Triangles/'; CY = ID + 'Suspended Cymbal 1/'; CL = ID + 'Clash Cymbals 1/'
B2 = BD + 'Bass Drum 2/bassdrum_'; WC = VO + 'VSCO 1 Percussion/varMetal/various/windchimes_'; TI = VO + 'Percussion/Timpani/'; FC = ID + 'Finger Cymbals/Fing_Cymb.wav'
def og(n): return next(iter(sorted(glob.glob(OG + '**/' + n, recursive=True))))
def chord(m, t, dur, parts, att=.03, rel=.35):
    for k, notes, g in parts:
        for n in notes: m.note(k, n, t, dur, g, att, rel)

# 강화 성공: 쇠를 제대로 때린 한 방 / 대장장이의 두 번 두드림
m = Mix(.95); m.hit(B2 + 'hit_f.wav', 0, .5, cut=.35); m.hit(BR + 'BrakeDrum1_Hammer_v3_rr1_Mid.wav', 0, .75); m.hit(AN % 3, 0, .8); m.hit(AN % 1, .004, .45)
m.note('glock', 103, .085, .7, .16); m.note('glock', 108, .13, .7, .12); m.out('v3a/enh_ok', -17, .14, .4)
m = Mix(1.05); m.hit(og('anvilA.wav'), 0, .42, 1.06, .2); m.hit(og('anvilA.wav'), .17, .9); m.hit(AN % 2, .17, .6); m.hit(B2 + 'hit_mf1.wav', .17, .55, cut=.35)
m.hit(FC, .2, .14); m.out('v3b/enh_ok', -17, .14, .4)
# 강화 실패: 둔탁하게 막힌 쇠와 나무
m = Mix(.6); m.hit(BR + 'BrakeDrum1_YarnM_v3_rr1_Mid.wav', 0, .8, .72, .4); m.hit(og('metal_slam_01.ogg'), 0, .6, .9); m.hit(og('wood_slam_03.ogg'), .01, .5); m.out('v3a/enh_fail', -21, .08, .25)
m = Mix(.55); m.hit(og('anvilA.wav'), 0, .7, .7, .16, .1); m.hit(og('wood_hammer_01.ogg'), 0, .7); m.hit(og('wood_breaking_01.ogg'), .05, .4); m.hit(B2 + 'hit_mf1.wav', 0, .4, cut=.25); m.out('v3b/enh_fail', -21, .08, .25)
# 장비 증발: 부서지고 조각이 흩어짐
m = Mix(.95); m.hit(og('bfh1_metal_hit_04.ogg'), 0, .8); m.hit(og('bfh1_breaking_01.ogg'), .01, .8, .9); m.hit(og('glass.wav'), .04, .6); m.hit(og('metal_falling_02.ogg'), .16, .35); m.hit(B2 + 'hit_f.wav', 0, .5, cut=.3); m.out('v3a/enh_break', -17.5, .12, .4)
m = Mix(1.0); m.hit(og('bfh1_rock_breaking_01.ogg'), 0, .9); m.hit(BR + 'BrakeDrum1_Susp_v3_rr1_Mid.wav', 0, .7, .8, .4); m.hit(og('bfh1_glass_breaking_03.ogg'), .03, .5, .85); m.hit(og('metal_falling_01.ogg'), .1, .4, 1.1); m.out('v3b/enh_break', -17.5, .12, .4)
# 레벨업: 가볍고 성스럽게. 하프와 현 / 오르간 두 화음과 하프
m = Mix(2.5)
for i, n in enumerate((72, 76, 79, 84, 88, 91)): m.note('harp', n, i * .075, 2, .5 + .04 * i)
m.note('glock', 96, .45, 1.8, .22); m.note('glock', 103, .6, 1.8, .12); m.hit(WC + 'fastAsc1.wav', .1, .1, cut=2)
chord(m, .1, 1.7, (('vln', (76, 79, 84), .3), ('vla', (60, 67), .28)), .5, .6); m.out('v3a/level_up', -19, .3, 1.5, 120)
m = Mix(2.7); chord(m, 0, .5, (('organ', (53, 65, 69, 72), .42),), .06, .25); chord(m, .5, 1.6, (('organ', (48, 64, 67, 72), .45), ('vln', (79, 84), .22)), .08, .7)
for n, t, g in ((77, 0, .4), (81, .25, .4), (84, .5, .55), (88, .72, .45), (91, .94, .4)): m.note('harp', n, t, 1.9, g * 1.1); m.note('glock', n + 12, t, 1.6, g * .22)
m.note('tub', 72, .5, 2, .25); m.out('v3b/level_up', -19, .32, 1.7, 100)
# 1차 전직: 북과 심벌이 차오른 뒤 금관 화음 / 현이 열리고 호른과 종
def tutti(m, t, dur, g=1, bell=72, top=(72, 76, 79)):
    chord(m, t, dur, (('tuba', (36, 43), .55 * g), ('tbn', (48, 55, 60), .5 * g), ('horn', (60, 64, 67), .55 * g), ('tpt', top, .3 * g), ('vc', (48, 55), .4 * g), ('vla', (64, 67), .32 * g), ('vln', (79, 84), .4 * g)), .03, .8)
    m.hit(B2 + 'hit_ff.wav', t, .9 * g, cut=1.2, fade=.6)
    if bell: m.note('tub', bell, t, 2.5, .35 * g); m.note('tub', bell - 12, t, 2.5, .22 * g)
m = Mix(3.7); m.swell(TI + 'Rolls/Timpani2_Roll_v5_rr1_Sum.wav' if os.path.exists(TI + 'Rolls') else TI + 'Timpani2_Roll_v5_rr1_Sum.wav', 0, .7, .5); m.swell(CY + 'susCymb1_cresc_1.5s.wav', 0, .7, .4)
chord(m, .0, .55, (('horn', (55, 62), .4), ('tbn', (43, 50), .35)), .25, .15); tutti(m, .7, 1.9); m.hit(CL + 'cymbal_crash1_mf1.wav', .7, .4, cut=2.6, fade=1.2); m.out('v3a/job1_complete', -17.5, .3, 1.8, 45)
m = Mix(3.9); chord(m, 0, .95, (('vc', (41, 53), .5), ('vla', (60, 65), .4), ('vln', (72, 77), .36), ('horn', (57, 60), .35)), .35, .25); m.swell(CY + 'susCymb1_cresc_2s.wav', 0, 1, .35)
chord(m, 1, 1.9, (('vc', (36, 48, 55), .5), ('vla', (60, 64, 67), .38), ('vln', (79, 84, 88), .36), ('horn', (60, 64, 67), .55), ('tbn', (48, 55), .35)), .06, .9)
for i, n in enumerate((60, 64, 67, 72, 76, 79, 84)): m.note('harp', n, .76 + i * .035, 2, .3)
m.note('tub', 72, 1, 2.6, .45); m.hit(B2 + 'hit_f.wav', 1, .7, cut=1, fade=.5); m.out('v3b/job1_complete', -17.5, .32, 2, 45)
# 2차 전직: 세 화음으로 쌓아 올리는 큰 마무리 / 현과 금관이 넓게 열리고 종이 울림
m = Mix(5.4); r = TI + ('Rolls/' if os.path.exists(TI + 'Rolls') else '') + 'Timpani2_Roll_v5_rr1_Sum.wav'
for t, b, ch, tp in ((0, 32, (44, 51, 56, 60, 63), 72), (.8, 34, (46, 53, 58, 62, 65), 74)):
    chord(m, t, .68, (('tuba', (b + (12 if b < 34 else 0),), .55), ('tbn', ch[:3], .42), ('horn', ch[2:], .5), ('tpt', (tp,), .4), ('vc', ch[:2], .4), ('vln', (tp + 12, ch[4] + 12), .36)), .03, .2); m.hit(B2 + 'hit_f.wav', t, .6, cut=.6, fade=.3)
m.swell(r, .6, 1, .5); m.swell(CY + 'susCymb1_cresc_2s.wav', .5, 1.1, .5); tutti(m, 1.6, 2.6, 1.1, 72, (72, 79, 84)); m.hit(CL + 'cymbal_crash1_ff2.wav', 1.6, .55, cut=3.2, fade=1.8); m.hit(ID + 'Gong 1/gong_mf.wav', 1.6, .3, cut=3.4, fade=2)
m.note('tub', 79, 2.3, 2.6, .28); m.note('tub', 76, 2.75, 2.4, .24); m.out('v3a/job2_complete', -16.5, .32, 2.2, 45)
m = Mix(5.6); chord(m, 0, 1, (('vc', (41, 53), .5), ('vla', (60, 65), .4), ('vln', (77, 81), .4), ('horn', (57, 60, 65), .42), ('organ', (53, 60, 65), .2)), .3, .25)
chord(m, 1, .9, (('vc', (43, 55), .5), ('vla', (62, 67), .4), ('vln', (79, 83), .42), ('horn', (59, 62, 67), .48), ('tbn', (43, 50), .4), ('organ', (55, 62, 67), .2)), .06, .25)
m.swell(CY + 'susCymb1_cresc_4s.wav', .2, 1.7, .5); m.swell(r, .9, 1, .4)
for i, n in enumerate((48, 52, 55, 60, 64, 67, 72, 76, 79, 84, 88)): m.note('harp', n, 1.5 + i * .036, 3, .32)
tutti(m, 1.9, 2.5, 1, 72, (67, 72, 76)); m.note('organ', 48, 1.9, 2.4, .3, .1, .9)
for n, t in ((84, 2.35), (79, 2.75), (76, 3.15), (72, 3.55)): m.note('tub', n - 12 if n > 79 else n, t, 2.4, .26)
m.out('v3b/job2_complete', -16.5, .34, 2.4, 45)
# 희귀 드롭: 금속 종이 반짝 / 하프가 쓸고 올라가 큰 종
m = Mix(1.7); m.hit(sorted(glob.glob(ID + 'Bell Tree/Stroke/*.wav'))[1], 0, .4, cut=1.5, fade=.7)
for n, t, g in ((91, .0, .5), (96, .11, .55), (103, .22, .6)): m.note('glock', n, t, 1.4, g)
m.hit(TR + 'Legacy/1/triangle1_hit_mf_pt2.wav', .22, .2, cut=1.3, fade=.6); m.note('harp', 84, .22, 1.3, .6); m.note('harp', 79, .22, 1.3, .4); m.out('v3a/drop_rare', -19, .26, 1.2, 150)
m = Mix(2.0)
for i, n in enumerate((67, 69, 72, 74, 76, 79, 81, 84)): m.note('harp', n, i * .036, 1.6, .45)
m.note('tub', 72, .3, 1.6, .55); m.note('harp', 88, .3, 1.5, .5); m.hit(FC, .3, .28); m.note('glock', 96, .42, 1.4, .25); m.out('v3b/drop_rare', -19, .26, 1.3, 120)
# 버프 시작: 짧고 부드럽게
m = Mix(1.0); m.swell(CY + 'susCymb1_cresc_1.5s.wav', 0, .28, .12)
for n, t in ((67, .1), (72, .15), (79, .2)): m.note('harp', n, t, .8, .55)
chord(m, .12, .45, (('vla', (67, 72), .4),), .15, .35)
m.out('v3a/buff_start', -21, .24, .9, 120)
m = Mix(1.05); m.note('harp', 79, 0, .9, .6); m.note('harp', 84, .09, .9, .7); m.note('harp', 72, .09, .9, .4); chord(m, .05, .5, (('vln', (79, 84), .3),), .15, .35); m.out('v3b/buff_start', -21, .24, .9, 120)
