"""배포 결과물의 보관, 배포 뒤 검사, 복구 준비. 이 도구는 어디에도 올리지 않는다.
  keep SITE STORE      검사를 통과한 폴더를 STORE/build-번호-커밋/에 보관 (아직 '배포 뒤 검사' 전)
  check URL ENTRY      올라간 게임을 실제로 받아 대조. 통과해야 복구에 쓸 수 있는 결과물이 된다
  restore STORE OUT [URL]  가장 최근에 배포 뒤 검사까지 통과한 결과물을 지금의 허용, 제외 목록으로 다시 검사해 OUT에 꺼냄
                       URL을 적으면 그 주소에서 검사한 결과물만 쓴다
손상된 결과물(manifest.json, verified.json, 내용)은 지우지 않고 건너뛰며 이유를 남긴다. 그다음으로 최근인 정상 결과물을 찾는다.
복구할 결과물이 없거나 검사가 실패하면 아무것도 만들지 않고 0이 아닌 값으로 끝난다. main을 그대로 올리는 길은 없다."""
import sys,json,hashlib,shutil,subprocess,urllib.request,urllib.error,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timezone
from pathlib import Path
from web_stage import rules,held,require,root,SOUND,TEST
KEEP=3
def sha(b):return hashlib.sha256(b).hexdigest()
def listing(d):
    L=sorted(p for p in Path(d).rglob('*') if p.is_file() or p.is_symlink())
    require(not [p for p in L if p.is_symlink()],'링크 파일이 있음')
    with ThreadPoolExecutor(4) as e:return dict(e.map(lambda p:(p.relative_to(d).as_posix(),sha(p.read_bytes())),L))
def digest(files):return sha(json.dumps(files,sort_keys=True,ensure_ascii=False).encode())
def audit(files):
    """지금의 규칙으로 다시 본다. 출처가 확인되지 않은 소리와 그것으로 만든 소리, 시험판 표시가 있어도 걸린다. 예전에 허용됐어도 지금 제외됐거나, 허용 목록에 없거나, 허용된 내용과 다른 소리가 있으면 걸린다."""
    allow,paths,hashes=rules();stop=held()
    return sorted(p for p,h in files.items() if p==TEST or p in stop or p in paths or h in hashes or p.lower().endswith(SOUND) and allow.get(p)!=h)
def load(e):
    """목록을 읽고 모양과 해시를 확인한다. 하나라도 이상하면 ValueError"""
    try:m=json.loads((e/'manifest.json').read_text());good=isinstance(m['files'],dict) and isinstance(m['made'],str) and digest(m['files'])==m['digest'] and m['build'] and m['commit']
    except (OSError,ValueError,KeyError,TypeError) as x:raise ValueError('manifest.json 손상 '+type(x).__name__)
    if not good:raise ValueError('목록이 바뀜')
    return m
def verified(e,m):
    """배포 뒤 검사 기록. 없으면 None, 이상하면 ValueError"""
    if not (e/'verified.json').exists():return None
    try:v=json.loads((e/'verified.json').read_text());good=v['digest']==m['digest'] and isinstance(v.setdefault('url',''),str)
    except (OSError,ValueError,KeyError,TypeError) as x:raise ValueError('verified.json 손상 '+type(x).__name__)
    if not good:raise ValueError('배포 뒤 검사 기록이 다른 결과물의 것')
    return v
def save(p,data):
    """쓰다가 끊겨도 반쪽 파일이 남지 않게 한다"""
    t=p.with_name(p.name+'.part');t.write_text(json.dumps(data,ensure_ascii=False));t.replace(p)
def entries(store):
    """(결과물, 목록, 검사 기록)을 최근 것부터. 손상된 것은 알리고 건너뛴다"""
    L=[]
    for e in sorted(Path(store).iterdir()):
        if not e.is_dir():continue
        try:m=load(e);L.append((e,m,verified(e,m)))
        except ValueError as x:print('건너뜀('+str(x)+')',e.name)
    return sorted(L,key=lambda x:x[1]['made'],reverse=True)
