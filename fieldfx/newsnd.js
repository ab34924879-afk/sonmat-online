/* 손맛 온라인 · 새로 합성한 화면·전투·전직·보스 소리, 음악 6곡, 환경음 (fieldfx/newsnd.js, B-095, 2026-12-30 운영자 청취 승인)
   음원: audio/new, audio/amb, audio/bgm/new_*.mp3 (외부 녹음과 AI 생성 없이 프로그램으로 합성, 기록은 audio/CREDITS.md).
   소리만 고릅니다. 판정, 피해, 공격 속도, 저장, 서버, 한꺼번에 나는 소리의 개수 제한은 건드리지 않습니다.
   파일을 아직 못 받았거나 ?ns=0 이면 예전 소리와 예전 음악이 납니다. fieldfx/picksnd.js 뒤에 불러옵니다. */
(function(){'use strict';
const Y=window.SYNSND;if(!Y||/[?&]ns=0/.test(location.search))return;
const D='new/',T=(f,n=3)=>Array.from({length:n},(_,i)=>f+'_'+(i+1)),dB=x=>Math.pow(10,x/20);
/* [takes, gain in dB, spread of pitch]: measured in the game's own chain, as loud as on the listening page */
const K={click:[T('ui_click'),-1.7,.03],open:[['ui_open'],-3,0],buy:[T('ui_buy'),-1.7,.02],pick:[T('ui_pick'),1.3,.02],door:[T('door',2),-9.3,.02],tele:[['tele_out'],2.3,0],teleIn:[['tele_in'],2.3,0],
  spin:[T('spin'),-5.7,.03],boom:[T('slam'),0.5,.03],zap:[T('mob_magic'),-5.2,.03],clang:[T('armor_bounce'),2.3,.03],jobA:[['job_open'],-0.9,0],jobB:[['job_change'],2.3,0],bossIn:[['boss_appear'],2.3,0]};
const last={};
/* no take twice in a row */
const go=(k,{smp,rnd})=>{const[f,g,s]=K[k],n=f.length;let i=Math.floor(Math.random()*n);if(n>1&&i===last[k])i=(i+1+Math.floor(Math.random()*(n-1)))%n;last[k]=i;return smp(D+f[i],{rate:rnd(1-s,1+s),v:dB(g)})};
const files=Y.files,wire=Y.wire,N={K};
Y.files=()=>[...files(),...Object.values(K).flatMap(a=>a[0].map(f=>D+f)),...(MC?CAST.flatMap(k=>[1,2,3].map(i=>cf(k,i))):[])];
/* what a casting monster lets go sounds like the magic it is drawn as (fieldfx/mobshot.js): one sound per cast, a fan of three too, softer in a crowd that keeps casting.
   ?mcast=0: the recordings it had before (mobatk.js). While a file is missing the plain gust stands in, then the old recording, and never the old electronic chirp */
const MC=!/[?&]mcast=0/.test(location.search),CAST='soul void hex sand fire ember storm crystal ice curse neutral'.split(' '),MG=6,cf=(k,i)=>'mobcast/mob_'+k+'_'+i+'_r6';let cn=0,ct=-9;
const cast=(o,c)=>{const t=c.now(),h=cn*Math.exp((ct-t)/1.5)+1,v=dB(MG)*Math.max(.45,1/(1+.18*Math.max(0,h-2)));let k='neutral';try{k=o.ns=='curse'?'curse':window.MSHOT&&MSHOT.kind(o.mob)||k}catch(e){}
  let i=1+Math.floor(Math.random()*3);if(i===last[k])i=i%3+1;last[k]=i;const a={rate:c.rnd(.97,1.03),v};if(c.smp(cf(k,i),a)||c.smp(cf('neutral',i),a)){cn=h;ct=t;return true}return !!(window.MATK&&MATK.atk&&MATK.attack(o,c))};
/* a call that names its own sound (ns), a spin that is no blade (air) and what monsters shoot keep theirs */
Y.wire=(FX,c)=>{wire(FX,c);FX.bossIn=()=>{};
  for(const k in K){const old=FX[k];FX[k]=o=>{if(o&&(o.ns||o.air||o.mob)||!go(k,c))old(o)}}
  if(MC){const old=FX.zap;FX.zap=o=>{if(o&&o.mob)cast(o,c);else old(o)}}};
if(window.SND2){const cat=SND2.cat;SND2.cat=n=>n=='bossIn'?'fx':cat(n)}

/* ---------- music ---------- */
const TOWN=[[/서리/,'new_town_frost'],[/붉은모래/,'new_town_sand'],[/여명/,'new_town_dawn']];N.BOSS='new_boss';
/* a boss fight: a living boss on this floor within 14 tiles that is after the player or was struck in the last 6 s. It ends 4 s after the boss falls or the player gets away,
   at once when the player dies or is carried elsewhere */
let bt=-9,bl=-99,bp=[0,0,0];const met=new WeakMap();N.near=false;
N.fight=o=>{const P=o.P,t=o.now;if(bl>0&&(P.dead||bp[2]!==o.lay||Math.hypot(bp[0]-P.x,bp[1]-P.y)>16||t-bl>=4))bl=-99
  if(t-bt>.25||t<bt){bt=t;let f=null,near=false;if(!P.dead)for(const m of o.mobs)if(m.t&&m.t.boss&&!m.dead&&(m.lay==null?o.lay:m.lay)===o.lay){const d=Math.hypot(m.x-P.x,m.y-P.y);if(d<24)near=true;if(d<14&&(m.st=='chase'||Date.now()-(m.lastHit||0)<6000)){f=m;break}}
    N.near=near;if(f){if(bl<0&&!(t-met.get(f)<60))o.play('bossIn');met.set(f,t);bl=t;bp=[P.x,P.y,o.lay]}}
  return bl>0&&t-bl<4};
N.track=(k,z)=>k=='town'?(TOWN.find(a=>a[0].test(z))||[])[1]:k=='desert'?'new_desert':k=='ice'||k=='orc'&&/서리|빙결|얼어붙은/.test(z)?'new_frost':null;

/* ---------- ambience: one quiet loop for the place, decoded at 32 kHz and at most two kept, so a phone holds little ---------- */
const AMB=.5;/* gain into the ambience slider */
/* places with a loop of their own (?place=0: only the wide ones below). Birds sing in 여명 and at the oasis, so by night they get the wide loop */
const SPOT=/[?&]place=0/.test(location.search)?[]:[[/탑 \d+층/,'valor_tower'],[/솔빛 마을/,'solbit_day','solbit_night'],[/여명의 마을/,'dawn','field_night'],[/바람항/,'harbor'],[/여객선/,'ferry'],[/붉은모래/,'sand_town'],[/오아시스/,'oasis','desert'],[/서리성/,'frost_town'],[/잿불/,'ember']];
N.place=(z,lay,night)=>{const s=SPOT.find(a=>a[0].test(z));return s?night&&s[2]||s[1]:wide(z,lay,night)};
const wide=(z,lay,night)=>/던전 [123]층|탑 \d+층/.test(z)||lay?'cave':/비행선 위/.test(z)?'wind':/바람항|바다|해협|선착장/.test(z)?'sea':/잿불|화염의 섬|분화구/.test(z)?'lava':/서리|빙결|얼어붙은/.test(z)?'snow':
  /사막|오아시스|붉은모래|골렘|용광로|거인/.test(z)?'desert':/거미 숲|가시덤불|늑대|달의|오크|지하던전 입구/.test(z)?'forest':night?'field_night':'field_day';
const buf=new Map();let cur=null,want=null,wt=0,at=-9,busy=false,fail={};
const stop=(c,t,s)=>{c.g.gain.cancelScheduledValues(t);c.g.gain.setValueAtTime(c.g.gain.value,t);c.g.gain.linearRampToValueAtTime(0,t+s);try{c.s.stop(t+s+.1)}catch(e){}c.s.onended=()=>{try{c.g.disconnect()}catch(e){}}};
const load=async(A,n,url)=>{const r=await fetch(url);if(!r.ok)throw 0;const b=await r.arrayBuffer();let c=A;try{c=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,32000)}catch(e){}
  return new Promise((ok,no)=>c.decodeAudioData(b,ok,no))};
/* o.name: the loop wanted now or '' for none, o.soft: indoors. Called ten times a second, looks twice a second */
N.amb=(A,bus,get,AUD)=>{const t=A.currentTime;if(A.state!='running'||t-at<.5&&t>=at)return;at=t;const o=get(),n=o.name;
  if(cur&&cur.soft!==!!o.soft){cur.soft=!!o.soft;cur.g.gain.cancelScheduledValues(t);cur.g.gain.setValueAtTime(cur.g.gain.value,t);cur.g.gain.linearRampToValueAtTime(AMB*(o.soft?.35:1),t+.8)}
  if((cur?cur.n:'')===n){want=null;return}
  if(want!==n){want=n;wt=t;if(cur&&n)return}
  /* a border has to be crossed for 2 s first */
  if(cur&&n&&t-wt<2)return;if(!n){stop(cur,t,1.5);cur=null;return}
  const b=buf.get(n);if(!b){if(busy||fail[n]>t)return;busy=true;load(A,n,AUD+'amb/'+n+'.mp3').then(x=>{buf.set(n,x);for(const k of buf.keys())if(buf.size>2&&k!==n&&!(cur&&cur.n===k))buf.delete(k)}).catch(()=>{fail[n]=A.currentTime+60}).finally(()=>{busy=false});return}
  if(cur)stop(cur,t,2.5);const s=A.createBufferSource(),g=A.createGain();s.buffer=b;s.loop=true;/* the file carries a quarter second more on both sides, so the turn falls inside sound whatever the decoder adds */s.loopStart=.2;s.loopEnd=30.2;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(AMB*(o.soft?.35:1),t+2.5);s.connect(g);g.connect(bus);s.start(t,.2+Math.random()*29);cur={n,s,g,soft:!!o.soft};want=null};
N.state=()=>({amb:cur&&cur.n,kept:[...buf.keys()],fight:bl>0});
window.NEWSND=N;
})();
