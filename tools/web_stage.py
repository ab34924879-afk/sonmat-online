"""배포 후보 폴더를 만든다. 실제 배포는 하지 않는다.
python3 tools/web-stage.py NEW_DIRECTORY
소리는 rights/allow-audio.csv에 전체 경로와 SHA-256이 모두 맞는 파일만 들어간다. 이름이 같아도 경로가 다르면 다른 파일이다.
목록에 없는 새 소리, 내용이 바뀐 소리, 제외 목록과 겹치는 소리가 하나라도 있으면 폴더를 만들지 않고 멈춘다."""
import sys,hashlib,shutil,csv,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
web=set('3d art chat fieldart fieldfx fonts guard guide icons legal mobart models npc policy portrait shop sprite tex tutorial ui world'.split())
flat=set('.nojekyll THIRD_PARTY_NOTICES.txt index.html manifest.webmanifest mobfx.js mobmove.js mobsize.js sw.js version.txt'.split())
SOUND=('.wav','.mp3','.ogg','.m4a','.aac','.flac','.opus','.webm')
notes={'audio/CREDITS.md','audio/FILES659.csv'}
def require(test,reason):
    if not test:raise SystemExit('중단: '+reason)
def rows(p):
    with (root/p).open(encoding='utf-8-sig') as f:return list(csv.reader(f))[1:]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rules():
    """허용(경로와 해시), 제외 경로, 제외 해시"""
    a=rows('rights/allow-audio.csv');d=rows('rights/deny-audio.csv')
    allow={r[0]:r[1] for r in a};paths={r[0] for r in d};hashes={r[1] for r in d}
    require(len(allow)==len(a) and len(paths)==len(d),'목록에 같은 경로가 두 번 있음')
    require(not set(allow)&paths,'허용과 제외에 함께 있는 경로')
    # 같은 소리가 다른 이름으로 다시 들어오는 것도 막는다
    require(not set(allow.values())&hashes,'제외한 소리와 내용이 같은 허용 파일')
    require(all(len(r)==6 and r[2] and r[3] and r[5] for r in a),'종류, 제작자, 이용 조건이 빈 허용 파일')
    require(all(r[4].startswith('https://') for r in a if r[2].startswith('CC0')),'출처 주소가 없는 CC0 파일')
    return allow,paths,hashes
def main(out):
    require(not out.exists(),'새 폴더를 지정하세요')
    allow,paths,hashes=rules()
    tracked=set(subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().split('\0'))-{''}
    sounds={p for p in tracked if p.startswith('audio/') and p.lower().endswith(SOUND)}
    require(sounds==set(allow)|paths,'목록에 없는 소리 또는 없는 파일 '+str(sorted(sounds^(set(allow)|paths))[:5]))
    chosen={p for p in tracked if p in flat or p in notes or p in allow or p.split('/')[0] in web}
    require(not [p for p in chosen if p.lower().endswith(SOUND) and p not in allow],'audio 폴더 밖의 소리 파일')
    require(flat|notes|{'policy/credits.html','legal/SongMyung-OFL.txt','legal/Cinzel-OFL.txt'}<=chosen,'필수 파일 없음')
    for p in chosen:require((root/p).resolve().is_relative_to(root) and not (root/p).is_symlink(),'링크 파일 '+p)
    for p,h in allow.items():require(sha(root/p)==h,'해시가 다름 '+p)
    public={r[0]:r[1] for r in rows('audio/FILES659.csv')}
    require(public==allow,'공개 출처표가 허용 목록과 다름')
    active={r[0] for r in rows('rights/runtime-audio.csv') if r[1]!='기본 검사 밖'}
    require(active<=set(allow),'게임이 부르는 소리가 허용 목록에 없음 '+str(sorted(active-set(allow))[:5]))
    out.mkdir(parents=True)
    for p in sorted(chosen):
        q=out/p;q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/p,q)
    print(len(chosen),'개 파일, 소리',len(allow),'개. 로컬 폴더만 만들었습니다.')
if __name__=='__main__':
    require(len(sys.argv)==2,'python3 tools/web-stage.py NEW_DIRECTORY')
    main(Path(sys.argv[1]).resolve())
