"""Run python3 tools/check-rights.py in a complete checkout."""
from pathlib import Path
import hashlib, csv, html, os, json, sys
os.chdir(Path(__file__).resolve().parents[1])
def rows(path):
    with open(path,encoding='utf-8-sig',newline='') as f:
        return list(csv.reader(f))[1:]
def check(ok,what):
    if not ok:
        raise SystemExit('Mismatch: '+str(what))
def blob(p):
    b=Path(p).read_bytes()
    return hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest()
sounds={p.as_posix() for p in Path('audio').rglob('*') if p.suffix.lower() in {'.wav','.mp3'}}
data=rows('audio/SOURCES-FILES.csv')
hashes=rows('rights/audio-sha256.csv')
sha=dict(hashes)
check(len(data)==len(hashes)==len(sounds)==410 and set(sha)==sounds=={r[0] for r in data},'audio inventory')
for p,h in hashes:
    check(hashlib.sha256(Path(p).read_bytes()).hexdigest()==h,p)
check(not any('246227' in str(r) for r in data),'old wolf source')
for log,n in [('audio/LICENSE-OPENAI-FILES.csv',77),('audio/SFX51-QA.csv',51),('rights/wolf-qa.csv',4)]:
    entries=rows(log)
    check(len({r[0] for r in entries})==len(entries)==n,log)
    for r in entries:
        if n==51:
            check(sha['audio/sfx/'+r[0]+'.wav']==r[-1] and r[2]==r[3] and abs(float(r[4])-float(r[5]))<.201,r[0])
        elif n==77:
            check(sha[r[0]]==r[-1],r[0])
        else:
            check(r[0] in sha and float(r[2])==0 and abs(float(r[3])-float(r[4]))<.101,r[0])
doc=html.unescape(Path('policy/credits.html').read_text())
idx=Path('index.html').read_text()
for s in ['data-pol="credits"','data-p="credits"','wolf-clean-1','synth51-r1']:
    check(s in idx,s)
for name in ['Three-MIT','limiter-MIT','Cinzel-OFL','SongMyung-OFL']:
    s=Path('legal/'+name+'.txt').read_text().strip()
    check(s in doc and s in Path('THIRD_PARTY_NOTICES.txt').read_text(),name)
    if name=='Three-MIT':
        check(s in Path('qa/THIRD_PARTY_NOTICES.txt').read_text(),name)
visual=rows('rights/visual-register.csv')
check(len({r[0] for r in visual})==1151,'visual register')
if len(sys.argv)==3 and sys.argv[1]=='--tree':
    # A remote Git tree exported as a JSON list of [path, blob SHA, size].
    tree={p:h for p,h,size in json.loads(Path(sys.argv[2]).read_text())}
    for p,h,*_ in visual:
        check(tree.get(p)==h,p)
    for p in sounds:
        check(tree.get(p)==blob(p),p)
else:
    for p,h,*_ in visual:
        check(blob(p)==h,p)
print('OK: 410 audio, 1151 visuals/models/fonts, notices and menu')

# Compare the two default device profiles against the reviewed file lists.
import subprocess, re
profiles=[json.loads(line) for line in subprocess.check_output(['node','tools/audio-inventory.cjs']).splitlines()]
check([x['mobile'] for x in profiles]==[False,True],'device profiles')
pc,touch=[set(x['paths']) for x in profiles]
runtime=rows('rights/runtime-audio.csv')
check(len(runtime)==410 and {x[0] for x in runtime}==sounds,'runtime inventory')
sources={r[0]:set(re.findall('https?://[^ ;,]+',r[3])) for r in data}
evidence={r[0]:r for r in rows('rights/audio-evidence.csv')}
check(set.union(*sources.values())<=evidence.keys(),'missing source')
for u,r in evidence.items():
    check(int(r[5])==sum(u in sources[p] for p in sounds),u)
    check(int(r[6])==sum(u in sources[p] for p in pc|touch),u)
ai={r[0]:r[2] for r in rows('audio/LICENSE-OPENAI-FILES.csv')}
for p,profile,method,count,unverified,category,digest in runtime:
    expected='공통' if p in pc&touch else 'PC' if p in pc else '터치' if p in touch else '기본 검사 밖'
    check(profile==expected and sha[p]==digest and int(count)==len(sources[p]),p)
    check(set(unverified.split())=={u for u in sources[p] if '미러 근거' in evidence[u][1]},p)
    if p in ai:
        check(p not in pc|touch and not ai[p].startswith('기본 설정 대상'),p)
print('PC',len(pc),'touch',len(touch),'combined',len(pc|touch),'Sound',len((pc|touch)&ai.keys()))

plan=json.loads(Path('tools/sfx83.json').read_text())
report=rows('rights/qa83.csv')
targets={r[0] for r in rows('rights/replacements.csv') if r[1].startswith('내부')}
check(set(plan)==targets=={r[0] for r in report} and len(report)==83,'83 target list')
check(len({r[-1] for r in report})==83,'duplicate render')
for r in report:
    p=r[0]
    check(sha[p]==r[-1] and p in pc&touch,p)
    check(r[3]==r[4] and abs(float(r[5])-float(r[6]))<=.101 and float(r[8])<=-1,p)
    inputs=plan[p]['inputs']
    check(all(q not in targets and sha[q]==digest for q,digest in inputs.items()),p)
    check(sources[p]==set.union(*(sources[q] for q in inputs)),p)
    check(all('미러 근거' not in evidence[u][1] for u in sources[p]),p)
