"""Write a new, unpublished web staging directory from a full project checkout.
Use --plan TREE.json to audit a remote snapshot of [path, git blob, byte count].
"""
import sys,json,hashlib,shutil,csv
from pathlib import Path
root=Path(__file__).resolve().parents[1]
web=set('3d art chat fieldart fieldfx fonts guard guide icons legal mobart models npc policy portrait shop sprite tex tutorial ui world'.split())
flat=set('.nojekyll THIRD_PARTY_NOTICES.txt index.html manifest.webmanifest mobfx.js mobmove.js mobsize.js sw.js version.txt'.split())
retired=json.loads((root/'rights/fallback32.json').read_text())
with (root/'rights/exclude42.csv').open(encoding='utf-8-sig') as f:
    comparison={r[0] for r in list(csv.reader(f))[1:]}
excluded=set(retired)|comparison
def require(test,reason):
    if not test:raise SystemExit(reason)
def include(p):
    if p.startswith('audio/'):
        return p in ('audio/CREDITS.md','audio/FILES659.csv') or (p.endswith(('.wav','.mp3')) and p not in excluded)
    return p in flat or p.split('/')[0] in web
if len(sys.argv)==3 and sys.argv[1]=='--plan':
    paths={p for p,h,size in json.loads(Path(sys.argv[2]).read_text())}
    out=None
elif len(sys.argv)==2:
    import subprocess
    paths=set(subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().split('\0'))-{''}
    out=Path(sys.argv[1]).resolve()
    require(not out.exists(),'Specify a fresh destination')
else:raise SystemExit('python3 tools/web-stage.py NEW_DIRECTORY')
chosen={p for p in paths if include(p)}
with (root/'rights/runtime-audio.csv').open(encoding='utf-8-sig') as f:ledger=list(csv.reader(f))[1:]
require(len(comparison)==42 and len(retired)==39 and len(excluded)==81,'Archive list mismatch')
require(excluded<=paths and not excluded&chosen,'Preserve originals outside the release')
with (root/'audio/FILES659.csv').open(encoding='utf-8-sig') as f:
    public={r[0]:r[1] for r in list(csv.reader(f))[1:]}
require(public=={r[0]:r[-1] for r in ledger if r[0] not in excluded},'Incorrect public credits')
require({'audio/FILES659.csv','legal/SongMyung-OFL.txt','legal/Cinzel-OFL.txt'}<=chosen,'Missing notices')
require({r[0] for r in ledger if r[1]!='기본 검사 밖'}<=chosen,'Missing active file')
require(set(retired.values())<=chosen and not chosen.intersection(retired),'Unsafe fallback')
require(flat<=chosen and 'policy/credits.html' in chosen,'Missing web resources')
require({r[0] for r in ledger}-excluded=={p for p in chosen if p.endswith(('.wav','.mp3'))},'Unknown audio file')
if out is None:print(json.dumps(sorted(chosen)))
else:
    for p,*_,digest in ledger:
        if p in chosen:require(hashlib.sha256((root/p).read_bytes()).hexdigest()==digest,p)
    for p in chosen:
        require((root/p).resolve().is_relative_to(root) and not (root/p).is_symlink(),p)
    out.mkdir(parents=True)
    for p in sorted(chosen):
        dest=out/p
        dest.parent.mkdir(parents=True,exist_ok=True)
        src=p
        shutil.copy2(root/src,dest)
    print(len(chosen),'files. Prepared offline only.')
