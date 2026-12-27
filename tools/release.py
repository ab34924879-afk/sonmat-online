"""배포 결과물의 보관, 배포 뒤 검사, 복구 준비. 이 도구는 어디에도 올리지 않는다.
  keep SITE STORE      검사를 통과한 폴더를 STORE/build-번호-커밋/에 보관 (아직 '배포 뒤 검사' 전)
  check URL ENTRY      올라간 게임을 실제로 받아 대조. 통과해야 복구에 쓸 수 있는 결과물이 된다
  restore STORE OUT    가장 최근에 배포 뒤 검사까지 통과한 결과물을 지금의 제외 목록으로 다시 검사해 OUT에 꺼냄
복구할 결과물이 없거나 검사가 실패하면 아무것도 만들지 않고 0이 아닌 값으로 끝난다. main을 그대로 올리는 길은 없다."""
import sys,json,hashlib,shutil,subprocess,urllib.request,urllib.error,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timezone
from pathlib import Path
from web_stage import rules,require,root,SOUND
KEEP=3
def sha(b):return hashlib.sha256(b).hexdigest()
def listing(d):
    L=sorted(p for p in Path(d).rglob('*') if p.is_file() or p.is_symlink())
    require(not [p for p in L if p.is_symlink()],'링크 파일이 있음')
    with ThreadPoolExecutor(4) as e:return dict(e.map(lambda p:(p.relative_to(d).as_posix(),sha(p.read_bytes())),L))
def digest(files):return sha(json.dumps(files,sort_keys=True,ensure_ascii=False).encode())
def audit(files):
    """지금의 규칙으로 다시 본다. 예전에 허용됐어도 뒤에 제외된 소리가 있으면 걸린다."""
    allow,paths,hashes=rules()
    return sorted(p for p,h in files.items() if p in paths or h in hashes)
def load(e):
    m=json.loads((e/'manifest.json').read_text());require(digest(m['files'])==m['digest'],'목록이 바뀐 결과물 '+e.name);return m
def entries(store):
    L=[e for e in Path(store).iterdir() if e.is_dir() and (e/'manifest.json').exists()]
    return sorted(L,key=lambda e:json.loads((e/'manifest.json').read_text())['made'],reverse=True)
def keep(site,store):
    allow,paths,hashes=rules();files=listing(site)
    require({p:h for p,h in files.items() if p.lower().endswith(SOUND)}==allow,'소리가 허용 목록과 다름')
    require(not audit(files),'제외한 소리가 있음')
    build=(Path(site)/'version.txt').read_text().strip();commit=subprocess.check_output(['git','rev-parse','--short=8','HEAD'],cwd=root,text=True).strip()
    e=Path(store)/f'build-{build}-{commit}';require(not e.exists(),'이미 보관한 결과물 '+e.name)
    e.mkdir(parents=True);shutil.copytree(site,e/'site')
    require(listing(e/'site')==files,'보관 중 내용이 달라짐')
    (e/'manifest.json').write_text(json.dumps({'build':build,'commit':commit,'made':datetime.now(timezone.utc).isoformat(),'digest':digest(files),'files':files},ensure_ascii=False))
    print('보관',e.name,len(files),'개')
def get(u):
    try:
        with urllib.request.urlopen(urllib.request.Request(u,headers={'Cache-Control':'no-cache'}),timeout=60) as r:return r.status,r.read()
    except urllib.error.HTTPError as x:return x.code,b''
    except OSError:return 0,b''
def check(url,e):
    e=Path(e);m=load(e);_,paths,_=rules();q=lambda p:url.rstrip('/')+'/'+urllib.parse.quote(p)
    want=[p for p in m['files'] if p!='.nojekyll']
    with ThreadPoolExecutor(8) as ex:
        bad=[p for p,(c,b) in zip(want,ex.map(lambda p:get(q(p)),want)) if c!=200 or sha(b)!=m['files'][p]]
        open_=[p for p,(c,_) in zip(sorted(paths),ex.map(lambda p:get(q(p)),sorted(paths))) if c!=404]
    if bad or open_:
        (e/'verified.json').unlink(missing_ok=True)
        raise SystemExit(f'배포 뒤 검사 실패: 다르거나 없는 파일 {len(bad)}개 {bad[:3]}, 열려 있는 제외 음원 {len(open_)}개 {open_[:3]}')
    (e/'verified.json').write_text(json.dumps({'digest':m['digest'],'at':datetime.now(timezone.utc).isoformat(),'url':url}))
    print('배포 뒤 검사 통과',len(want),'개, 제외 음원 404',len(paths),'개')
    ok=[x for x in entries(e.parent) if (x/'verified.json').exists()]
    for x in ok[KEEP:]:shutil.rmtree(x);print('오래된 결과물 정리',x.name)
def restore(store,out):
    out=Path(out);require(not out.exists(),'새 폴더를 지정하세요')
    require(Path(store).is_dir(),'보관함이 없음. 자동 복구하지 않고 사람에게 알린다')
    for e in entries(store):
        v=e/'verified.json'
        if not v.exists():print('건너뜀(배포 뒤 검사 전)',e.name);continue
        m=load(e)
        if json.loads(v.read_text())['digest']!=m['digest'] or listing(e/'site')!=m['files']:print('건너뜀(내용이 바뀜)',e.name);continue
        bad=audit(m['files'])
        if bad:print('건너뜀(지금은 제외된 소리',len(bad),'개)',e.name,bad[:2]);continue
        shutil.copytree(e/'site',out);require(listing(out)==m['files'],'복구 폴더가 다름')
        print('복구 준비',e.name,'빌드',m['build'],'커밋',m['commit']);print('서버와 저장 데이터가 이 빌드와 맞는지 확인한 뒤 올린다');return
    raise SystemExit('중단: 복구에 쓸 수 있는 결과물이 없음. 자동으로 올리지 않고 사람에게 알린다')
if __name__=='__main__':
    f={'keep':keep,'check':check,'restore':restore}.get(sys.argv[1] if len(sys.argv)==4 else '');require(f,'사용법은 파일 첫머리 참고');f(*sys.argv[2:])
