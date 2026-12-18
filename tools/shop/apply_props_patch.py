#!/usr/bin/env python3
"""마을 소품(우물·가로등·모닥불) 고퀄 다시 그리기. index.html 2곳 + world/props.js 복사.
사용법: python3 apply_props_patch.py path/to/index.html
- props.js가 우물(11)·가로등(7)·모닥불(4)을 새로 그립니다. 정적인 부분은 한 번만 그려 캐시하고, 물빛·불꽃·불티만 매 프레임 그려서 폰에서도 가볍습니다.
- props.js가 없거나 실패하면 원래 그림이 그대로 나옵니다.
- 앵커가 정확히 한 번 나오지 않으면 아무것도 안 바꾸고 멈춥니다."""
import sys, os, shutil
here = os.path.dirname(os.path.abspath(__file__))
path = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
src = open(path, encoding='utf-8').read()
E = [
 ('<script src="world/lanes.js"></script>', '<script src="world/lanes.js"></script>\n<script src="world/props.js"></script>'),
 ("ctx.globalAlpha=a;const h=hash(i+2,j+9);", "ctx.globalAlpha=a;const h=hash(i+2,j+9);\n  if(window.PROPS&&PROPS.draw(ctx,o,i,j,X,Y,a,time,lights)){ctx.globalAlpha=1;return}"),
]
if 'window.PROPS' in src:
    print('index.html은 이미 적용됨')
else:
    for a, b in E:
        if src.count(a) != 1: print('앵커가 안 맞아서 아무것도 안 바꿈:', a); sys.exit(1)
    for a, b in E: src = src.replace(a, b)
    open(path, 'w', encoding='utf-8').write(src); print('index.html 적용 완료:', len(E), '곳')
dst = os.path.join(os.path.dirname(os.path.abspath(path)), 'world'); os.makedirs(dst, exist_ok=True)
shutil.copy(os.path.join(here, 'world', 'props.js'), os.path.join(dst, 'props.js')); print('world/props.js 복사 완료')
