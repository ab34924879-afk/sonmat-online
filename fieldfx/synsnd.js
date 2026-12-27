/* 손맛 온라인 · 직접 합성한 새 소리 30개를 게임에 연결 (fieldfx/synsnd.js, B-095, 2026-12-28 운영자 청취 통과)
   음원: audio/syn/ (외부 녹음과 AI 생성 없이 코드로 합성, 제작 기록은 audio/CREDITS.md).
   소리만 고릅니다. 판정, 피해, 공격 속도, 저장, 서버, 한꺼번에 나는 소리의 개수 제한은 건드리지 않습니다.
   파일을 아직 못 받았거나 ?syn=0 이면 예전 소리가 납니다. 언데드 공격 2번은 fieldfx/mobatk.js가 부르며 항상 새 파일입니다. */
(function(){'use strict';
const on=!/[?&]syn=0/.test(location.search),D='syn/',dB=x=>Math.pow(10,x/20);
/* [takes, gain, spread of pitch]. Each gain was measured in the game's own chain against the sound it stands in for */
const SK={farrow:[['sp_farrow_1','sp_farrow_2','sp_farrow_3'],5*dB(-.5),.06],charge:[['sp_charge_1','sp_charge_2','sp_charge_3'],[8*dB(-2),8*dB(-2.5),8*dB(-2.3)],0],thunder:[['sp_thunder_1','sp_thunder_2','sp_thunder_3'],7.2*dB(-1.1),.05],
  heal:[['sp_heal_1','sp_heal_2','sp_heal_3'],10*dB(-.8),0],spring:[['sp_spring_1','sp_spring_2','sp_spring_3'],8,0],frost:[['sp_frost_1','sp_frost_2','sp_frost_3'],1.1,.03],strike:[['skill_strike_1','skill_strike_2','skill_strike_3'],1.9*dB(-.6),.04],
  dawn:[['buff_on_r2_1'],.53,.015],star:[['buff_on_r2_3'],.57,.015],step:[['stone_c1','stone_c2','stone_c3'],.151,.05],orcAtk:[['orc_r2_2','orc_r2_3'],1.2,0],orcDie:[['orc_fall_r3'],1.35*dB(1.1),.05]};
const last={};
/* no take twice in a row */
const take=k=>{const n=SK[k][0].length;let i=Math.floor(Math.random()*n);if(n>1&&i===last[k])i=(i+1+Math.floor(Math.random()*(n-1)))%n;return last[k]=i};
/* k: which sound, m: a factor on its gain, rate: its pitch when the caller has one */
const go=(k,{smp,rnd},m=1,rate)=>{if(!on)return false;const[f,g,s]=SK[k],i=take(k);return smp(D+f[i],{rate:rate||(s?rnd(1-s,1+s):1),v:(g[i]||g)*m})};
const Y={on,SK,paved:false};
Y.files=()=>on?Object.values(SK).flatMap(a=>a[0].map(f=>D+f)):[];
/* the stone floor under the hero's own foot; every other ground keeps its footstep */
Y.step=c=>Y.paved&&go('step',c);
/* the body of the plain orc falling; the orc warrior and chief keep theirs */
Y.die=(o,c)=>o.type=='orc'&&go('orcDie',c);
/* the skills share old sounds with others, so the ones that have a new sound say which they are (ns) */
Y.wire=(FX,c)=>{if(!on)return;const own={spFarrow:'farrow',spHeal:'heal'};
  for(const k of['spFarrow','spHeal','spCharge','spThunder','boom','zap','buffOn']){const old=FX[k];FX[k]=o=>{const id=o&&o.mob?'':o&&o.ns||own[k];if(!(id&&SK[id]&&go(id,c)))old(o)}}};
if(on&&window.MATK){const at=MATK.attack;
  /* the plain orc's swing: same moment, same softening in a crowd, same limits */
  MATK.attack=(o,c)=>at(o,o&&o.mob&&o.mob.type=='orc'&&!o.mob.t.ranged?{...c,smp:(f,a)=>go('orcAtk',c,a.v/dB(MATK.GAIN[f]||0)/.75,a.rate)||c.smp(f,a)}:c)}
window.SYNSND=Y;
})();
