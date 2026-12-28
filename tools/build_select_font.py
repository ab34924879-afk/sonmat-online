#!/usr/bin/env python3
"""캐릭터 선택창 명조 글꼴 (Noto Serif KR 700, SIL OFL 1.1) 을 상용 한글 2,350자로 추려 다섯 조각으로 나눔.
   첫 조각은 게임 안에서 자주 쓰는 글자와 영문, 숫자. 나머지는 드문 글자가 이름에 있을 때만 브라우저가 내려받음 (unicode-range).
   쓰는 법: tools/build_select_font.py <NotoSerifKR[wght].ttf 를 700으로 고정한 파일>. fonts/serif700-*.woff2 와 ui/entry4-font.css 를 만듦"""
import re,sys,collections
from concurrent.futures import ProcessPoolExecutor
from fontTools import subset
SRC=sys.argv[1]
KS=[bytes([a,b]).decode('euc-kr') for a in range(0xb0,0xc9) for b in range(0xa1,0xff)]
C=collections.Counter(re.findall('[가-힣]',open('index.html',encoding='utf-8').read()))
R=sorted(KS,key=lambda c:(-C[c],c));P=[''.join(chr(i) for i in range(32,127))+'·…×'+''.join(R[:520])]+[''.join(sorted(R[i:i+458])) for i in range(520,2350,458)]
def one(a):
    i,t=a;o=subset.Options();o.flavor='woff2';o.layout_features=['kern'];o.hinting=False;f=subset.load_font(SRC,o);s=subset.Subsetter(o);s.populate(text=t);s.subset(f);subset.save_font(f,f'fonts/serif700-{i}.woff2',o)
def rng(t):
    n=sorted(map(ord,t));o=[]
    for c in n:
        if o and o[-1][1]==c-1:o[-1][1]=c
        else:o.append([c,c])
    return','.join(f'U+{a:X}' if a==b else f'U+{a:X}-{b:X}' for a,b in o)
if __name__=='__main__':
    with ProcessPoolExecutor(4) as x:list(x.map(one,enumerate(P)))
    open('ui/entry4-font.css','w').write('/* tools/build_select_font.py 가 만듦. Noto Serif KR 700 (SIL OFL 1.1, fonts/notoserif-OFL.md) */\n'+'\n'.join(f"@font-face{{font-family:'SonmatSerif';font-weight:700;font-display:swap;src:url(../fonts/serif700-{i}.woff2?v=1) format('woff2');unicode-range:{rng(t)}}}" for i,t in enumerate(P))+'\n')
