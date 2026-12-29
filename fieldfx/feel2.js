/* 손맛 온라인 · 타격감·움직임 2차 다듬기 (fieldfx/feel2.js, b566 최종 승인, 기본 켜짐)
   새 그림·새 소리 파일 없이, 이미 있는 그림을 언제 보여 줄지와 이미 있는 소리의 높이·크기만 바꿉니다.
   데미지·명중·공격 간격·사거리·이동·충돌·저장은 전혀 건드리지 않습니다. 판정은 예전과 같은 순간에 일어납니다.
   끄기: ?feel=0 (예전 방식). 글자를 골라서 일부만 켜기: ?feel=twsde
     t  몬스터 공격 그림의 때리는 장면을 실제로 맞는 순간에 맞춤. 때리기 직전에 준비 동작이 먼저 보이고, 큰 몬스터일수록 길게 보임
     w  무기별 피격 표현: 단검은 짧고 가볍게, 세검은 가늘고 곧게, 양손검은 짧게 멈칫한 뒤 묵직하게. 한손검·활·지팡이·마법은 승인된 그대로
     s  맞는 소리: 몬스터 크기와 무기에 따라 높낮이를 다르게, 한꺼번에 여럿이 맞거나 때릴 때 겹치는 소리는 작게
     d  쓰러지는 무게감: 작은 몬스터는 가볍게, 큰 몬스터는 천천히 쓰러지고 바닥에 닿을 때 먼지
     e  쏜 몬스터가 먼저 죽으면 남은 화살·마법탄(원래 데미지 없음)이 바로 옅어지며 사라짐 */
(function(){'use strict';
const KEYS='twsde',q=(/[?&]feel=([a-z0-9]+)/.exec(location.search)||[])[1]||'1';
const F={t:0,w:0,s:0,d:0,e:0,KEYS};
F.set=v=>{v=v==='1'?KEYS:String(v||'');for(const k of KEYS)F[k]=v.includes(k)?1:0;return F.str()};
F.str=()=>[...KEYS].filter(k=>F[k]).join('');
F.set(q);

/* the frame (0..5) of each painted attack sheet on which the blow lands or the shot leaves, read off the sheets by eye. Not listed: 4 */
const STRIKE={};
for(const[f,l]of[[3,'boar bslime slime lslime fcguard fcsham fcward fimp fraid ggrd ghoul gwolf gwraith iboar ighoul iknight iwwolf mummy salam cgolem skel spider thornw fwolf warden wwolf wwspear zombie zombie2 bandit'],
  [5,'ashm banshee2 bogel bogm dknight2 fspirit ghoul2 gsham gskel igolem orcl sworm']])for(const t of l.split(' '))STRIKE[t]=f;
F.strike=t=>STRIKE[t]||4;
/* how long the raised pose shows before a plain blow (s), by height on screen; never more than half the monster's own attack interval */
const windT=(h,cd)=>Math.min(h<34?.2:h<60?.26:h<84?.34:.42,cd*.5);
const REC=.36,HIT=.15;/* the landed frame holds .15 s, the rest of the sheet plays out by .36 s */
const after=(S,p)=>p<HIT?S:Math.min(5,S+1+Math.floor((p-HIT)/(REC-HIT)*(5-S)));
/* which attack frame monster m shows now: 0..5, or -1 for none (idle or walk). h: height on screen, mv: it is walking this moment.
   m._wu is stamped by the game while the monster stands in reach waiting for its next blow, so the raise is shown only when a blow is really coming */
F.frame=function(m,time,h,mv){const S=STRIKE[m.type]||4,a=m.act;
  if(a&&a.wind>0){
    if(a.t<a.wind){m._wd=a.k==='charge'?0:1;return Math.min(S-1,Math.floor(a.t/a.wind*1.3*S))}
    if(a.k==='charge')return-1;if(a.k==='leap')return S-1}
  if(m._wd){m._wd=0;if(m.st==='chase')m._rl=time}
  if(m._rl!=null){const r=time-m._rl;if(r>=0&&r<REC&&!(mv&&r>HIT))return after(S,r);m._rl=null}
  if(m.ak>0){const p=(1-m.ak)*.5;if(p<REC&&!(mv&&p>HIT)){/* no raise was seen (it struck the moment it arrived): one short look at the raised pose first */
      if(p<.04&&!(time-m._ws<.2))return S-1;return after(S,p)}return-1}
  /* R31 trial (?r31flow=1, world/space.js near31): a walker about to reach the hero with its blow ready lifts its weapon on the last steps */
  if(m.st==='chase'&&m._wa!=null&&!(m.cd>.3)&&window.SPACE&&SPACE.now()-m._wa<.05){m._ws=time;return Math.max(1,Math.min(S-1,Math.floor((1-Math.min(1,m._wl))*1.35*S)))}
  if(m.st==='chase'&&time-m._wu<.14){const W=windT(h,m.t.cd*(m.enr?.7:1));if(m.cd<=W){m._ws=time;return Math.max(0,Math.min(S-1,Math.floor((1-m.cd/W)*1.35*S)))}}
  return-1};

/* the weapon in hand, for the hit look and sound: 'dagger', 'rapier', 'two' or '' (unchanged) */
F.wp=it=>!it||it.kind!=='sword'?'':it.dagger?'dagger':it.hands===2?'two':/세검/.test(it.name)?'rapier':'';
/* playback rate of a struck or dying monster by its height on screen: small ones higher, big ones lower */
F.rate=h=>!h?1:h<=26?1.12:h<=36?1.05:h<60?1:h<84?.94:.88;
/* how much longer a body takes to fall (1 = 0.6 s) */
F.fall=(h,boss)=>boss?1.6:h<34?.9:h<60?1:h<84?1.2:1.4;
window.FEEL2=F;
})();
