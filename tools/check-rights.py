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
