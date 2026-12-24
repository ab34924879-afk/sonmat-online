#!/usr/bin/env python3
"""폰 시험 페이지(index.html 안의 iframe에서 game.html을 돌리는 페이지)가 가로 전체 화면에서 노치 옆까지 채우게 한다.

    python3 tools/testpage_safearea.py <페이지 폴더>

페이지를 올리기 직전, 올릴 파일이 모인 폴더에 한 번 돌린다. 여러 번 돌려도 된다. 하는 일:
  1. index.html: viewport-fit=cover를 넣고, 노치 여백을 재서 안쪽 게임 화면에 알려 준다.
  2. game.html과 css, js: env(safe-area-inset-*)를 바깥에서 받은 값(--sa-*)으로 바꾼다.
     브라우저는 전체 화면이 된 바깥 페이지에만 여백을 알려 주고 iframe 안에는 알려 주지 않는다.
실제 게임(index.html)에는 이 처리가 필요 없다. 바꾼 파일 이름을 출력한다.
"""
import re, sys, pathlib

OUT = '''<style>body{padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)}#stage>:not(#fr):not(#turn){margin-left:env(safe-area-inset-left,0px);margin-right:env(safe-area-inset-right,0px)}
#saL,#saR{position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) 0 0 env(safe-area-inset-left,0px)}#saR{padding:0 env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) 0}</style>
<div id="saL"></div><div id="saR"></div>
<script>/* 노치 여백을 재서 안쪽 게임 화면에 알려 준다 (tools/testpage_safearea.py) */
{const L=document.getElementById('saL'),R=document.getElementById('saR'),px=(e,k)=>parseFloat(getComputedStyle(e)['padding'+k])||0;
const send=()=>{for(const f of document.querySelectorAll('iframe')){const b=f.getBoundingClientRect(),m=(a,d)=>Math.max(0,Math.round(a-d));
 f.contentWindow&&f.contentWindow.postMessage({sa:{top:m(px(L,'Top'),b.top),left:m(px(L,'Left'),b.left),right:m(px(R,'Right'),innerWidth-b.right),bottom:m(px(R,'Bottom'),innerHeight-b.bottom)}},'*')}};
const late=()=>{setTimeout(send,150);setTimeout(send,600)};
const ro=new ResizeObserver(send);for(const e of[L,R])ro.observe(e,{box:'border-box'});
document.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')send()},true);
for(const k of['resize','orientationchange'])addEventListener(k,late);document.addEventListener('fullscreenchange',late);screen.orientation?.addEventListener?.('change',late)}
</script>
'''
IN = '''<script>/* 바깥 페이지가 알려 준 노치 여백을 받는다 (tools/testpage_safearea.py) */
addEventListener('message',e=>{if(e.source!==parent||!e.data||!e.data.sa)return;for(const k of['top','right','bottom','left'])document.documentElement.style.setProperty('--sa-'+k,(+e.data.sa[k]||0)+'px');dispatchEvent(new Event('resize'))})</script>'''


def main(root):
    root = pathlib.Path(root)
    done = []

    def put(f, s):
        f.write_bytes(s.encode('utf-8'))
        done.append(str(f.relative_to(root)))

    f = root / 'index.html'
    s = f.read_bytes().decode('utf-8')
    if 'viewport-fit=cover' not in s:
        s, n = re.subn(r'(<meta name="viewport" content="[^"]*)"', r'\1,viewport-fit=cover"', s, count=1)
        assert n == 1, 'index.html에 viewport가 없음'
        i = s.rindex('</body>')
        put(f, s[:i] + OUT + s[i:])
    f = root / 'game.html'
    g = f.read_bytes().decode('utf-8')
    if "'--sa-'+k" not in g:
        assert g.count('<head>') >= 1, 'game.html에 <head>가 없음'
        f.write_bytes(g.replace('<head>', '<head>' + IN, 1).encode('utf-8'))
        done.append('game.html')
    for f in sorted(root.rglob('*')):
        if f.suffix not in ('.html', '.css', '.js') or f == root / 'index.html' or re.match(r'pa?c?k\d+\.js$', f.name):
            continue
        s = f.read_bytes().decode('utf-8')
        t = re.sub(r'env\(safe-area-inset-(top|right|bottom|left)(?:,\s*0(?:px)?)?\)', r'var(--sa-\1,0px)', s)
        if t != s:
            put(f, t)
    print('\n'.join(sorted(set(done))) or '이미 처리된 페이지')


if __name__ == '__main__':
    main(sys.argv[1])
