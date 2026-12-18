#!/usr/bin/env python3
"""마을 경비병 새 그림: 마을마다 다른 모습(솔빛·바람항·서리성·잿불). index.html 4곳 + guard/guards.js 복사.
사용법: python3 apply_guard_patch.py path/to/index.html
- 앵커가 정확히 한 번 나오지 않으면 아무것도 안 바꾸고 멈춥니다. 이미 적용된 파일이면 guards.js만 새로 복사합니다.
- guards.js가 없으면 예전 경비병 그림이 그대로 나옵니다."""
import sys, os, shutil
here = os.path.dirname(os.path.abspath(__file__))
path = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
src = open(path, encoding='utf-8').read()
TAG = '<script src="guard/guards.js"></script>'
E = [
 ("}else if(kd=='guard'){", "}else if(kd=='guard'&&window.GUARDART&&GUARDART.draw(ctx,n,br,time)){\n  }else if(kd=='guard'){"),
 ("drawNPC({x:m.x+lx,y:m.y-lx,look:'guard',kind:'talk'})", "drawNPC({x:m.x+lx,y:m.y-lx,look:'guard',kind:'talk',face:m.face})"),
 ("if(window.SHOPW)SHOPW.init(", "if(window.GUARDART)GUARDART.setTowns([{x:C,y:C,r:VR,st:'sol'},{x:HV.x,y:HV.y,r:HVR,st:'port'},{x:IKV.x,y:IKV.y,r:IKVR,st:'frost'},{x:IVC.x,y:IVC.y,r:IVR,st:'ember'}]);\nif(window.SHOPW)SHOPW.init("),
]
if 'GUARDART' in src:
    print('index.html은 이미 적용됨')
else:
    for a, b in E:
        if src.count(a) != 1: print('앵커가 안 맞아서 아무것도 안 바꿈:', a); sys.exit(1)
    if '</head>' not in src: print('</head>가 없음'); sys.exit(1)
    for a, b in E: src = src.replace(a, b)
    src = src.replace('</head>', TAG + '\n</head>', 1)
    open(path, 'w', encoding='utf-8').write(src); print('index.html 적용 완료: 4곳')
dst = os.path.join(os.path.dirname(os.path.abspath(path)), 'guard'); os.makedirs(dst, exist_ok=True)
shutil.copy(os.path.join(here, 'guard', 'guards.js'), os.path.join(dst, 'guards.js')); print('guard/guards.js 복사 완료')
