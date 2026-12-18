#!/usr/bin/env python3
"""길 정리(필드 끼임·외길)와 솔빛 마을 정원. index.html 4곳(솔빛 마을 반지름 12.5→10.5 포함) + world/lanes.js 복사 + shop/inworld.js 교체.
사용법: python3 apply_lanes_patch.py path/to/index.html
- 앵커가 정확히 한 번 나오지 않으면 아무것도 안 바꾸고 멈춥니다. 이미 적용된 파일이면 js만 새로 복사합니다.
- lanes.js가 없으면 예전 그대로입니다."""
import sys, os, shutil
here = os.path.dirname(os.path.abspath(__file__))
path = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
src = open(path, encoding='utf-8').read()
TAG = '<script src="world/lanes.js"></script>'
A = "if(window.SHOPW)SHOPW.init("
V = "const VR=12.5;"  # 솔빛 마을을 아담하게: 반지름 12.5 -> 10.5 (울타리·문·경비병·안전지대가 모두 이 값을 따름)
B = "  }for(const n of NPCS)if(!n.inside)list.push({d:n.x+n.y,k:4,e:n});"
if 'window.LANES' in src:
    print('index.html은 이미 적용됨')
else:
    for a in (A, B, V, '</head>'):
        if src.count(a) != 1: print('앵커가 안 맞아서 아무것도 안 바꿈:', a); sys.exit(1)
    i = src.index(A); e = src.index('\n', i)
    src = src[:e] + "\nif(window.LANES)LANES.fix({N,O,T,id,solid,free,iso,P:()=>P,C,VR,GR,DIRT,STONE,mobs,NPCS});" + src[e:]
    src = src.replace(B, "  }if(window.LANES)LANES.push(list,visR(360,480,220));for(const n of NPCS)if(!n.inside)list.push({d:n.x+n.y,k:4,e:n});")
    src = src.replace(V, 'const VR=10.5;')
    src = src.replace('</head>', TAG + '\n</head>', 1)
    open(path, 'w', encoding='utf-8').write(src); print('index.html 적용 완료: 4곳')
base = os.path.dirname(os.path.abspath(path))
for sub, f in (('world', 'lanes.js'), ('shop', 'inworld.js')):
    os.makedirs(os.path.join(base, sub), exist_ok=True)
    shutil.copy(os.path.join(here, sub if sub == 'world' else '.', f), os.path.join(base, sub, f)); print(sub + '/' + f, '복사 완료')
