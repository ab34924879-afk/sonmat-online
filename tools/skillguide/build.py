# 스킬 설명서 만들기: skills.json(이름·레벨·설명)만 고치고 다시 돌리면 guide/skills/index.html이 새로 나옵니다.
# 이미지는 shoot.js로 실제 게임 화면을 찍어 guide/skills/img/<직업>-<스킬>.webp, 아이콘은 icon/<직업>-<스킬>.svg
import json,os
H=os.path.dirname(os.path.abspath(__file__));O=os.path.join(H,'../../guide/skills')
D=json.load(open(os.path.join(H,'skills.json'),encoding='utf8'))
LV2=30 # 2차 전직 레벨이 바뀌면 여기만 고침
KIND={'한 마리':'one','여러 마리':'many','강화':'buff','회복':'heal'}
def card(s,first):
    k,n,lv,kind,mp,cd,txt,img=s;lv=f'레벨 {LV2} 전직' if lv=='2차 전직' else lv
    return f'''<li class="sk"><img class="shot" src="img/{img}.webp" width="1080" height="720" alt="{n} 사용 장면"{'' if first else ' loading="lazy"'} decoding="async">
<div class="tx"><h4><img src="icon/{img}.svg" width="44" height="44" alt="">{n}</h4><p class="meta"><b class="{KIND[kind]}">{kind}</b><span>{lv}</span></p><p>{txt}</p><p class="cost"><span>마나 {mp}</span><span>{('다시 쓰기 '+cd) if cd else '5분 동안 유지'}</span></p></div></li>'''
tabs=''.join(f'<a href="#{c["id"]}" role="tab" aria-controls="{c["id"]}" id="t-{c["id"]}"><img src="img/face-{c["hero"]}.webp" alt="" width="64" height="64"><b>{c["name"]}</b><small>{c["job"]}</small></a>' for c in D)
sec=''
for c in D:
    g=''
    for i,x in enumerate(c['groups']):
        h=f'<h3>{x["t"]}'+(f' <small>{x["s"]}</small>' if x['s'] else '')+'</h3>'
        if i==1:g+=f'<p class="pick">레벨 {LV2}에 아래 두 길 가운데 하나를 골라요. 한 번 고르면 바꿀 수 없어요.</p>'
        b=h+'<ul>'+''.join(card(s,i==0 and j<4) for j,s in enumerate(x['k']))+'</ul>'
        g+=b if i==0 else ('<div class="two">' if i==1 else '')+'<div>'+b+'</div>'+('</div>' if i==2 else '')
    sec+=f'<section id="{c["id"]}" role="tabpanel" aria-labelledby="t-{c["id"]}"><h2>{c["job"]}</h2><p class="lead">{c["line"]}</p>{g}</section>\n'
t=open(os.path.join(H,'page.html'),encoding='utf8').read().replace('{{TABS}}',tabs).replace('{{SECTIONS}}',sec)
open(os.path.join(O,'index.html'),'w',encoding='utf8').write(t);print(sum(len(g['k']) for c in D for g in c['groups']),'skills')
