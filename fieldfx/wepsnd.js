/* 손맛 온라인 · 무기 휘두르는 소리와 늑대 비명 (fieldfx/wepsnd.js, B-095, b585 운영자가 듣고 고름, 기본 켜짐)
   CC0 실제 녹음(audio/wep/, 출처는 audio/CREDITS.md). 소리만 바꾸고 전투 판정·피해·공격 속도·저장·서버는 건드리지 않습니다.
   파일을 아직 못 받았거나 ?wep=0 이면 예전 소리가 납니다. 승인된 타격음(hit_*)은 그대로입니다. */
(function(){'use strict';
const on=!/[?&]wep=0/.test(location.search);
/* chosen set per swing (b = air with a light touch of blade or wood, a = air only) and its loudness step in dB, matched to the old sounds in a phone speaker's band */
const SET={spin:'a',miss:'a'},DB={side:-15.3,back:-16.5,over:-14.6,thrust:-16.4,dagger:-17.1,two:-16.1,staff:-15.5,spin:-16.3,miss:-18.0},OF={'':'side',rapier:'thrust'};
const WOLF=new Set('thornw gwolf dwolf ashh fhound fwolf wwolf wwarch wwspear iwwolf'.split(' '));
const last={},take=k=>{let i=1+Math.floor(Math.random()*3);if(i==last[k])i=i%3+1;return last[k]=i};/* no take twice in a row */
const W={on};
W.files=()=>on?[...Object.keys(DB).map(k=>k+'_'+(SET[k]||'b')),'wolf_c'].flatMap(n=>[1,2,3].map(i=>'wep/'+n+i)):[];
/* w: '', back, over, thrust, dagger, rapier, two, staff, spin, miss. True when it played */
W.swing=(w,{smp,rnd})=>{if(!on)return false;const k=OF[w]||w;if(!(k in DB))return false;return smp('wep/'+k+'_'+(SET[k]||'b')+take(k),{rate:(w=='rapier'?1.14:1)*rnd(.96,1.05),v:Math.pow(10,DB[k]/20)})};
/* a struck wolf yelps, the bigger the lower (p: its voice pitch). Like the other cries at most one every 0.2 s. True when this wolf is taken care of */
let cryT=-9;
W.cry=(type,p,{smp,rnd,now})=>{if(!on||!WOLF.has(type))return false;const t=now();if(t>=cryT&&t-cryT<.2)return true;
  if(!smp('wep/wolf_c'+take('wolf'),{rate:Math.max(.74,Math.min(1.08,Math.pow((p||400)/410,.45)))*rnd(.95,1.05),v:.6,d:.02}))return false;cryT=t;return true};
window.WSND=W;
})();
