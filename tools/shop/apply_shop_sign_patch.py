#!/usr/bin/env python3
"""상점 간판과 가게 앞 꾸밈: 상점마다 다른 간판 마크(무기·물약·스킬·장신구), 문 위 차양·문 등불·돌계단·가게별 소품. index.html 2곳 + shop/inworld.js 교체.
사용법: python3 apply_shop_sign_patch.py path/to/index.html
- 간판 그림(SHOPSIGN)은 shop/inworld.js 안에 있어서, 이 스크립트가 index.html 옆 shop/ 폴더에 새 inworld.js를 복사합니다.
- 앵커가 정확히 한 번 나오지 않으면 아무것도 안 바꾸고 멈춥니다. 이미 적용된 파일이면 inworld.js만 새로 복사합니다."""
import sys, os, shutil
here = os.path.dirname(os.path.abspath(__file__))
path = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
src = open(path, encoding='utf-8').read()
A = "if(kind!='house'){g.strokeStyle='#2a1c12';"
B = "if(kind!='house'&&window.SHOPSIGN)SHOPSIGN(g,kind,sx,sy,K.door=='R');else if(kind!='house'){g.strokeStyle='#2a1c12';"
C = "g.fillStyle='#e9dcc0';g.fillRect(sx-1.6,sy-3,3.2,4)}}"
D = C + "\n    if(kind!='house'&&window.SHOPDECO)SHOPDECO(g,kind,K.door=='R',hw,hh,h);"
if 'shop/inworld.js' not in src:
    print('shop/inworld.js를 불러오는 줄이 없음: 먼저 apply_shop_walkin_patch.py 적용 필요'); sys.exit(1)
todo = []
if 'SHOPSIGN' not in src:
    if src.count(A) != 1: print('앵커가 안 맞아서 아무것도 안 바꿈:', A); sys.exit(1)
    todo.append((A, B))
if 'SHOPDECO' not in src:
    if src.count(C) != 1: print('앵커가 안 맞아서 아무것도 안 바꿈:', C); sys.exit(1)
    todo.append((C, D))
for a, b in todo: src = src.replace(a, b)
if todo: open(path, 'w', encoding='utf-8').write(src); print('index.html 적용 완료:', len(todo), '곳')
else: print('index.html은 이미 적용됨')
dst = os.path.join(os.path.dirname(os.path.abspath(path)), 'shop'); os.makedirs(dst, exist_ok=True)
shutil.copy(os.path.join(here, 'inworld.js'), os.path.join(dst, 'inworld.js')); print('shop/inworld.js 복사 완료')
