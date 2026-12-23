"""몬스터 공격음 후보 만들기 (B-095). CC0 실제 녹음만 자르고 겹칩니다. 전자 합성음은 쓰지 않습니다.
사용: python3 tools/build_mobatk.py OGA폴더 출력폴더   (원본 주소는 audio/CREDITS.md의 후보 항목)
가 = 움직임 소리만 (휘두름, 이빨, 돌), 나 = 움직임에 짧은 목소리나 무게를 더한 것. 갈래마다 세 가지 변형. 필요한 것: ffmpeg, numpy, scipy"""
import glob, os, subprocess, sys, wave
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import butter, sosfilt
OG, OUT = [p.rstrip('/') + '/' for p in sys.argv[1:3]]
R = 44100
D = {'c1': '80-CC0-creature-SFX_0/', 'c2': '80-CC0-creature-sfx-2/', 'rp': '80-CC0-RPG-SFX_0/', 'sw': 'm/swoshes/swosh-', 'bs': 'm/bat/', 'm': 'm/', 'wp': 'm/weapons-apparel/',
     'dog': 'm/dog_0/**/dog-', 'md': 'm/25-CC0-mud-sfx/mud_', 'sp': 'm/independent_nu_ljudbank-wet_squish_slurp_impacts/**/impactsplat', 'mo': 'm/monster_-_starninjas/monster.',
     'be': 'm/bear/bear_', 'mw': 'mw/', 'brk': 'brk/', 'cl': 'm/sword_clash_-_starninjas_0/sword_clash.'}
_c = {}
def rd(key):
    if key not in _c:
        k, n = key.split(':'); f = sorted(glob.glob(OG + D[k] + n + '*', recursive=True)); assert f, key
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f[0], '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        _c[key] = np.frombuffer(b, '<f4').astype(float)
    return _c[key]
