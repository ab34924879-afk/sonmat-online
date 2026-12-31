/* 손맛 온라인 · 소리 파일을 못 받았을 때 (fieldfx/spare.js, B-095, 빌드 729)
   고른 파일이 없으면 같은 소리의 다른 파일을 쓰고, 하나도 없으면 바람·접촉 소리만 짧게 냅니다. 예전의 높은 전자음은 나지 않습니다.
   파일이 있으면 아무것도 바꾸지 않습니다. 새 음원 없음. 늦게 받은 파일은 다음번부터 쓰입니다.
   금화, 졸업·일반 버프의 가락, 1차 전직 예외 소리(cls)는 그대로입니다. 판정, 피해, 저장, 서버는 건드리지 않습니다.
   끄기: ?spare=0. 다른 소리 묶음을 끄고 예전 소리를 듣는 중에도 꺼집니다. fieldfx/r8snd.js 뒤에 불러옵니다. */
(function(){'use strict';
if(/[?&](spare|snd|ns|syn|pick|atk|vo|mcast|wep)=0/.test(location.search))return;
/* takes of one and the same sound. Listed by the tables that own them, never guessed from a file name: buff_on_r2_1 and _3 are two different buffs */
const FAM=new Map(),add=a=>{if(a.length>1){const f={a,last:''};for(const n of a)FAM.set(n,f)}};
const N=window.NEWSND,Y=window.SYNSND,M=window.MATK,by3=(l,n=3)=>{for(let i=0;i<l.length;i+=n)add(l.slice(i,i+n))};
if(N)for(const k in N.K)add(N.K[k][0].map(f=>'new/'+f));
if(Y){for(const k in Y.SK)add(Y.SK[k][0].map(f=>'syn/'+f));for(const k in Y.PICK||{})add(Y.PICK[k][0].map(f=>'pick/'+f));by3(Y.files().filter(f=>f.startsWith('mobcast/')))}
if(M){const l=M.files(),n=M.atk?Object.keys(M.KIND).length*3:0;by3(l.slice(0,n));for(let i=n;i<l.length;i+=6){add(l.slice(i,i+4));add(l.slice(i+4,i+6))}}
if(window.WSND)by3(WSND.files());
const S={FAM,add};
/* the file to play for n: itself, another take that has arrived (not the one just heard, when there is a choice), or '' */
S.use=(n,SB)=>{const f=FAM.get(n);if(SB[n]){if(f)f.last=n;return n}if(!f)return'';
  let l=f.a.filter(x=>SB[x]);if(l.length>1)l=l.filter(x=>x!==f.last);return l.length?f.last=l[Math.floor(Math.random()*l.length)]:''};
/* takes with a loudness step of their own (fieldfx/mobatk.js) */
S.k=(n,a)=>M?Math.pow(10,((M.GAIN[a]||0)-(M.GAIN[n]||0))/20):1;
/* the last resort, under every recorded sound: what the old sounds had besides their high notes */
S.base=(FX,{noise,tone,now,rnd,smp})=>{const bp=(d,f,to,q,v,a=.01,t=0,wet=0)=>noise(d,{ft:'bandpass',f,to,q,v,a,t:now()+t,wet}),old={...FX};
  FX.click=()=>bp(.03,1500,900,1.2,.42,.002);
  FX.open=()=>bp(.09,700,1500,1,.34,.02);
  FX.buy=()=>{bp(.05,1700,900,1.4,.78,.002);bp(.07,1100,600,1.2,.65,.004,.07)};
  FX.pick=()=>bp(.08,1900,900,1,.85,.004);
  FX.door=()=>{bp(.05,900,900,2,.22);bp(.25,1600,700,6,.05,.01,.05)};
  FX.tele=()=>noise(.5,{f:1200,to:5000,q:1.2,v:.36,a:.1});
  FX.teleIn=()=>{noise(.45,{f:6000,to:900,q:1.2,v:.2,a:.02});tone(110,.4,{v:.12,t:now()})};
  FX.zap=()=>bp(.22,700,1900,1,.4,.02);
  /* these three have an older recording under the new ones (audio/): it still comes first */
  FX.spFarrow=()=>{if(!smp('sp_farrow',{v:.75,rate:rnd(.94,1.08)}))bp(.2,700,1700,1,.8,.02)};
  FX.spCharge=()=>{if(!smp('sp_charge',{v:.8}))bp(.32,500,2100,1,.8,.06)};
  FX.spHeal=()=>{if(!smp('sp_heal',{v:.7}))bp(.6,900,1500,.8,.5,.15,0,.4)};
  FX.bow=()=>{noise(.04,{ft:'highpass',f:3000,v:.42});noise(.22,{f:900,to:2400,q:2,v:.32,a:.03,t:now()+.03})};
  FX.clang=(o={})=>{const t=now(),b=o.big?.8:1;tone(95*b,.09,{to:60,v:.32});noise(.04,{ft:'highpass',f:3800,v:.3});noise(.12,{ft:'bandpass',f:6000,to:3000,q:3,v:.06,t:t+.02});bp(.09,1500*b,900*b,1.2,.42,.002)};
  /* only the calls that name the drink, the piece put on and the two great buffs; the others keep their own */
  FX.potion=o=>{if(!(o&&o.ns=='sip'))return old.potion(o);bp(.12,520,900,1.2,.9,.02);bp(.12,620,380,1.2,.9,.02,.14)};
  FX.equip=o=>{if(!(o&&o.ns=='worn'))return old.equip(o);noise(.09,{f:3200,q:3,v:.26});bp(.12,700,400,1,.24,.01,.03)};
  FX.buffOn=o=>{if(!(o&&(o.ns=='dawn'||o.ns=='star')))return old.buffOn(o);bp(.7,500,1500,.8,.62,.2,0,.3)};
  FX.cls2=()=>bp(.9,420,1700,.7,.85,.25,0,.4);
  FX.jobA=()=>bp(1.3,500,2600,.9,.62,.6,0,.4);
  FX.jobB=()=>bp(.45,1200,4200,.9,.7,.06,0,.5);
  FX.jobK=()=>{tone(82,.5,{to:46,v:.272});noise(.3,{ft:'lowpass',f:600,v:.3});bp(.8,700,380,.8,.24,.02,.05,.5)};
  FX.jobE=()=>noise(1,{ft:'bandpass',f:700,to:3400,q:1.2,v:.95,a:.15,wet:.5});
  FX.jobM=()=>{tone(98,.9,{type:'triangle',to:55,v:.315});noise(.5,{ft:'bandpass',f:2200,to:400,q:1.2,v:.3,wet:.5})}};
/* a blow whose body has no file at all: a dull knock, inside the same limits as the recorded ones */
S.thump=(o,v,{noise,tone,rnd})=>{const p=rnd(.93,1.07),b=o.big?.76:1;tone(122*p*b,.17,{to:40,v:.5*v,a:.002});noise(.06,{ft:'bandpass',f:1300*p,q:1.1,v:.45*v});noise(.09,{ft:'lowpass',f:700,v:.35*v})};
S.thud=(v,{noise})=>noise(.1,{ft:'lowpass',f:900,to:260,v:.3*v,a:.003});
window.SPARE=S;
})();
