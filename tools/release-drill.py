"""배포 실패와 복구 연습. 아무 데도 올리지 않는다.
python3 tools/release-drill.py [RESULT.csv]
지금 커밋을 임시 폴더에 복제해서 연습하므로 저장소의 파일은 바뀌지 않는다. '배포'는 이 컴퓨터 안의 임시 주소에 폴더를 여는 것으로 대신한다.
막혀야 하는 일이 막히지 않거나, 복구한 결과가 이전 결과물과 다르면 0이 아닌 값으로 끝난다."""
import sys,csv,json,hashlib,shutil,subprocess,tempfile,threading,http.server,functools,urllib.request,urllib.error,urllib.parse
from pathlib import Path
here=Path(__file__).resolve().parents[1];T=Path(tempfile.mkdtemp(prefix='drill-'));C=T/'repo';log=[]
def run(*a):
    r=subprocess.run([sys.executable,*map(str,a)],cwd=C,capture_output=True,text=True);return r.returncode,(r.stdout+r.stderr).strip().splitlines()[-1:]
def step(name,want,*a):
    """want: True면 통과해야 하고 False면 막혀야 한다"""
    c,m=run(*a);ok=(c==0)==want;log.append([name,'통과해야 함' if want else '막혀야 함','통과' if c==0 else '막힘','예' if ok else '아니오',(m or [''])[0][:200]]);print('O' if ok else 'X',*log[-1][:3],log[-1][4],sep=' | ',flush=True);return ok
def note(name,ok,text):log.append([name,'확인','맞음' if ok else '틀림','예' if ok else '아니오',text]);print('O' if ok else 'X',name,text,sep=' | ',flush=True)
class Site:
    """임시 주소. now를 바꾸면 '새로 배포한' 것이 된다"""
    def __init__(s,d):
        s.now=d;o=s
        class H(http.server.SimpleHTTPRequestHandler):
            def translate_path(h,p):h.directory=str(o.now);return super().translate_path(p)
            def log_message(h,*a):pass
        s.v=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.v.serve_forever,daemon=True).start();s.url=f'http://127.0.0.1:{s.v.server_port}'
    def code(s,p):
        try:
            with urllib.request.urlopen(urllib.request.Request(s.url+'/'+p,method='HEAD')) as r:return r.status
        except urllib.error.HTTPError as e:return e.code
