from r7 import *
P('listen').mkdir(exist_ok=True)
for i,row in enumerate(rows,1):
 k=P(row[0]).stem[:-3];x=wavfile.read(row[0])[1].astype(float)/32768;z=ref(k);gap=np.zeros(12789)
 y=np.concatenate([gap[:2600],z,gap,x,gap])
 wavfile.write('listen/%02d-%s.wav'%(i,k),F,np.rint(y*17500/max(abs(y))).astype('<i2'))
import base64
html="""<!doctype html><html lang="ko"><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1"><title>손맛 온라인 · r7</title><style>body{background:#101c27;color:#f5e6cb;font:16px/1.55 system-ui;max-width:720px;margin:auto;padding:5%}small,p{color:#bbcbda}audio{display:block;width:100%;margin:12px 0}section{border-top:1px solid #3d5262;padding:12px 0}h2{color:#deb97f;font-size:18px}</style><h1>손맛 온라인 · r7</h1><p>먼저 볼륨을 낮춰 주세요. 각 줄은 r6 → r7 순서입니다. 같은 줄의 두 소리는 같은 배율로 키웠습니다. 다른 줄과의 크기 비교에는 사용하지 마세요.</p>"""
names='돌진① 돌진② 돌진③ 오크·쓰러짐 언데드·공격 여명 별빛 오크·공격 번개① 번개③ 회복① 회복② 서리①'.split()
for i,p in enumerate(sorted(P('listen').glob('*.wav'))):
 if i in (0,7):html+='<h2>'+('타이밍과 음색 조정' if not i else '크기만 조정')+'</h2>'
 html+=f'<section><b>{names[i]}</b>　<small>{p.stem[3:]}</small><audio controls preload="none" src="data:audio/wav;base64,{base64.b64encode(p.read_bytes()).decode()}"></audio></section>'
P('Listen.html').write_text(html+'<script>document.addEventListener("play",e=>document.querySelectorAll("audio").forEach(a=>{if(a!==e.target)a.pause()}),true)</script></html>')