print('OK: 83 updated effects and source chains')

targets32=json.loads(Path('tools/targets32.json').read_text())
qa32=rows('rights/qa32.csv')
check(len(qa32)==32 and set(targets32)=={r[0] for r in qa32} and len({r[-1] for r in qa32})==32,'batch 32')
check(set(targets32)=={r[0] for r in rows('rights/replacements.csv') if r[1].startswith('외부')},'32 target list')
newvoice={r[0]:r for r in rows('rights/voice659.csv')}
check(len(newvoice)==25 and set(newvoice)<=set(targets32),'voice replacements')
for p,sr,n,before,after,old,new,oldpk,pk,digest in qa32:
    if p in newvoice:
        v=newvoice[p]
        check(p in pc&touch and v[-1]==sha[p] and digest!=sha[p] and len(sources[p])==1 and '547195' not in str(sources[p]),p)
        check(v[5:7]==[sr,n] and abs(float(v[7])-float(v[8]))<.201 and float(v[9])<=-1 and abs(int(v[10])-int(v[11]))<=int(sr)*.002,p)
        continue
    check(p in pc&touch and sha[p]==digest and before==after and abs(float(old)-float(new))<=.11 and float(pk)<=-1,p)
    m=targets32[p]
    if p.endswith('.wav'):
        check([int(sr),int(n),int(before)]==m[:3] and any('547195' in u for u in sources[p]),p)
    else:
        check(int(n)==m[0] and not sources[p],p)
retired=json.loads(Path('rights/fallback32.json').read_text())
check(len(retired)==30 and not (set(retired)&(pc|touch)),'retired paths')
compare={r[0] for r in rows('rights/exclude42.csv')}
hold={r[0] for r in rows('rights/ai-hold.csv')}
check(compare|hold==set(ai) and not compare&hold and len(hold)==35 and not hold&(pc|touch) and len(compare)==42 and not compare&set(retired),'comparison-only')
unused={r[0] for r in rows('rights/unused30.csv')}-{'audio/bgm/plains.mp3'}
check(len(unused)==29 and not unused&(pc|touch),'unused')
check({r[0]:r[1] for r in rows('audio/FILES659.csv')}=={p:sha[p] for p in sounds-set(retired)-compare-hold-unused},'public credits')
check(all(q in sounds and q not in retired for q in retired.values()),'fallback paths')
print('OK: 28 vocal effects, 4 scores and 30 archived routes')

proof=rows('rights/sound35.csv')
check(len(proof)==35 and {r[0] for r in proof}==hold,'Sound scope')
check(len({r[3] for r in proof})==30,'Sound source count')
for r in proof:
    check(sha[r[0]]==r[4] and (not r[8] or sha[r[8]]==r[9]),r[0])
art=rows('rights/art35.csv')
check(len(art)==1133 and {r[0]:r[1] for r in art}=={r[0]:r[1] for r in visual if r[2]=='그림·아이콘'},'art records')
print('OK: 35 Sound files, 30 sources, 1133 image records')

# Evidence coverage only. This does not grant a license.
follow=rows('rights/art42.csv')
prior={r[0]:r[1] for r in rows('rights/art236.csv') if r[3]=='변경 이력'}
check(len(prior)==len(follow)==42 and prior=={r[0]:r[1] for r in follow},'art42 selection')
check({r[0] for r in follow if r[3]=='제외'}=={'qa/hunt/hero.jpg'},'art42 QA')
arena=rows('rights/arena/files.csv')
current={r[0]:r[1] for r in visual}
changed={r[0]:r for r in arena}
check(len(arena)==3 and set(changed)=={r[0] for r in follow if r[4]=='최초 출처 미상'},'cover scope')
for p,old,new,sha256,src in arena:
    # 결투장 그림은 main의 것을 유지한다. 새 그림은 rights/arena/candidate에서 별도 그래픽 검수를 기다린다
    check(prior[p]==old and new!=old and current[p]==old,p)
    check(blob('rights/arena/candidate/'+Path(p).name)==new,p)
    check(hashlib.sha256(Path('rights/arena/source.png').read_bytes()).hexdigest()==src,'source')
for r in follow:
    if r[0] in changed:
        if '--tree' not in sys.argv:
            check(blob(r[0])==changed[r[0]][1],r[0])
        continue
    check(prior[r[0]]==current.get(r[0]) and len(r[2])==64,r[0])
    if r[4]=='보관 후보 대조':
        check(len(r[6])==64 and r[7] and .96<=float(r[8])<=1,r[0])
    if '--tree' not in sys.argv:
        check(hashlib.sha256(Path(r[0]).read_bytes()).hexdigest()==r[2],r[0])
from collections import Counter
check(Counter(r[4] for r in follow)=={'보관 후보 대조':24,'가공 재현':8,'원본명과 제작 도구':6,'최초 출처 미상':3,'검수 전용':1},'art42 groups')
print('OK: 42 evidence rows checked, not a rights clearance')
