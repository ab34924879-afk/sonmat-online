/* 그래픽 12차 첫 묶음: 캐릭터와 몬스터 (?gfx12=1, 기본 꺼짐). GPT의 Natural12-Finish-709 가운데 world/relief.js에서 인물에 쓰이는 부분만 떼어 냄.
   지역마다 빛과 바닥색, 발밑 닿는 그림자, 발자국, 얼음과 물에 비친 모습. 땅과 나무, 건물은 여기에 없음(다음 묶음) */
(function(){'use strict';if(!window.G12||!window.HRM){window.N12=null;return}
const FIFTH=true,SEVEN=true,EIGHT=true,NINE=true,TEN=true,ELEVEN=true;
const R=window.N12={};
function stain(g,x,y,w,h,rgb,a){
 const p=g.createRadialGradient(0,0,0,0,0,1);
 p.addColorStop(0,'rgba('+rgb+','+a+')');p.addColorStop(.52,'rgba('+rgb+','+a*.56+')');p.addColorStop(1,'rgba('+rgb+',0)');
 g.save();g.translate(x,y);g.scale(w,h);g.fillStyle=p;g.fillRect(-1,-1,2,2);g.restore()
}
function sunbreak(noise,u,v){
  const l=noise(u/6.4,v/6.4,753)*.5+noise(u/2.7,v/2.7,529)*.35+noise(u/1.33,v/1.33,377)*.15;
  const a=Math.max(0,Math.min(1,(l-.29)*2.48));
  return a*a*(3-2*a)
}
const profiles=[null],names=new Map(),byKey=Object.create(null);
function region(key,shadow,lit,leaf,lift,soft,features,areas){
 const rgb=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));
 const p={key,id:profiles.length,shade:rgb(shadow),lit:rgb(lit),leaf:rgb(leaf),lift,soft,features:features.split(' ')};
 // Keep fine metal and fur legible in dusty and violet low-contrast regions.
 if(SEVEN)p.midContrast=key==='depth'?67:key==='waste'?62:key==='ember'?36:0;
 if(EIGHT)p.weave=10;
 if(NINE){p.weave=17;p.skyTint=p.lit.map((c,i)=>(c-[193,182,153][i])*.093);p.bounceTint=p.leaf.map((c,i)=>(c-[105,105,87][i])*.084)}
 if(TEN)p.grain=true;
 if(ELEVEN){
   // Sun on the shoulders, colour bounced off the local soil below the waist.
   p.weave=19;
   p.skyTint=p.lit.map((c,i)=>(c-[193,182,153][i])*.116);
   p.bounceTint=p.leaf.map((c,i)=>(c-[105,105,87][i])*.103);
   p.dust=p.shade.map((c,i)=>Math.round(c*.62+p.leaf[i]*.38));
   p.edge=p.lit.map((c,i)=>Math.round(c*.72+p.leaf[i]*.28))
 }
 profiles.push(p);byKey[key]=p;
 for(const name of areas.split('|'))names.set(name,p)
}
region('sol','234831','ffcb71','798443',.85,.79,'daisy herb','솔빛 마을 (초보자 마을)');
region('meadow','2e5539','f5df88','83904b',1,.84,'daisy oats','솔빛 들녘');
region('moss','124437','bdd761','58763c',1.15,.91,'fern cup','이끼 들판');
region('thorn',ELEVEN?'253b20':'063e3e','edd465',ELEVEN?'66723b':'516c39',.69,.94,'briar fern','가시덤불 숲');
region('web','0f2930','6d9680','3c5440',1.25,.97,'web fern','거미 숲|거미 숲 (남쪽)|솔빛 거미 숲');
region('camp','52271d','db9043','79633a',1.16,.80,'slag straw','오크 야영지|오크 정찰 야영지');
region('orc','4d3622','daa44c','80713f',1.08,.84,'straw oats','오크 벌판');
region('high','263c49','c1bc93','737658',1.12,.76,'heath chips','늑대 고원');
region('moon','172641','acbad8','4b645e',1.37,.86,'moon heath','은빛 달의 제단|달빛 늑대인간 언덕|거미 숲 안쪽 늑대인간 땅');
region('dawn','354353','ffc77d','80814b',.94,.77,'herb copper','여명의 마을|여명 결투장|여명 비행장');
region('fields','235043','edd57b','75864a',1.04,.85,'oats herb','여명의 들|여명의 들녘 (서쪽)|여명의 들녘 (북쪽)');
region('plain','2c4b3e','f4cc7b','707a3b',1.02,.82,'heath daisy','용기의 평원|용기의 탑 입구');
region('port','1c5154','efcf8a','658253',1.24,.82,'reed shell','바람항 (나루 마을)|바람항 선착장|잿빛 바다|솔빛 해협 · 여객선|비행선 위');
region('waste','53352c','dca96b','826c46',1.02,.76,'straw chips','거친 땅|먼 땅');
region('ruin','343340','cab390','69624b',1.13,.76,'chips ivy','무너진 감시탑|지하던전 입구|솔빛 던전 입구|거인족 무덤|거인의 안식처');
region('sand','8e4832','ffe19e','b49859',1.12,.78,'drift straw','불모의 사막|잊힌 사막 신전');
region('clay','813823','ffcd7c','9a7942',1.10,.80,'clay drift','붉은모래 마을');
region('spring','19595a','f2d990','649453',1.28,.84,'reed shell','모래바람 오아시스');
region('snow','53647a','f3f5ed','8caab3',1.21,.95,'snow rime','얼어붙은 숲|서리 설원|서리 던전 입구');
region('ice','195083','98efff','78aab5',1.2,.92,'rime crack','빙결 호수|서리 여왕의 왕좌');
region('winter','545c70','ffd9a4','97b3ab',1.07,.88,'snow copper','서리성 마을|서리 왕국 비행선 승강장');
region('cinder','272037','f26929','ab6c38',1.1,.94,'coal slag','화염의 섬|불타는 분화구|화염의 섬 · 잿날개 둥지');
region('ember','3f2830','ff973e','a67647',1,.85,'copper coal','잿불 마을|화염의 섬 선착장');
region('crypt','162831','a7976c','405949',1.16,.88,'ivy chips','어둠의 지하던전 1층');
region('depth','170f29','9074ac','634863',1.23,.90,'amethyst web','어둠의 지하던전 2층');
region('mine','322833','e4a356','927659',1.18,.81,'ore chips','솔빛 던전 1층 · 버려진 갱도');
region('aquifer','083344','5ed5c4','387574',1.23,.89,'quartz cup','솔빛 던전 2층 · 지하 수맥');
region('barrow','372633','c19865','78603a',1.15,.81,'chips copper','용기의 탑 1층 · 거인의 무덤');
region('forge','282431','e3743a','866b48',1.15,.83,'slag coal','용기의 탑 2층 · 골렘 공방|골렘 공방|거신의 용광로');
region('cave','1c4164','98d2ef','83acbc',1.2,.92,'snow crack','서리 던전 1층 · 얼음 동굴');
region('vein','262c5e','8ecdf0','7384ae',1.28,.90,'amethyst quartz','서리 던전 2층 · 수정 광맥');
region('throne','212654','e1ebff','8399be',1.12,.84,'rime quartz','서리 던전 3층 · 얼음 왕좌');
const defaultLayer=['fields','crypt','barrow','mine','cave'];
R.style=(name,l)=>names.get(name)||byKey[defaultLayer[l]||'fields'];
R.profiles=profiles;
R.named=name=>names.has(name);
const palette=(c,a)=>'rgba('+c.join(',')+','+a+')';
// Single cached contact, naturally coloured by each material. Keep the centre under the sole.
const spots=new Map(),laidSpots=new Map(),BAKE=!/[?&]figbake=0\b/.test(location.search);
/* figbake (world/figclear.js): the three layers of one contact as one picture, per region and height (two of the steps between them are in plain pixels) */
function laidSpot(p,w,h){
 const k=p.id+'|'+(h<4?Math.round(h*4)/4:h<12?Math.round(h):Math.round(h/3)*3);let c=laidSpots.get(k);if(c)return c;
 if(laidSpots.size>160)laidSpots.clear();
 const q=+k.split('|')[1]||.25;c=document.createElement('canvas');c.width=158;c.height=88;const g=c.getContext('2d');
 // 1 unit = half the width or height of the widest layer. x from -1 to 1.46, y from -1.5 to 1.25
 g.scale(64,32);g.translate(1.02,1.5);g.scale(1/w,1/q);R.touch(g,p,0,w/1.38,q/1.38,0,true);
 laidSpots.set(k,c);return c
}
R.touch=(g,p,x,w,h,z,raw)=>{
 if(BAKE&&!raw&&z<1){
  const W=w*1.38,H=h*1.38,c=laidSpot(p,W,H),a=g.globalAlpha;
  if(z>0)g.globalAlpha=a/(1+.067*z);
  g.drawImage(c,x-1.02*W,z-1.5*H,W*158/64,H*88/32);g.globalAlpha=a;return
 }
 let c=spots.get(p.id);
 if(!c){
  c=document.createElement('canvas');c.width=128;c.height=64;const t=c.getContext('2d');t.scale(2,1);
  const rgb=p.shade.map(v=>Math.floor(v*.29)),s=t.createRadialGradient(32,32,0,32,32,32);
  for(const [k,a]of [[0,.69],[.2,.49],[.38,.26],[.64,.115],[1,0]])s.addColorStop(k,palette(rgb,a));
  t.fillStyle=s;t.fillRect(0,0,64,64);spots.set(p.id,c)
 }
 const a=g.globalAlpha;g.globalAlpha=a*Math.min(1,p.soft*(FIFTH?1.17:1))/(1+.067*Math.max(0,z));
 w*=1.38;h*=1.38;
 if(ELEVEN&&z<1){
  const old=g.globalAlpha;
  g.globalAlpha=old*.41;
  g.drawImage(c,x-w*.58,z-h*.25,w*2.02,h*1.32);
  g.globalAlpha=old;h*=.91
 }
 g.drawImage(c,x-w,z-.52-h,w*2,h*2);
 if(FIFTH&&z<1){
  g.globalAlpha*=.59;g.drawImage(c,x-w*.72,z-h*.45-.38,w*1.44,h*.9)
 }
 g.globalAlpha=a
};
function localLight(noise,u,v,p){
 if(p.key==='thorn')return sunbreak(noise,u,v);
 const v0=noise((u+v*.25)/6.3,(v-u*.35)/5.4,407),v1=noise(u/2.28,v/2.28,784);
 const f=Math.min(1,Math.max(0,(v0*.62+v1*.38-.245)*2.05));return f*f*(3-2*f)
}
R.light=localLight;
const strides=new WeakMap();
const litterColors=[
 ['#31441c','#83954d','#bdba6b'],['#65432a','#c29361','#dac292'],null,null,
 ['#906037','#dab174','#ffe0a9'],null,['#704829','#b99460','#e3cc8c'],null,null,
 ['#301b20','#774839','#bd7649'],null,['#7293bc','#dceefa','#f6fbff'],['#6285ad','#cbdeed','#edf8ff']
];
R.stride=(g,actor,x,y,t,soil,layer,ok)=>{
 const colors=litterColors[soil];
 if(!ok||!colors){strides.delete(actor);return 0}
 let s=strides.get(actor);
 if(!s||s.layer!==layer||s.soil!==soil||t<s.t||t-s.t>.35||Math.hypot(x-s.x,y-s.y)>59){
   strides.set(actor,{x,y,t,layer,soil,born:-1,foot:1});return 0
 }
 s.t=t;
 const u=x-s.x,v=y-s.y,d=Math.hypot(u,2*v);
 if(d>16){
   const a=Math.atan2(2*v,u);
   s.px=s.x-Math.sin(a)*s.foot*3.2;
   s.py=s.y+Math.cos(a)*s.foot*1.55;
   if(TEN&&(soil===4||soil===11||soil===12||soil===9)){
    const trail=s.trail||(s.trail=[]);if(trail.length===5)trail.shift();
    trail.push([s.px,s.py,t,a])
   }
   s.x=x;s.y=y;s.a=a;s.foot*=-1;s.born=t;s.seed=Math.sin(x*7+y)*4
 }
 if(s.trail?.length){
   const white=soil===11||soil===12;
   while(s.trail.length&&t-s.trail[0][2]>=1.64)s.trail.shift();
   for(const [u,v,b,a]of s.trail){
    g.save();g.translate(u-x,v-y);g.scale(1,.52);g.rotate(a);
    g.globalAlpha*=.58*(1-(t-b)/1.64);
    for(let i=0;i<2;i++){
     g.fillStyle=i?(white?'#526882':soil===9?'#381f20':'#875124'):(white?'#eefaff':soil===9?'#b96b49':'#ffdda4');
     g.beginPath();g.ellipse(1,1-i*1.65,4.15,2.2,0,0,6.284);g.fill()
    }
    g.restore()
   }
 }
 if(s.born<0)return 0;
 const f=(t-s.born)/(soil===0?.28:.33);
 if(f>=1)return 0;
 const c=soil===0?4:6;
 g.save();g.translate(s.px-x,s.py-y);
 g.globalAlpha*=Math.min(1,1.17-f)*.92;
 const paths=[];/* figbake: one fill for each colour instead of one for each grain */
 for(let j=0;j<c;j++){
   const a=s.a+Math.PI+Math.sin(j*2+s.seed)*1.55;
   const r=(1+f*10)*(.55+.086*j),X=Math.cos(a)*r,Y=Math.sin(a)*r*.55-(8+3*(j%4))*f*(1-f);
   if(BAKE){const e=soil===0?1.75:1.14,b=a+f*3,q=paths[(j+1)%3]||(paths[(j+1)%3]=new Path2D());q.moveTo(X+Math.cos(b)*e,Y+Math.sin(b)*e);q.ellipse(X,Y,e,.63,b,0,6.284);continue}
   g.fillStyle=colors[(j+1)%3];g.beginPath();g.ellipse(X,Y,soil===0?1.75:1.14,.63,a+f*3,0,6.284);g.fill()
 }
 if(BAKE)paths.forEach((q,i)=>{g.fillStyle=colors[i];g.fill(q)});
 g.restore();return c
};
R.surface=(place,x,y,soil,noise)=>{
 const p=place.profile||place;
 return {base:place,soil,light:R.light(noise,x,y,p)}
};
const fringe=new Map();
function fleck(k,seed){
 const key=k+':'+seed;
 if(fringe.has(key))return fringe.get(key);
 const c=document.createElement('canvas');c.width=52;c.height=22;
 const g=c.getContext('2d');g.setTransform(3,0,0,3,26,15);
 const white=k==='snow',dry=k==='sand',grass=k==='grass',ash=k==='ash';
 const edge=white?'#def2ff':dry?'#e7b478':grass?'#91a455':ash?'#b4673e':'#a9a074';
 const col=white?'#6685a3':dry?'#8e5530':grass?'#41502a':ash?'#42262a':'#4c4239';
 const h=i=>{const v=Math.sin(i*133.3+17*seed)*1927.91;return v-Math.floor(v)};
 stain(g,0,.32,7,1.7,white?'42,75,130':grass?'27,35,15':'37,23,15',.49);
 for(let i=0;i<9;i++){
   const x=(h(i)-.5)*13,y=h(11+i)*1.5-.5,a=h(30+i);
   const r=(white?.8:.4)+a*(white?1.63:.94);
   if(grass){
     const dh=1+h(88+i)*2.3,dx=Math.sign(x)*dh*.46;
     g.fillStyle=i%3?col:edge;g.beginPath();g.moveTo(x-1,y);g.lineTo(x+dx,y-dh);g.lineTo(x+.4,y);g.fill()
   }else{
     g.fillStyle=col;g.beginPath();g.ellipse(x,y,r,r*.46,0,0,6.284);g.fill();
     g.fillStyle=edge;g.fillRect(x-r*.64,y-r*.5,r*1.03,.35+r*.21)
   }
 }
 fringe.set(key,c);return c
}
R.soles=(g,row,col,x,y,w,h,ground,p,part=0)=>{/* part: 1 the dust alone, 2 the blades alone at full strength, 3 both (figbake) */
 const pads=row.pads?.[col];if(!pads?.length||!ground)return;
 const k=ground.soil;
 if(part!==2&&ELEVEN&&p.dust&&k!==3&&k!==2&&k!==8&&k!==13){
  g.save();g.fillStyle=palette(p.dust,.43);
  for(const [u,v,r]of pads){
   const rx=Math.max(1.8,Math.min(5.2,(r+1)*w/row.W));
   g.beginPath();g.ellipse(x+u*w/row.W+.42,y+v*h/row.H-.25,rx,Math.min(1.55,.42*rx),0,0,Math.PI*2);g.fill()
  }
  g.restore()
 }
 if(part===1||k===3||k===13||k===2||k===8||k===10||k===5)return;
 const mode=k===11||k===12?'snow':k===4||k===6?'sand':k===9?'ash':k===0?'grass':'dirt';
 const alpha=g.globalAlpha;
 g.globalAlpha*=part===2?1:mode==='snow'?.88:mode==='grass'?.52+.23*ground.light:.68;
 let j=0;
 for(const [u,v,r]of pads){
   const W=Math.max(6,Math.min(16,(r+3)*w/row.W*1.5)),z=Math.min(1.16,.57+W*.041);
   g.drawImage(fleck(mode,((j++)+p.id)%6),x+u*w/row.W-W*.5,y+v*h/row.H-4.83*z,W,7.34*z)
 }
 g.globalAlpha=alpha
};

