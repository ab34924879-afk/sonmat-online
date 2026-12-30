/* 손맛 온라인 · 시험판에서 채택한 소리를 정식 게임에 연결 (fieldfx/picksnd.js, B-095)
   음원: audio/pick/ (원본 페이지에서 CC0를 확인한 녹음과 직접 합성, 출처는 audio/CREDITS.md).
   소리만 고릅니다. 판정, 피해, 공격 속도, 저장, 서버, 한꺼번에 나는 소리의 개수 제한은 건드리지 않습니다.
   파일을 아직 못 받았거나 ?pick=0 이면 예전 소리가 납니다. fieldfx/synsnd.js 뒤에 불러옵니다. */
(function(){'use strict';
const Y=window.SYNSND;if(!Y||/[?&]pick=0/.test(location.search))return;
const D='pick/',T=f=>[1,2,3].map(i=>f+i);
/* [takes, gain, spread of pitch], as chosen in the test version */
/* gold picked up went back to the game's own synthesised sound (2026-12-30, operator); audio/pick/coin_R1_1~3 are kept but not loaded */
const K={sip:[T('potion_c'),1.12,.02],worn:[['equip_c1'],1.36,.02],grass:[T('grass_c'),.135,.05],sand:[T('sand_c'),.126,.05],snow:[T('snow_c'),.132,.05],
  bash:[T('shield_hit_r1_'),.6,.03],thud:[T('player_hit_r1_'),.85,.03],bow:[T('bow_attack_r3_'),.91,.03],staff:[T('staff_attack_r2_'),.42,.03],rapid:[T('skill_rapid_r2_'),.61,.03]};
const last={};
/* no take twice in a row */
const go=(k,{smp,rnd},m=1)=>{const[f,g,s]=K[k],n=f.length;let i=Math.floor(Math.random()*n);if(n>1&&i===last[k])i=(i+1+Math.floor(Math.random()*(n-1)))%n;last[k]=i;return smp(D+f[i],{rate:rnd(1-s,1+s),v:g*m})};
const files=Y.files,step=Y.step,wire=Y.wire;
Y.PICK=K;Y.ground='';
Y.files=()=>[...files(),...Object.values(K).flatMap(a=>a[0].map(f=>D+f))];
/* paving keeps its stone step (synsnd.js); planks, floors and lava keep the old one */
Y.step=c=>step(c)||!!K[Y.ground]&&go(Y.ground,c);
/* the thud of a blow on the hero, softened by a crowd (m) as the old one was; the cry is not touched */
Y.thud=(m,c)=>go('thud',c,m);
/* the call says what happened (ns); sales, slots, healing spells and what monsters shoot keep their own sounds */
Y.wire=(FX,c)=>{wire(FX,c);const ns={potion:'sip',equip:'worn',boom:'bash'};
  for(const k in ns){const old=FX[k];FX[k]=o=>{if(!(o&&o.ns==ns[k]&&go(ns[k],c)))old(o)}}
  {const old=FX.bow;FX.bow=o=>{if(o&&o.mob||!go(o&&o.ns=='rapid'?'rapid':'bow',c))old(o)}}
  {const old=FX.swing;FX.swing=o=>{if(!(o&&o.w=='staff'&&!o.air&&go('staff',c)))old(o)}}};
})();
