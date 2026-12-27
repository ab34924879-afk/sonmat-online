#!/usr/bin/env python3
"""캐릭터 선택창 폰 시험 페이지를 만든다: python3 qa/select/build.py <받은 파일 목록> <나올 폴더>
정식 게임 파일(index.html)을 그대로 읽어 서버 주소만 가짜로 바꾸고 선택창 시안(look=4, 두 칸)을 켠다. 정식 서버 주소가 남으면 멈춘다."""
import base64,json,re,sys,shutil,pathlib,subprocess
R=pathlib.Path(__file__).resolve().parents[2];lst,out=sys.argv[1],pathlib.Path(sys.argv[2]);H=pathlib.Path(__file__).parent
if out.exists():shutil.rmtree(out)
out.mkdir(parents=True);h=(R/'index.html').read_text('utf-8')
def sw(a,b):
    global h
    assert h.count(a)==1,(a,h.count(a));h=h.replace(a,b)
KEY='AIzaSyDrNiZpAeAdXMHyObNek9fHVh_AWcxtNzw'
sw("apiKey:'"+KEY+"',projectId:'sonmat-online'","apiKey:'qa-local',projectId:'qa-local'")
sw('https://sonmat-online-default-rtdb.asia-southeast1.firebasedatabase.app','https://qa-local.firebasedatabase.app')
sw('"serviceWorker" in navigator','false')
i=h.index('<script>/* 캐릭터 선택 시안 4');j=h.index('</script>',h.index('entry4-looks.css',i));b=h[i:j];h=h[:i]+b.replace('location.search',"'?entry4=1&slots=2&look=4'")+h[j:]
assert not re.search(r"projects/sonmat-online|sonmat-online-default-rtdb|projectId:'sonmat-online'",h) and KEY not in h
h=h.replace('<head>','<head><script src="seed.js"></script><script src="qa/log.js"></script><script src="qa/server.js"></script>',1)
k=h.rindex('</body>');h=h[:k]+'<script src="drive.js"></script>'+h[k:]
(out/'game.html').write_text(h,'utf-8')
sha=subprocess.check_output(['git','-C',str(R),'rev-parse','--short','HEAD'],text=True).strip()
(out/'index.html').write_text((H/'page.html').read_text('utf-8').replace('__BUILD__',sha),'utf-8')
for f in('seed.js','drive.js'):shutil.copy(H/f,out/f)
n=0
for l in open(lst):
    p=l.split()[0].lstrip('/')
    if p.startswith(('http','qa/build','qa/play','qa/start','qa/panel','qa/meter','qa/extra')) or p=='index.html':continue
    s=R/p
    if s.is_file():(out/p).parent.mkdir(parents=True,exist_ok=True);shutil.copy(s,out/p);n+=1
subprocess.check_call([sys.executable,str(R/'tools/testpage_safearea.py'),str(out)])
# 정적 스크립트는 game.html 안에 넣고, 그림(art, tex)과 소리는 pack*.js 로 묶어 파일 수를 줄인다
g=(out/'game.html').read_text('utf-8')
def inl(m):
    f=out/m[1].split('?')[0]
    if not f.is_file() or f.name in('seed.js','drive.js'):return m[0]
    t=f.read_text('utf-8')
    if '</script' in t or '<!--' in t:return m[0]
    f.unlink();return '<script>'+t+'\n</script>'
g=re.sub(r'<script src="([^"]+)"></script>',inl,g)
P=sorted(f for d in('art','tex','audio') for f in(out/d).rglob('*') if f.is_file() and f.suffix!='.js');G=[[]];z=0
for f in P:
    if z+f.stat().st_size>7e6:G.append([]);z=0
    G[-1].append(f);z+=f.stat().st_size
for k,a in enumerate(G):
    ix=[[str(f.relative_to(out)),f.stat().st_size] for f in a]
    (out/f'pack{k}.js').write_text('__PK('+json.dumps(ix,separators=(',',':'))+',"'+base64.b64encode(b''.join(f.read_bytes() for f in a)).decode()+'")')
for f in P:f.unlink()
g=g.replace('<script src="seed.js"></script>','<script src="seed.js"></script>'+''.join(f'<script src="pack{k}.js"></script>' for k in range(len(G))),1)
(out/'game.html').write_text(g,'utf-8')
print(n,'files ->',sum(f.is_file() for f in out.rglob('*')))