def L(key, g=1, rate=1, t=0, cut=.4, start=None, hp=0, lp=0):
    """원본 한 겹. start를 비우면 소리가 시작되는 곳을 찾아 거기서 자릅니다"""
    x = rd(key)
    if start is None:
        e = np.sqrt(np.convolve(x ** 2, np.ones(441) / 441, 'same')); start = max(0, np.argmax(e > e.max() * .18) / R - .008)
    x = x[int(start * R):int((start + cut * rate) * R + 9)]
    if rate != 1: x = map_coordinates(x, [np.arange(0, len(x) - 2, rate)], order=3)
    x = x[:int(cut * R)].copy()
    if hp: x = sosfilt(butter(2, hp, 'high', fs=R, output='sos'), x)
    if lp: x = sosfilt(butter(2, lp, 'low', fs=R, output='sos'), x)
    a = min(120, len(x)); x[:a] *= np.linspace(0, 1, a); f = min(int(.12 * R), len(x) // 2); x[-f:] *= np.linspace(1, 0, f) ** 1.5
    w = int(.03 * R); return x / np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same').max()) * g, t
def peak50(x): w = int(.05 * R); c = np.cumsum(np.r_[0, x ** 2]); return np.sqrt((c[w:] - c[:-w]).max() / w)
def save(name, layers):
    d = np.zeros(int(.62 * R))
    for x, t in layers: i = int(t * R); x = x[:len(d) - i]; d[i:i + len(x)] += x
    d = sosfilt(butter(2, 90, 'high', fs=R, output='sos'), d)
    ph = sosfilt(butter(4, 500, 'high', fs=R, output='sos'), d)  # 폰 스피커가 내는 높이만 남겨 크기를 맞춥니다
    d *= min(.1 / peak50(ph), .17 / peak50(d)); k = .55; b = abs(d) > k; d[b] = np.sign(d[b]) * (k + .3 * np.tanh((abs(d[b]) - k) / .3))
    n = len(d) - np.argmax(abs(d[::-1]) > .0012); d = d[:n]; d[-300:] *= np.linspace(1, 0, 300)
    os.makedirs(OUT, exist_ok=True)
    with wave.open(OUT + name + '.wav', 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(R); h.writeframes((d * 32767).astype('<i2').tobytes())
SW = ['sw:15', 'sw:17', 'sw:20', 'sw:22', 'sw:25', 'sw:26', 'sw:39', 'sw:19', 'sw:16', 'sw:12', 'sw:14', 'sw:36']
def swish(i, rate, g=1, t=0, cut=.22): return L(SW[i % 12], g, rate, t, cut, hp=220)
def thud(i, g=.5, rate=1, t=.05): return L(['wp:boots-leather-jump-01', 'wp:boots-leather-jump-03', 'wp:boots-leather-step-02'][i], g, rate, t, .18)
V = range(3)
K = {
 # 고블린·광부처럼 작은 몬스터: 가벼운 무기
 'small': (lambda i: [swish(i, 2.5 + .15 * i), L('bs:swish_3', .35, 1.5, .01, .16)],
           lambda i: [swish(i, 2.5 + .15 * i, .8), L(['c1:grunt_04', 'c2:monster_11', 'c2:monster_10'][i], .75, [1.5, 1.25, 1.3][i], .01, .2)]),
 # 오크·기사: 무거운 무기
 'big': (lambda i: [swish(i + 3, 1.55, 1, 0, .3), L('bs:swish_4', .5, .9, .03, .2), thud(i, .45, .9, .08)],
         lambda i: [swish(i + 3, 1.55, .7, 0, .3), thud(i, .4, .9, .08), L(['mo:13', 'c1:troll_03', 'mo:1.'][i], .8, [.95, .85, .82][i], .01, .3)]),
 # 오우거·트롤·거인: 큰 몸으로 내려침
 'giant': (lambda i: [swish(i + 6, 1.15, 1, 0, .34), L('m:boulder_drop_0', .7, 1.1 + .1 * i, .09, .3), L('md:%02d' % [4, 13, 12][i], [.8, .5, .5][i], .8, .09, .2)],
           lambda i: [swish(i + 6, 1.15, .6, 0, .34), L('m:boulder_drop_0', .6, 1.1 + .1 * i, .1, .3), L(['mo:3', 'mo:5', 'be:02'][i], .85, [.68, .72, .85][i], 0, .42, start=[None, None, .16][i], hp=180)]),
 # 늑대·곰: 이빨과 발톱
 'beast': (lambda i: [swish(i + 1, 2.9, .55, 0, .14), L(['c1:eat_03', 'c1:eat_04', 'c1:spit_03'][i], .8, [.72, .7, .8][i], .035, .14), thud(i, .3, 1.3, .03)],
           lambda i: [L(['dog:snarl', 'dog:grumble', 'm:dog-growl'][i], .9, [1.25, 1.3, 1.05][i], 0, .32, hp=160), L(['c1:eat_03', 'c1:eat_04', 'c1:spit_03'][i], .5, .72, .06, .14)]),
 # 멧돼지: 들이받기
 'boar': (lambda i: [thud(i, .9, 1, .02), L('md:%02d' % [12, 14, 20][i], .8, .95, .01, .2), swish(i + 2, 1.9, .4, 0, .18)],
          lambda i: [thud(i, .7, 1, .04), L(['c1:snore', 'c1:grunt_05', 'c1:breath'][i], .9, [1.25, .95, .72][i], 0, .24), L('md:%02d' % [12, 14, 20][i], .4, .95, .03, .2)]),
 # 좀비·구울: 할퀴기
 'undead': (lambda i: [swish(i + 5, 1.9, .8, 0, .24), L('wp:quiver-leather-squeeze-%02d' % [5, 8, 13][i], .55, 1.2, .02, .2)],
            lambda i: [swish(i + 5, 1.9, .5, 0, .24), L(['mo:12', 'c2:monster_18', 'c2:monster_13'][i], .85, [.85, .8, .8][i], 0, .34)]),
 # 해골: 뼈와 칼
 'bone': (lambda i: [swish(i, 2.2, .7), L('m:bones-2', .6, 1.1, .01, .16, start=.3 + .14 * i)],
          lambda i: [swish(i, 2.2, .55), L('m:bones-2', .7, .85, 0, .26, start=.3 + .14 * i), L('mw:wood_hit_0%d' % [3, 5, 7][i], .5, 1.25, .05, .12)]),
 # 돌골렘·가고일·수정골렘: 돌이 갈리고 부딪침
 'stone': (lambda i: [L('rp:stones_0%d' % [2, 3, 4][i], .8, .85, 0, .26), L('m:boulder_drop_0', .6, 1.35 + .1 * i, .06, .22)],
           lambda i: [L('rp:stones_0%d' % [3, 2, 1][i], .6, .72, 0, .3), L('m:rock_break_0', .8, .9 + .1 * i, .06, .32), L('m:boulder_drop_0', .7, 1 + .08 * i, .06, .36)]),
 # 강철골렘·철갑전갈: 쇠
 'metal': (lambda i: [L('wp:sword-table-leg-scrape-0%d' % [2, 3, 4][i], .8, .9, 0, .2, lp=6000), thud(i, .5, .9, .05)],
           lambda i: [L('wp:sword-table-leg-scrape-0%d' % [2, 3, 4][i], .5, .8, 0, .2, lp=5000), L(['mw:metal_hit_01', 'mw:metal_hit_03', 'mw:metal_hit_05'][i], .8, .85, .05, .26, lp=5000), thud(i, .5, .8, .05)]),
 # 거미·전갈: 집게와 독침
 'insect': (lambda i: [L(['c1:bug_01', 'c2:bug_13', 'c2:bug_11'][i], .8, .9, 0, .1, lp=7000), L(['c2:bug_13', 'c1:bug_01', 'c2:bug_06'][i], .6, .8, .06, .12, lp=7000), swish(i + 4, 3, .4, 0, .12)],
            lambda i: [L(['c1:bug_04', 'c2:bug_10', 'c2:bug_08'][i], .8, .8, 0, .24, lp=6500), L(['c1:bug_01', 'c2:bug_13', 'c2:bug_11'][i], .6, .8, .06, .1, lp=7000)]),
 # 슬라임: 부딪쳐 튀김
 'slime': (lambda i: [L(['c2:slime_03', 'c2:slime_07', 'c2:slime_01'][i], .9, 1.05, 0, .2)],
           lambda i: [L(['sp:07', 'sp:05', 'sp:04'][i], .8, [1.1, 1.3, 1.3][i], 0, .28), L(['c2:slime_08', 'c2:slime_04', 'c2:slime_02'][i], .6, 1.1, .02, .24)]),
 # 망령·정령: 숨결
 'spirit': (lambda i: [L('m:ghostbreath', 1, 2.1 + .2 * i, 0, .4, start=[.9, 1.2, .6][i]), swish(i + 7, 1.4, .3, .02, .3)],
            lambda i: [L('m:ghostbreath', .7, 1.7 + .2 * i, 0, .42, start=[.9, 1.2, .6][i]), L(['c1:breath', 'c2:breath_02', 'c2:monster_16'][i], .6, [.62, .6, .7][i], .02, .36)]),
 # 활: 시위와 깃
 'bow': (lambda i: [L('bs:Bow', .9, 1.05 + .06 * i, 0, .16), L(['wp:arrow-feathers-03', 'wp:arrow-feathers-02', 'wp:arrow-feathers-01'][i], .3, .8, .04, .12, lp=6000), swish(i + 2, 2.7, .35, .03, .2)],
         lambda i: [L('bs:Bow', .7, .86 + .05 * i, 0, .18), L('mw:wood_hit_0%d' % [1, 2, 4][i], .35, 1.5, 0, .1), swish(i + 2, 2.1, .7, .03, .26)]),
 # 마법탄
 'bolt': (lambda i: [L(['rp:spell_01', 'rp:spell_02', 'rp:spell_01'][i], .9, [1, .8, 1.18][i], 0, .32, lp=6000)],
          lambda i: [L(['m:magical_2', 'm:magical_4', 'm:magical_6_0'][i], .8, 1.25, 0, .46, start=[.12, .14, .16][i]), L('m:ghostbreath', .4, 2.4, 0, .3, start=1)]),
 # 불덩이
 'fire': (lambda i: [L('rp:spell_fire_0%d' % [2, 6, 7][i], .9, 1.05, 0, .36, lp=6500)],
          lambda i: [L('rp:spell_fire_0%d' % [6, 2, 4][i], .8, .82, 0, .46, lp=5500), swish(i + 6, 1.2, .5, 0, .34)]),
}
if __name__ == '__main__':
    for k, (a, b) in K.items():
        for i in V: save(f'{k}_a{i + 1}', a(i)); save(f'{k}_b{i + 1}', b(i))
    print(len(K), '갈래', len(glob.glob(OUT + '*.wav')), '개')