def rows(p):return list(csv.reader((C/p).open(encoding='utf-8-sig')))[1:]
def same(a,b):return subprocess.run(['diff','-rq',str(a),str(b)],capture_output=True).returncode==0
def git(*a):subprocess.run(['git','-c','user.name=drill','-c','user.email=noreply@anthropic.com',*a],cwd=C,check=True,capture_output=True)
S='tools/web-stage.py';R='tools/release.py'
try:
    subprocess.run(['git','clone','-q','--shared',str(here),str(C)],check=True)
    # 출처가 확인되지 않은 소리가 남아 있는 지금 상태
    ev=C/'rights/evidence201.csv'
    def mark(f):
        L=list(csv.reader(ev.open(encoding='utf-8-sig',newline='')))
        for r in L[1:]:f(r)
        with ev.open('w',encoding='utf-8-sig',newline='') as o:csv.writer(o).writerows(L)
    def clear(r):r[2],r[3],r[11]='B1 연습','배포 후보',''
    def doubt(r):
        if r[0]=='audio/mob/spirit_c2.wav':r[2]='C 연습'
    mark(doubt);step('미확인 음원이 남은 채 정식 후보 만들기',False,S,T/'t0');step('시험판 만들기',True,S,T/'test','--test');step('시험판을 정식 보관함에 넣기',False,R,'keep',T/'test',T/'store0')
    # 여기부터는 모든 출처가 확인된 상태를 복제본에서만 꾸며 연습한다
    mark(clear);git('commit','-qam','drill');step('정상 후보 만들기',True,S,T/'good');step('정상 후보 보관',True,R,'keep',T/'good',T/'store')
    good=next((T/'store').iterdir());step('배포 뒤 검사 전에 복구 시도',False,R,'restore',T/'store',T/'early')
    web=Site(T/'good');step('첫 배포 뒤 검사',True,R,'check',web.url,good)
    deny=[r[0] for r in rows('rights/deny-audio.csv')]
    forms=[lambda p:p,lambda p:p+'?v=1',lambda p:p+'?v=voice659-r2',lambda p:p.replace('/','//',1),lambda p:urllib.parse.quote(p,safe=''),lambda p:p.upper()]
    bad=[f(p) for p in deny for f in forms if web.code(f(p))!=404];note('제외 음원 주소',not bad,f'{len(deny)}개를 주소 {len(forms)}가지로 불러 404가 아닌 것 {len(bad)}개')
    # 다음 배포가 깨진 경우
    (C/'version.txt').write_text('9999\n');git('commit','-qam','drill');step('다음 후보 만들기',True,S,T/'next');step('다음 후보 보관',True,R,'keep',T/'next',T/'store')
    new=next(e for e in (T/'store').iterdir() if e!=good);(T/'next/audio/sfx/hit_flesh1.wav').unlink();(T/'next/index.html').write_text('x')
    leak=T/'next'/deny[0];leak.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(C/deny[0],leak)
    web.now=T/'next';step('깨진 배포 뒤 검사 (파일 빠짐, 내용 바뀜, 제외 음원 열림)',False,R,'check',web.url,new)
    step('이전 결과물로 복구',True,R,'restore',T/'store',T/'back');note('복구한 결과물',same(T/'good',T/'back'),'첫 배포와 모든 파일이 같음')
    web.now=T/'back';step('복구한 뒤 다시 검사',True,R,'check',web.url,good);note('복구 뒤 제외 음원',web.code(deny[0])==404,deny[0]+' 404')
    step('제외 음원이 든 폴더 보관',False,R,'keep',T/'next',T/'store2')
    # 규칙이 바뀌거나 보관본이 망가진 경우
    allow=(C/'rights/allow-audio.csv').read_bytes();dn=(C/'rights/deny-audio.csv').read_bytes();L=allow.decode('utf-8-sig').split('\r\n');x=next(l for l in L if 'bgm/town.mp3' in l);L.remove(x)
    (C/'rights/allow-audio.csv').write_text('\r\n'.join(L),encoding='utf-8-sig',newline='')
    with (C/'rights/deny-audio.csv').open('a',newline='') as f:f.write(','.join(x.split(',')[:2])+',연습\r\n')
    step('보관한 뒤에 제외된 음원이 생긴 결과물 복구',False,R,'restore',T/'store',T/'later');(C/'rights/allow-audio.csv').write_bytes(allow);(C/'rights/deny-audio.csv').write_bytes(dn)
    L=allow.decode('utf-8-sig').split('\r\n');L=[l.replace(l.split(',')[1],'0'*64) if l.startswith('audio/bgm/town.mp3,') else l for l in L]
    (C/'rights/allow-audio.csv').write_text('\r\n'.join(L),encoding='utf-8-sig',newline='')
    step('허용 경로는 같고 허용 해시만 바뀐 뒤 복구',False,R,'restore',T/'store',T/'later2');(C/'rights/allow-audio.csv').write_bytes(allow)
    # 통과했던 음원 하나의 출처가 나중에 미확인으로 바뀐 경우. 그 음원으로 만든 소리도 함께 걸려야 한다
    keepev=ev.read_bytes();mark(doubt);step('보관한 뒤 출처가 미확인으로 바뀐 결과물 복구',False,R,'restore',T/'store',T/'later3',web.url);step('미확인으로 바뀐 결과물의 배포 뒤 검사',False,R,'check',web.url,good)
    r=subprocess.run([sys.executable,'-c','import sys;sys.path.insert(0,"tools");from web_stage import held;print(" ".join(sorted(held())))'],cwd=C,capture_output=True,text=True).stdout.split()
    note('함께 막힌 파생 음원',set(r)>={'audio/mob/spirit_c2.wav','audio/mob/spirit_c1.wav','audio/sfx/hit_spirit1.wav','audio/sonmat_new/monsters/spirit_hit3.wav'} and len(r)==8,f'spirit_c2와 그것으로 만든 소리 {len(r)}개');ev.write_bytes(keepev)
    # 더 최근 결과물이 손상되면 건너뛰고 그 앞의 정상본을 찾아야 한다. new2는 빌드 번호만 다른, 더 최근의 온전한 결과물
    new2=T/'store/build-9998-newer'
    def newer(name,damage,first=True):
        shutil.copytree(good,new2);(new2/'site/version.txt').write_text('9998\n');m=json.loads((new2/'manifest.json').read_text());v=json.loads((new2/'verified.json').read_text())
        m['files']['version.txt']=hashlib.sha256(b'9998\n').hexdigest();m['made']='2999-01-01T00:00:00+00:00';m['build']='9998'
        m['digest']=v['digest']=hashlib.sha256(json.dumps(m['files'],sort_keys=True,ensure_ascii=False).encode()).hexdigest()
        (new2/'manifest.json').write_text(json.dumps(m));(new2/'verified.json').write_text(json.dumps(v));damage()
        out=T/'skip';step(name,True,R,'restore',T/'store',out,web.url);note('꺼낸 결과물',same(T/'good' if first else new2/'site',out),'앞의 정상본과 모든 파일이 같음' if first else '더 최근 결과물과 모든 파일이 같음')
        shutil.rmtree(out,ignore_errors=True);shutil.rmtree(new2)
    def cut(p):p.write_bytes(p.read_bytes()[:40])
    newer('더 최근의 온전한 결과물이 있을 때 복구',lambda:None,False)
    newer('최근 결과물의 manifest.json이 잘린 경우',lambda:cut(new2/'manifest.json'))
    newer('최근 결과물의 manifest.json이 없는 경우 (보관 중 끊김)',lambda:(new2/'manifest.json').unlink())
    newer('최근 결과물의 verified.json이 잘린 경우',lambda:cut(new2/'verified.json'))
    newer('최근 결과물의 파일이 빠진 경우',lambda:(new2/'site/index.html').unlink())
    def other():v=json.loads((new2/'verified.json').read_text());v['url']='http://127.0.0.1:1';(new2/'verified.json').write_text(json.dumps(v))
    newer('최근 결과물이 다른 주소에서 검사된 경우',other)
    half=T/'half.part';half.mkdir();step('앞선 복구가 끊겨 반쪽 폴더가 남은 경우',False,R,'restore',T/'store',T/'half');note('반쪽 폴더',half.is_dir() and not (T/'half').exists(),'지우지 않고 멈춤');half.rmdir()
    two=[subprocess.Popen([sys.executable,R,'restore',T/'store',T/'both'],cwd=C,stdout=subprocess.PIPE,stderr=subprocess.STDOUT) for _ in range(2)];code=[p.wait() for p in two]
    note('같은 곳으로 두 번을 동시에 복구',sum(c==0 for c in code)==1 and any(same(p/'site',T/'both') for p in (T/'store').iterdir()),'한쪽만 성공하고 결과물이 온전함')
    snd=C/'audio/ach/drop_rare.wav';b=snd.read_bytes();snd.write_bytes(b+b'x');step('허용 음원의 내용이 바뀐 후보',False,S,T/'n1');snd.write_bytes(b)
    (C/'audio/ach/new_x.wav').write_bytes(b+b'yy');git('add','audio/ach/new_x.wav');step('출처표에 없는 소리가 든 후보',False,S,T/'n2');git('rm','-qf','--cached','audio/ach/new_x.wav')
    with (good/'site/index.html').open('a') as f:f.write('y')
    step('보관본의 내용이 바뀐 경우 복구',False,R,'restore',T/'store',T/'n3')
    fail=[l for l in log if l[3]!='예'];print(f'연습 {len(log)}가지 가운데 {len(log)-len(fail)}가지가 기대와 같음')
    if len(sys.argv)>1:
        with open(sys.argv[1],'w',encoding='utf-8-sig',newline='') as f:csv.writer(f).writerows([['연습','기대','결과','기대와 같음','도구가 남긴 말']]+log)
finally:shutil.rmtree(T,ignore_errors=True)
sys.exit(bool(fail))