def keep(site,store):
    allow,paths,hashes=rules();files=listing(site)
    require({p:h for p,h in files.items() if p.lower().endswith(SOUND)}==allow,'소리가 허용 목록과 다름')
    bad=audit(files);require(not bad,f'제외했거나 출처가 확인되지 않은 소리, 시험판 표시 {len(bad)}개 {bad[:3]}')
    build=(Path(site)/'version.txt').read_text().strip();commit=subprocess.check_output(['git','rev-parse','--short=8','HEAD'],cwd=root,text=True).strip()
    e=Path(store)/f'build-{build}-{commit}';require(not e.exists(),'이미 보관한 결과물 '+e.name)
    e.mkdir(parents=True);shutil.copytree(site,e/'site')
    require(listing(e/'site')==files,'보관 중 내용이 달라짐')
    save(e/'manifest.json',{'build':build,'commit':commit,'made':datetime.now(timezone.utc).isoformat(),'digest':digest(files),'files':files})
    print('보관',e.name,len(files),'개')
def get(u):
    try:
        with urllib.request.urlopen(urllib.request.Request(u,headers={'Cache-Control':'no-cache'}),timeout=60) as r:return r.status,r.read()
    except urllib.error.HTTPError as x:return x.code,b''
    except OSError:return 0,b''
def check(url,e):
    e=Path(e)
    try:m=load(e)
    except ValueError as x:raise SystemExit(f'중단: {x} {e.name}')
    require(not audit(m['files']),'지금 허용하지 않는 소리가 든 결과물 '+e.name)
    _,paths,_=rules();q=lambda p:url.rstrip('/')+'/'+urllib.parse.quote(p)
    want=[p for p in m['files'] if p!='.nojekyll']
    with ThreadPoolExecutor(8) as ex:
        bad=[p for p,(c,b) in zip(want,ex.map(lambda p:get(q(p)),want)) if c!=200 or sha(b)!=m['files'][p]]
        open_=[p for p,(c,_) in zip(sorted(paths),ex.map(lambda p:get(q(p)),sorted(paths))) if c!=404]
    if bad or open_:
        (e/'verified.json').unlink(missing_ok=True)
        raise SystemExit(f'배포 뒤 검사 실패: 다르거나 없는 파일 {len(bad)}개 {bad[:3]}, 열려 있는 제외 음원 {len(open_)}개 {open_[:3]}')
    save(e/'verified.json',{'digest':m['digest'],'at':datetime.now(timezone.utc).isoformat(),'url':url.rstrip('/')})
    print('배포 뒤 검사 통과',len(want),'개, 제외 음원 404',len(paths),'개')
    ok=[x for x,_,v in entries(e.parent) if v and v['url']==url.rstrip('/')]
    for x in ok[KEEP:]:shutil.rmtree(x);print('오래된 결과물 정리',x.name)
def restore(store,out,url=None):
    out=Path(out);part=out.with_name(out.name+'.part');require(not out.exists() and not part.exists(),'새 폴더를 지정하세요')
    require(Path(store).is_dir(),'보관함이 없음. 자동 복구하지 않고 사람에게 알린다')
    for e,m,v in entries(store):
        if not v:print('건너뜀(배포 뒤 검사 전)',e.name);continue
        if url and v['url']!=url.rstrip('/'):print('건너뜀(다른 주소에서 검사함)',e.name);continue
        try:now=listing(e/'site')
        except (OSError,SystemExit) as x:print('건너뜀(읽을 수 없음)',e.name,x);continue
        if now!=m['files']:print('건너뜀(내용이 바뀜)',e.name);continue
        bad=audit(m['files'])
        if bad:print('건너뜀(지금 허용하지 않는 소리',len(bad),'개)',e.name,bad[:2]);continue
        # 다 옮기고 다시 확인한 뒤에만 OUT이 생긴다
        shutil.copytree(e/'site',part)
        if listing(part)!=m['files']:shutil.rmtree(part);raise SystemExit('중단: 옮긴 내용이 다름 '+e.name)
        part.rename(out)
        print('복구 준비',e.name,'빌드',m['build'],'커밋',m['commit']);print('서버와 저장 데이터가 이 빌드와 맞는지 확인한 뒤 올린다');return
    raise SystemExit('중단: 복구에 쓸 수 있는 결과물이 없음. 자동으로 올리지 않고 사람에게 알린다')
if __name__=='__main__':
    f={'keep':keep,'check':check,'restore':restore}.get(sys.argv[1] if len(sys.argv)==4 or len(sys.argv)==5 and sys.argv[1]=='restore' else '');require(f,'사용법은 파일 첫머리 참고');f(*sys.argv[2:])
