from render6 import *
groups=['undead_d2','stone_c','orc_r2','orc_fall','buff_on','sp_thunder','sp_frost','sp_heal','skill_strike','sp_charge','sp_farrow','sp_spring','dagger_hit','staff_hit']
for i,g in enumerate(groups,1):
 clips=[]
 for r in rows:
  if not P(r[0]).stem.startswith(g):continue
  x=wavfile.read(r[0])[1].astype(float)
  clips.extend([x,np.zeros(12200)])
 if len(clips)==2:clips=clips*2
 a=np.concatenate(clips);wavfile.write('listen/%02d.wav'%i,F,np.rint(a/max(abs(a))*17000).astype('<i2'))
import base64
names='언데드 돌바닥 오크_타격 오크_쓰러짐 버프 번개 서리 회복 강타 돌진 불화살 생명의_샘 단검 지팡이'.split()
page='''<!doctype html><html lang="ko"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>손맛 온라인 · r6</title><style>body{background:#111a23;color:#f2e6ce;font:16px/1.6 system-ui;max-width:720px;margin:auto;padding:5%}section{border-top:1px solid #354458;padding:14px 0}audio{width:100%;margin-top:8px}small{color:#aebfd1}h2{color:#e8bc7d;font-size:19px}</style><h1>손맛 온라인 · 사운드 r6</h1><p>볼륨을 낮추고 시작하세요. 같은 줄은 동일한 배율로 키웠습니다. 다른 줄끼리의 크기는 게임과 다릅니다. 한 파일인 줄은 두 번 재생됩니다.</p>'''
for i,(g,n) in enumerate(zip(groups,names),1):
 if i in (1,6,13):page+='<h2>'+{1:'대체 후보 9개',6:'스킬 후보 21개',13:'추가 비교 6개'}[i]+'</h2>'
 a=base64.b64encode(P('listen/%02d.wav'%i).read_bytes()).decode()
 labels=' → '.join(P(r[0]).stem[:-3] for r in rows if P(r[0]).stem.startswith(g))
 page+=f'<section><b>{i:02}　{n.replace("_"," ")}</b><br><small>{labels}</small><audio controls preload="none" src="data:audio/wav;base64,{a}"></audio></section>'
P('Listen.html').write_text(page+'<script>document.addEventListener("play",e=>document.querySelectorAll("audio").forEach(a=>{if(a!==e.target)a.pause()}),true)</script></html>')
