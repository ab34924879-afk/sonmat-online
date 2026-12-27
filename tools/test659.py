"""Offline audio integration check. Pass --tree snapshot.json for remote Git blob checks, otherwise hash local bytes."""
from pathlib import Path as P
import csv,hashlib,html,json,os,subprocess,sys
os.chdir(P(__file__).resolve().parents[1])
def rows(p):return list(csv.reader(open(p,encoding='utf-8-sig')))[1:]
def command(*args,query=''):
 return subprocess.check_output(args,env=dict(os.environ,SOUND_TEST_QUERY=query)).decode()
if sys.argv[1:]:
 assert sys.argv[1]=='--tree'
 t={k:h for k,h,_ in json.load(open(sys.argv[2]))}
else:
 t={p:command('git','hash-object',p).strip() for p in command('git','ls-files','-z').split('\0') if p}
files=rows('rights/files659.csv');sha={p:s for p,s,*_ in files}
assert len(files)==len(sha)==410
assert set(sha)=={p for p in t if p.startswith('audio/') and p.endswith(('.mp3','.wav'))}
for p,h,b,*_ in files:
 assert t[p]==b,p
 if len(sys.argv)==1 or p in {v[0] for v in rows('rights/voice659.csv')}:
  assert hashlib.sha256(P(p).read_bytes()).hexdigest()==h,p
for p,old,h,syn,status in rows('rights/hit35.csv'):assert h==syn==sha[p]!=old,p
assert len(rows('rights/hit35.csv'))==35
for r in rows('rights/voice659.csv'):
 assert r[-1]==sha[r[0]] and abs(float(r[7])-float(r[8]))<.201 and float(r[9])<=-1 and abs(int(r[10])-int(r[11]))<=int(r[5])*.002,r
assert len(rows('rights/voice659.csv'))==25
base=command('node','tools/audio-inventory.cjs')
queries=['?ns=1','?ns=2','?ns=3','?ms=1','?ms=2','?ms=3','?ms=4','?fs=a','?fs=b','?ab1=0','?mr1=1','?mr1=0','?mq=2','?pkr=all','?pkr=1','?nw=1','?nw=5','?dv=a','?bgm9=0','?ns=1&ms=1&fs=a&nw=1&mq=2&ab1=0&mr1=1&pkr=all&dv=a']
for q in queries:assert command('node','tools/audio-inventory.cjs',query=q)==base,q
pc,mobile=[set(json.loads(l)['paths']) for l in base.splitlines()]
active=pc|mobile
excluded=rows('rights/exclude42.csv')
prev=set(json.loads(P('rights/fallback32.json').read_text()))
optional={r[0] for r in excluded}
assert len(prev)==30 and len(optional)==42 and not (optional&prev)
public={p for p,s,b,v,*_ in files if v=='포함'}
hold={r[0] for r in rows('rights/ai-hold.csv')}
assert len(hold)==35 and not hold&active
# 게임이 부르지 않아 배포에서만 뺀 29개. 저장소에는 남는다. plains.mp3는 배포에 둔다
unused={r[0] for r in rows('rights/unused30.csv')}-{'audio/bgm/plains.mp3'}
assert len(unused)==29 and not unused&(active|hold|prev|optional) and {p for p,s,b,v,*_ in files if v=='미사용 제외'}==unused and 'audio/bgm/plains.mp3' in public
assert public==set(sha)-prev-optional-hold-unused and active<=public and len(public)==274
allow={r[0]:r[1] for r in rows('rights/allow-audio.csv')};deny={r[0]:r[1] for r in rows('rights/deny-audio.csv')}
assert allow=={p:sha[p] for p in public} and deny=={p:sha[p] for p in set(sha)-public} and len(deny)==136
assert {r[0]:r[1] for r in rows('audio/FILES659.csv')}=={p:sha[p] for p in public}
assert len([r for r in excluded if r[2]])==8
for p,h,matches in excluded:assert sha[p]==h and set(matches.split())<=public|hold|unused
sound={r[0] for r in rows('audio/LICENSE-OPENAI-FILES.csv')}
assert hold=={r[0] for r in rows('rights/sound35.csv')} and sound==optional|hold and not sound&active
assert len({r[3] for r in rows('rights/sound35.csv')})==30
assert {r[0] for r in rows('rights/sound-active.csv')}=={p for p in hold if 'sm_r2_frost' not in p}
for r in rows('rights/sound35.csv'):assert r[4]==sha[r[0]] and all(u.startswith('https://') for u in r[-3:])
for name in ['SongMyung-OFL','Cinzel-OFL','Three-MIT','limiter-MIT']:
 v=P('legal/'+name+'.txt').read_text().strip()
 assert v in html.unescape(P('policy/credits.html').read_text()) and v in P('THIRD_PARTY_NOTICES.txt').read_text()
