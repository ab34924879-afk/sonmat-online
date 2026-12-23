"""소리 비교 청취 화면 만들기 (B-095). 사용: python3 tools/build_sndcompare.py 출력폴더 [새음원폴더]
index.html의 SND 코드를 그대로 꺼내 '지금'(시안 꺼짐)과 '시안'(켜짐) 두 벌로 돌립니다. 게임 파일은 바꾸지 않습니다."""
import re, sys, shutil, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
s = (R/'index.html').read_text(encoding='utf8')
i = s.index('const SND=(()=>{'); j = s.index('get ctx(){return A}}})();', i) + len('get ctx(){return A}}})();')
snd = s[i:j]
def rep(a, b):
    global snd
    assert snd.count(a) == 1, (snd.count(a), a); snd = snd.replace(a, b)
rep('window.SND2||{}', 'SND2'); rep("'ashen-frontier-sound'", "'snd-compare-'+tag"); rep('let pref={bgm:true,', 'let pref={bgm:false,')
rep('return{init,play,', 'return{SB,init,play,'); rep('  preTitle();\n', ''); rep('setTimeout(sfxLoad,2500)', 'sfxLoad()')
# 화면이 격리된 틀 안에서 열려도 음악이 소리 장치를 지나도록 미리 받아 둔 주소(blob)를 씁니다
assert snd.count("AUD+'bgm/'+t+'.mp3'") == 2; snd = snd.replace("AUD+'bgm/'+t+'.mp3'+(t=='thicket'?'?v=2':'')", "window.BGMURL[t]")
assert 'window.BGMURL[t]' in snd and "'bgm/'+t" not in snd
a = s.index('const ABYSS='); ab = s[a:s.index(']];', a)+3]
ice = re.findall(r"^\s*(?:const ICEM=\[)?\['(\w+)','(\w+)',\{name:", s, re.M)
assert len(ice) == 13, len(ice)
s2 = (R/'fieldfx/snd2.js').read_text(encoding='utf8')
assert 'window.SND2=S;' in s2
s2 = s2.replace('window.SND2=S;', 'return S;').replace('(function(){', 'window.mkSND2=(function(){', 1).replace('})();', '});')
(out/'engine.js').write_text(s2 + '\nwindow.mkSND=function(tag,SND2,P){"use strict";const started=true,zoneOf=()=>"";' + ab + 'const ICEM=' + repr([list(x) for x in ice]) + ';\n' + snd + '\nreturn SND};\n', encoding='utf8')
shutil.copytree(R/'audio/sfx', out/'audio/sfx', dirs_exist_ok=True); (out/'audio/bgm').mkdir(parents=True, exist_ok=True)
for n in ('town', 'plains'): shutil.copy(R/f'audio/bgm/{n}.mp3', out/'audio/bgm')
NEW = re.findall(r":'(\w+)'", re.search(r'S\.NEW=\{(.*?)\}', s2)[1]); have = []
if len(sys.argv) > 2:
    (out/'audio/sfx2').mkdir(exist_ok=True)
    for n in NEW:
        f = pathlib.Path(sys.argv[2])/f'{n}.wav'
        if f.exists(): shutil.copy(f, out/'audio/sfx2'); have.append(n)
h = (R/'tools/sndcompare.html').read_text(encoding='utf8').replace('/*HAVE*/[]', repr(have))
(out/'index.html').write_text(h, encoding='utf8'); print('새 음원', have or '아직 없음', '·', sum(f.is_file() for f in out.rglob('*')), '개 파일')