// Natural 07 · illumination is evaluated in map space. The cached sheet still
// belongs to the region. The moving highlight never gets baked into the row.
const lavaLight=[115,255,88,19],lamps = {
  4:[124,255,137,49],7:[82,252,180,82],19:[57,239,111,52],36:[102,97,207,255]
};
/* figbake: a tile with no lamp within reach is asked about once in two seconds, not by every figure on every frame */
const DARK=new Map();let darkAt=0;
function dark(ix,iy,N,T,O,hot,time,level){
 if(time-darkAt>2||time<darkAt){DARK.clear();darkAt=time}
 const key=(level*2+(hot?1:0))*N*N+iy*N+ix;let v=DARK.get(key);
 if(v===undefined){v=true;for(let j=Math.max(0,iy-3);v&&j<=Math.min(N-1,iy+3);j++)for(let i=Math.max(0,ix-3);i<=Math.min(N-1,ix+3);i++){const q=j*N+i;if(hot&&T[q]===8||lamps[O[q]]){v=false;break}}DARK.set(key,v)}
 return v
}
R.lighting=(p,x,y,N,T,O,noise,night,time,level)=>{
 if(!SEVEN||!p)return p;
 const ix=x|0,iy=y|0;
 let power=0,side=0,rgb=null,fire=false;
 const hot=p.key==='cinder'||p.key==='ember'||p.key==='forge';
 if(BAKE&&dark(ix,iy,N,T,O,hot,time,level))return p;
 for(let j=Math.max(0,iy-3);j<=Math.min(N-1,iy+3);j++){
  for(let i=Math.max(0,ix-3);i<=Math.min(N-1,ix+3);i++){
   const q=j*N+i,o=O[q],lava=hot&&T[q]===8;
   const light=lava?lavaLight:lamps[o];if(!light)continue;
   const u=i+.5-x,v=j+.5-y,dx=(u-v)*32,dy=(u+v)*30,d=Math.hypot(dx,dy);
   const f=Math.max(0,1-d/light[0]),a=f*f*(3-2*f);
   const k=a*(lava?1.12:o===36?.94:.73+.27*night);
   if(k>power){power=k;side=dx/(12+Math.abs(dx));rgb=light;fire=lava||o===4}
  }
 }
 if(power<.04)return p;
 if(ELEVEN){power*=.94;side*=1.12}
 const w=power*(fire?.94+.06*Math.sin(time*4.1+ix+iy):1);
 return {profile:p,power:w,side,red:rgb[1],green:rgb[2],blue:rgb[3],low:hot||fire}
};
// Draw an additive, side-lit contribution inside the original silhouette only.
// One reusable surface for all nearby sprites. No per-frame pixel readback.
let shine;
R.glint=(g,R0,col,lit,mirror,x,y,w,h)=>{
 const W=R0.W,H=R0.H;if(W>384||H>384)return;
 if(!shine){shine=document.createElement('canvas');shine.width=shine.height=128}
 if(W>shine.width)shine.width=W;if(H>shine.height)shine.height=H;
 const s=shine.getContext('2d');
 s.globalCompositeOperation='source-over';s.clearRect(0,0,W,H);
 s.drawImage(R0.c,col*W,0,W,H,0,0,W,H);
 const side=lit.side*(mirror?-1:1);
 const f=s.createLinearGradient(W*(.5+.35*side),H*(lit.low?.81:.3),W*(.5-.21*side),H*(lit.low?.32:.86));
 const c='rgba('+lit.red+','+lit.green+','+lit.blue+',';
 f.addColorStop(0,c+'.22)');f.addColorStop(.38,c+'.095)');f.addColorStop(1,c+'0)');
 s.globalCompositeOperation='source-in';s.fillStyle=f;s.fillRect(0,0,W,H);
 g.save();g.globalAlpha*=lit.power;g.globalCompositeOperation='lighter';
 g.drawImage(shine,0,0,W,H,x,y,w,h);g.restore()
};
// A frozen plane returns a broken, foreshortened copy of the actor. In the
// aquifer, water lies in the stone joints and interrupts its own reflection.
let mirrorSurface;
R.mirror=(g,im,sx,sy,sw,sh,x,y,w,h,flip,opacity,p,soil,wx,wy,t)=>{
 if(!SEVEN||!p||opacity<.05||!im?.width||w<2||h<2||h>260)return;
 const ice=soil===13,wet=p.key==='aquifer',snow=p.key==='ice'&&soil===12;
 if(!ice&&!wet&&!snow)return;
 const W=Math.min(160,Math.ceil(w*1.25)),H=Math.min(110,Math.ceil(h*.78));
 if(!mirrorSurface){
   mirrorSurface=document.createElement('canvas');mirrorSurface.width=160;mirrorSurface.height=110
 }
 const s=mirrorSurface.getContext('2d');s.globalCompositeOperation='source-over';
 s.clearRect(0,0,W,H);s.drawImage(im,sx,sy,sw,sh,0,0,W,H);
 s.globalCompositeOperation='source-atop';s.fillStyle=wet?'#2374786c':'#25538762';s.fillRect(0,0,W,H);
 const end=Math.max(.28,Math.min(1,-y/h));
 const a=s.createLinearGradient(0,H*end,0,H*(end-(wet?.59:.87)));
 a.addColorStop(0,'#fff');a.addColorStop(.44,'#ffffff9a');a.addColorStop(1,'#ffffff00');
 s.globalCompositeOperation='destination-in';s.fillStyle=a;s.fillRect(0,0,W,H);
 g.save();g.scale(flip?-1:1,-(wet?.44:.59));g.beginPath();g.rect(x-4,-h-8,w+8,h+8);g.clip();
 const phase=wx*13+wy*17+(wet?t*1.9:0),start=Math.floor((1-end)*H);
 const al=g.globalAlpha*Math.min(opacity,1)*(ice?.49:wet?.33:.139);
 for(let i=start;i<H;i+=3){
   const src=H-i-Math.min(3,H-i),len=Math.min(3,H-i);
   const d=Math.sin(phase+i*3.7),q=Math.cos(i*.59+phase*1.4);
   g.globalAlpha=al*(.72+.23*q);
   g.drawImage(mirrorSurface,0,src,W,len,x+d*(wet?1.37:.34),y+h*src/H,w,h*len/H+.11)
 }
 g.restore()
};
})();