assert all(s in P('index.html').read_text() for s in ['data-pol="credits"','data-p="credits"'])
for x in ['audio/CREDITS.md','policy/credits.html']:assert '모두 CC0' not in P(x).read_text()
assert all('CC0' in r[3] for r in rows('rights/original-pages.csv'))
print('PC',len(pc),'touch',len(mobile),'combined',len(active),'queries',len(queries),'Sound',len(active&sound),'web',len(public))
# 남자 목소리 3차 후보: 청취 전이라 게임과 배포 목록에 없어야 한다
new=rows('rights/voice659r3.csv');assert len(new)==25 and {r[0] for r in new}=={r[0] for r in rows('rights/voice659.csv')}
for r in new:
 assert hashlib.sha256(P('rights/listen/voice659r3/'+r[0]).read_bytes()).hexdigest()==r[-1]!=sha[r[0]],r[0]
 assert abs(float(r[14])-float(r[15]))<=.5 and float(r[16])<=-1.5 and abs(float(r[17]))<=1.5 and abs(int(r[18])-int(r[19]))<=int(r[6])*.002,r
for l in P('rights/keep/naan-0922be9/SHA256SUMS').read_text().splitlines():
 h,n=l.split();assert hashlib.sha256(P('rights/keep/naan-0922be9/'+n).read_bytes()).hexdigest()==h,n
# 청취를 통과해 보존하는 목소리와 증빙 단계
kept=rows('rights/voice-passed.csv');assert len(kept)==25 and {r[0] for r in kept}=={r[0] for r in new}
for p,q,h,_ in kept:assert hashlib.sha256(P(q).read_bytes()).hexdigest()==h!=sha[p],q
from collections import Counter
proof=rows('rights/evidence201.csv');assert Counter(r[2][:2] for r in proof)=={'A1':81,'A2':9,'B1':99,'B2':11,'C ':1} and all(sha[r[0]]==r[1] for r in proof)
assert all((r[2][:2] in ('B2','C '))==bool(r[11]) and (r[3]=='배포 제외(미사용)')==(r[0] in unused) for r in proof)
# 출처가 확인되지 않은 소리의 자동 차단: 계보표는 제작 기록과 같아야 하고, 막힌 소리는 정식 후보에 들어가면 안 된다
from web_stage import held
line={(a,b) for a,b in rows('rights/lineage.csv')};made=__import__('json').loads(P('tools/sfx83.json').read_text())
assert {(a,b) for a,v in made.items() for b in v['inputs']}<=line and all(a in sha and b in sha for a,b in line)
stop=held();need={r[0] for r in proof if '보류' in r[3]};assert need<=set(stop) and {r[0] for r in proof if r[2][:2] in ('B2','C ') and r[0] not in unused}<=need
print('정식 배포에서 막힌 소리',len(stop),'그 가운데 재료 때문에 막힌 것',sum(w.startswith('재료') for w in stop.values()))
idx=P('index.html').read_text();assert idx.count("got:1")==1 and "P.gold+=d.n;SND.play('coin',{got:1})" in idx and 'MA.rate' not in idx
print(command('node','tools/sound-check.cjs'))
