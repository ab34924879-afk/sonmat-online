#!/usr/bin/env python3
"""여명의 마을 장신구 상점 + 상점 벽·문 앞에서 바로 거래. index.html 7곳 + shop/inworld.js 교체.
사용법: python3 apply_shop_dawn_patch.py path/to/index.html
- 여명의 마을 북쪽 집 한 채(house2 자리)를 장신구 상점으로 바꾸고 세공사 윤슬을 둡니다. 간판·외관·실내는 shop/inworld.js가 자동으로 붙입니다.
- 상점 건물(벽·지붕)을 눌러도 상점으로 인식하고, 벽에 붙어 있거나 문 앞이면 들어가지 않고 바로 거래창이 열립니다(F 키도). 멀리서 누르면 예전처럼 걸어 들어갑니다.
- 앵커가 정확히 한 번 나오지 않으면 아무것도 안 바꾸고 멈춥니다. 이미 적용된 파일이면 inworld.js만 새로 복사합니다."""
import sys, os, shutil
here = os.path.dirname(os.path.abspath(__file__))
path = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
src = open(path, encoding='utf-8').read()
P = "if(DWB.potion)NPCS.push({kind:'potion',...door(DWB.potion,'potion'),name:'약초상 새벽',title:'물약 상점'});"
L = "'세공사 리엘':{g:'f',cls:'elf',eq:{a:'a_moon',h:'h_moon',g:'g_moon',b:'b_moon'}},"
E = [
 ("['house2',3*Math.PI/2,5.8]", "['jewel',3*Math.PI/2,5.8]"),
 ("kind:k=='smith'||k=='potion'?k:'house'", "kind:k=='smith'||k=='potion'||k=='jewel'?k:'house'"),
 (P, P + "\n  if(DWB.jewel)NPCS.push({kind:'acc',...door(DWB.jewel,'smith'),name:'세공사 윤슬',title:'장신구 상점'});"),
 (L, L + "\n  '세공사 윤슬':{g:'f',cls:'mage',hc:[0x2a3448,0x121826],eq:{a:'a_robe',g:'g_star',b:'b_star'}},"),
 ("}else SHOPW.enter(n.inside);return}", "}else if(SHOPW.near&&SHOPW.near(n.inside))openShop0(n);else SHOPW.enter(n.inside);return}"),
 ("if(n.inside){const dr=bldDoor(n.inside)", "if(n.inside&&window.SHOPW&&SHOPW.hits&&SHOPW.hits(n.inside,sx,sy))d=Math.min(d,6);\n  if(n.inside){const dr=bldDoor(n.inside)"),
 ("else if(c=='KeyF'){const n=nearNPC();if(n)openShop(n)}", "else if(c=='KeyF'){const n=nearNPC()||(window.SHOPW&&SHOPW.nearShop&&SHOPW.nearShop());if(n)openShop(n)}"),
]
if '세공사 윤슬' in src:
    print('index.html은 이미 적용됨')
else:
    for a, b in E:
        if src.count(a) != 1: print('앵커가 안 맞아서 아무것도 안 바꿈:', a); sys.exit(1)
    for a, b in E: src = src.replace(a, b)
    open(path, 'w', encoding='utf-8').write(src); print('index.html 적용 완료:', len(E), '곳')
dst = os.path.join(os.path.dirname(os.path.abspath(path)), 'shop'); os.makedirs(dst, exist_ok=True)
shutil.copy(os.path.join(here, 'inworld.js'), os.path.join(dst, 'inworld.js')); print('shop/inworld.js 복사 완료')
