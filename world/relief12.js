/* 그래픽 12차 둘째·셋째 묶음: 땅, 마을, 건물 (?gfx12=2 이상에서만 world/relief.js 대신 읽음). 761의 그림 한 번만 넘기기와 땅 나눠 그리기는 그대로. */
/* 손맛 온라인 · 입체감 (RELIEF). the lands above ground have depth: walls lit and shaded by the way they face, shadows as long as each building is
   tall, and a floor with height (rippled sand or standing grass, a raised square, sunken roads). Everything is made ahead (tools/build_relief.py) or painted into
   the ground once, so a frame costs what it did before. Tiles, walls, roads and where one can walk are not touched.
   Off: ?relief=0. Parts for a comparison: ?relief=b (buildings) g (ground) s (shadows) f (figures), any mix */
(function(){'use strict';
const m=/[?&]relief=([a-z0-9]*)/.exec(location.search),v=m?m[1]:'bgsf';if(!/[bgsf]/.test(v)||!window.FIELDART_META){window.RELIEF=null;return}
const NATURAL=!!window.HRM,WOODS=window.G12>2;/* 3 = forests and dungeons too */
const SECOND=NATURAL;
const BON=v.includes('b'),GON=v.includes('g'),SON=v.includes('s'),FON=v.includes('f'),META=window.FIELDART_META,TEX={};let left=0;
for(const k of['dbld1','dbld2','tbld1','tbld2','tbld1o','tbld2o','sbld'])META[k+'r']=META[k]||META[k.slice(0,-1)];/* same cells as the originals, which stay as they are */
const ONE=new Set(['house1','house2','inn','store','guard','hall'].map(k=>'art/town/'+k));for(const k of['smith','armor','potion','sage'])ONE.add('art/shop/low/'+k).add('art/shop/low/'+k+'-o');for(const k of['cottage','house1','house2'])for(const t of['ajar','open'])ONE.add('art/homes/'+k+'-'+t);
const THIRD=SECOND&&WOODS;
const FOURTH=SECOND;
const FIFTH=SECOND;
const SIXTH=SECOND;
const SEVEN=SECOND;
const EIGHT=SECOND;
const NINE=SECOND;
const TEN=SECOND;
const ELEVEN=SECOND;
const R=window.RELIEF={woods:WOODS,eleven:ELEVEN,horizon:TEN,meridian:NINE,harbor:EIGHT,lightscape:SEVEN,binding:SIXTH,living:FIFTH,regions:FOURTH,thorn:THIRD,sunbreak,understory:SECOND,ready:!GON,shades:SON,cat:c=>BON&&META[c+'r']?c+'r':c};
/* b760: a painted texture kept as a canvas, so it is handed to the graphics card once, while the game loads. As a picture it was handed over again whenever a piece of ground asked for it, and a
   phone stood still about 0.1 s each time. A card that lost its memory (phone in the background) gets it again from the file */
const onCard=(src,im)=>{const c=document.createElement('canvas'),w=c.width=im.naturalWidth||im.width,h=c.height=im.naturalHeight||im.height,put=i=>c.getContext('2d').drawImage(i,0,0,w,h);put(im);c.addEventListener('contextrestored',()=>{const g=new Image();g.onload=()=>put(g);g.src=src});return c};
if(GON)for(const[k,tl]of[['sand',6],['pave',4],['road',5],['grass',0],['dry',0],['dark',0],['snow',6],['rock',5],['path',5],['cob',4],...(NATURAL?[['grain',0]]:[]),...(SECOND?[['groundcover',0]]:[])]){left++;let q=0,custom=NATURAL&&['grass','dry','dark','path','grain','groundcover'].includes(k);
const get=()=>{const im=new Image();im.decoding='async';im.onload=async()=>{let b=im;try{b=await createImageBitmap(im)}catch(e){}/* unpacked once, away from the frames: a picture may be unpacked again each time a chunk uses it */TEX[k]={im:onCard(im.src,b),tl,custom};if(b!==im)b.close();if(!--left)R.ready=true};/* b684: one failed download used to leave the whole ground without its relief until the next visit: try again after 4, 15 and 60 s */im.onerror=()=>{
  // Missing optional sheets never block the original relief pass.
  if(k==='grain'||k==='groundcover'){if(!--left)R.ready=true;return}
  if(custom){custom=false;get();return}
  const w=[4,15,60][q++];if(w)setTimeout(get,w*1e3)};const smallAtlas=k==='groundcover'&&(matchMedia('(pointer:coarse)').matches||(navigator.deviceMemory||8)<4);im.src=custom?'art/natural/'+(smallAtlas?'groundcover-small':k)+'.webp?v=1':'art/field/rl_'+k+'.webp?v=1'+(q?'&r='+q:'')};get()}

// Natural 02. Reuse the existing static chunk cache and tile coordinates.
// groundcover.webp is an 8x8 atlas of native 2x decals. No per-frame scenery pass.
function patchMark(g,row,seed,x,y,size,opacity=1){
 const a=TEX.groundcover;if(!a)return;
 const prev=g.globalAlpha;
 g.globalAlpha=prev*opacity;
 const w=a.im.width/8,h=a.im.height/8;
 g.drawImage(a.im,(seed&7)*w,row*h,w,h,x-48*size,y-31*size,96*size,56*size);
 g.globalAlpha=prev
}
function stain(g,x,y,w,h,rgb,a){
 const p=g.createRadialGradient(0,0,0,0,0,1);
 p.addColorStop(0,'rgba('+rgb+','+a+')');p.addColorStop(.52,'rgba('+rgb+','+a*.56+')');p.addColorStop(1,'rgba('+rgb+',0)');
 g.save();g.translate(x,y);g.scale(w,h);g.fillStyle=p;g.fillRect(-1,-1,2,2);g.restore()
}
// Stonework in the same isometric plane as the square. Break up repeating cobbles with
// a run of dressed stones around the hearth and darker joints in the lee of the kerb.
function wornPlaza(q,E,x,y,r){
 q.save();q.translate(x,y);q.scale(1,.5);
 q.beginPath();q.arc(0,0,r,0,Math.PI*2);q.clip();
 const shade=q.createRadialGradient(0,0,0,0,0,r);
 for(const [t,a] of [[0,.46],[.23,.08],[.64,0],[.9,.08],[1,.42]])shade.addColorStop(t,'rgba(43,31,18,'+a+')');
 q.fillStyle=shade;q.fillRect(-r,-r,2*r,2*r);
 for(let n=0;n<46;n++){
   const a=n*2.39996,d=r*Math.sqrt(E.hash(n,765)),k=E.hash(n,155);
   stain(q,Math.cos(a)*d,Math.sin(a)*d,22+k*37,24+k*32,n%3?'47,39,19':'231,189,113',.08+k*.17)
 }
 if(ELEVEN&&r>100){
   // Hammered bronze leaves set in the outer kerb, eight points aligned to the sun.
   q.save();
   for(let i=0;i<8;i++){
      q.rotate(Math.PI/4);q.save();q.translate(r*.89,0);
      q.beginPath();q.moveTo(-14,0);q.lineTo(-1,-6);q.lineTo(12,0);q.lineTo(-1,6);q.closePath();
      q.fillStyle='#443426e6';q.fill();q.strokeStyle='#aa9268a0';q.lineWidth=1.7;q.stroke();
      q.beginPath();q.moveTo(-9,0);q.lineTo(-1,-3);q.lineTo(7,0);q.lineTo(-1,3);q.closePath();
      q.fillStyle=i%2?'#87917c':'#68786a';q.fill();q.strokeStyle='#ffe2a68c';q.lineWidth=1;q.stroke();
      q.restore()
   }
   q.restore()
 }
 const rad=Math.min(67,r*.44),num=24;
 for(let k=0;k<num;k++){
   const a=k*Math.PI*2/num,b=a+Math.PI*2/num-.018,s=E.hash(k,971);
   q.beginPath();q.arc(0,0,rad,a,b);q.arc(0,0,rad-12,b,a,true);q.closePath();
   q.fillStyle='hsla(38,16%,'+(37+17*s)+'%,.86)';q.fill();q.lineWidth=1.6;q.strokeStyle='#332818b0';q.stroke();
   q.beginPath();q.arc(0,0,rad-2,a,b);q.lineWidth=1.1;q.strokeStyle='#ffe3a963';q.stroke()
 }
 q.restore()
}
// Connect the interaction points to visible roads. Never infer entrances from sprite sizes.
function thresholds(g,E,px){
 const {T,N,O,DIRT,GR,STONE,i0,i1,j0,j1,hash}=E;
 const doors=E.BLD.filter(b=>b.door).map(b=>b.door);
 if(window.HOMES)for(const h of HOMES.list)if(h.door)doors.push({...h.door,ox:0,oy:1});
 for(const {x,y,ox,oy} of doors){
   if(x<i0-7||x>i1+7||y<j0-7||y>j1+7)continue;
   const a=x-.64*ox,b=y-.64*oy;
   let best=7.8,goal=null;
   for(let j=Math.floor(y)-6;j<=y+6;j++)for(let i=Math.floor(x)-6;i<=x+6;i++){
     const q=j*N+i;if(T[q]!==DIRT&&T[q]!==STONE)continue;
     const u=i+.5-a,v=j+.5-b,f=u*ox+v*oy;
     if(f<.65||O[q])continue;
     const d=Math.hypot(u,v)+Math.abs(u*oy-v*ox)*.34;if(d>=best)continue;
     let ok=true;for(let t=.14;t<1;t+=.13){
       const z=Math.floor(b+v*t)*N+Math.floor(a+u*t);
       if(![GR,DIRT,STONE].includes(T[z])||O[z]&&O[z]!==6&&O[z]!==13){ok=false;break}
     }
     if(ok){best=d;goal=[u,v]}
   }
   const [u,v]=goal||[ox*1.32,oy*1.32],len=Math.hypot(u,v),n=Math.ceil(len*3.8);
   const seed=Math.floor(a*109+b*89);
   for(let k=0;k<=n;k++){
     const t=k/n,m=.16*Math.sin(Math.PI*t),[X,Y]=px(a+u*t+oy*m,b+v*t+ox*m);
     patchMark(g,5,seed+k,X,Y,.87+.27*hash(seed,k),.81);
     if(k%3===1)patchMark(g,3,seed+k,X+(hash(seed,k)-.5)*33,Y+2,.57,.75)
   }
   for(let k=0;k<Math.min(6,Math.floor(len*2.6));k++){
     const t=(k+.64)/(len*2.6),[X,Y]=px(a+u*t+oy*.12,b+v*t+ox*.12);
     patchMark(g,4,seed+k,X+hash(k,seed)*5-2,Y,1.27-.09*k,.95)
   }
 }
}
// World address controls both colony distribution and the choice of stamp.
// Extend sampling beyond the chunk, then clip by its own canvas.
// Patches of open canopy in world coordinates, shared by terrain and the feet.
function sunbreak(noise,u,v){
  const l=noise(u/6.4,v/6.4,753)*.5+noise(u/2.7,v/2.7,529)*.35+noise(u/1.33,v/1.33,377)*.15;
  const a=Math.max(0,Math.min(1,(l-.29)*2.48));
  return a*a*(3-2*a)
}
// Low thorn runners. Each variant is baked once, then stamped into the ground cache.
// A crooked wooden stem, paired leaves, sunward leaf rims, and a few amber berries.
const runners=[];
function runner(hash,n){
 if(runners[n])return runners[n];
 const c=document.createElement('canvas');c.width=FOURTH?312:208;c.height=FOURTH?162:108;
 const g=c.getContext('2d');if(FOURTH)g.setTransform(3,0,0,3,156,112.5);else g.setTransform(2,0,0,2,104,75);
 let tick=0;const r=()=>hash(n*341+84,tick++*7+5);
 const ellipse=(x,y,a,b,ang,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,a,b,ang,0,Math.PI*2);g.fill()};
 const leaf=(x,y,a,l,lit)=>{
   const w=l*(.17+.13*r());g.save();g.translate(x,y);g.rotate(a);
   const side=(p,f)=>{g.fillStyle=f;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.34,w*p,l,-w*.32);g.quadraticCurveTo(l*.47,-w*.23,0,0);g.fill()};
   side(1.7,lit?'#4d6430':'#203c2a');side(-1.72,lit?(r()<.3?'#c9ca6c':'#889f4c'):(r()<.37?'#72935d':'#497752'));
   g.restore()
 };
 const fruit=n%4===1||n===8||(FOURTH&&n%5===2);
 stain(g,1,2,35,9,'12,24,15',.37);
 const lean=n%2===0?-1:1;
 for(let j=0;j<4;j++){
   const side=(j%2===0?1:-1)*lean,len=(9+r()*25)*(side===lean?1:.61),h=4+r()*11,dy=r()*9-3,x0=r()*13-6.5;
   const pitch=r()*1.34+.03,bend=.3+r()*.67;
   const point=t=>[x0+side*len*t,dy-h*t*(bend*3.4*(1-t)+pitch)+Math.sin(t*7+j)*1.1];
   const [x,y]=point(0);
   g.lineCap='round';
   for(const [off,w,color] of [[.9,1.8,'rgba(22,26,16,.78)'],[0,1.13,'#65472c'],[-.45,.43,'#ac9058']]){
     g.beginPath();g.moveTo(x,y+off);
     for(let t=1;t<=12;t++){const [a,b]=point(t/12);g.lineTo(a,b+off)}
     g.strokeStyle=color;g.lineWidth=w;g.stroke()
   }
   for(let k=1;k<=8;k++){
     const [a,b]=point((k+r()*.54)/9),sg=k%2?1:-1;
     if(k===4||k===7){
       g.fillStyle='#c29e66';g.beginPath();g.moveTo(a-1.1,b);g.lineTo(a+1,b);g.lineTo(a-side*1.35,b-2.7);g.fill()
     }
     const ang=side===1?0:Math.PI;
     leaf(a,b,ang+sg*side*(.47+r()*.87),3.7+4.7*r(),(n%3===0||r()>.74)&&b<-4);
     if(k%3!==0)leaf(a,b,ang-sg*side*(.68+r()*.82),3.3+3.4*r(),r()<.24);
     if(fruit&&k===5&&j!==1){
       for(const [ox,oy] of [[-.8,1.1],[1,-.7]]){
         ellipse(a+ox,b+oy+.53,1.48,1.75,.12,'#482c1d');
         ellipse(a+ox,b+oy,1.22,1.37,.12,'#d4731c');
         ellipse(a+ox-.32,b+oy-.53,.72,.66,0,'#ffdb7e')
       }
     }
   }
 }
 for(let k=0;k<32;k++){
   const a=r()*29-14,b=r()*6-1;
   leaf(a,b,-.28-r()*2.61,2+r()*5,k%5===0)
 }
 return runners[n]=c
}
function thornBed(g,E,i,j,X,Y,x,y,s,z,v,tree,rock,o){
 const {hash,noise,N,T,DIRT}=E,q=j*N+i,l=sunbreak(noise,i+.5,j+.5);
 const verge=T[q-1]===DIRT||T[q+1]===DIRT||T[q+N]===DIRT||T[q-N]===DIRT;
 const edge=verge||tree||rock||o===13;
 // Sunlit clearings have gaps in the turf. Connect the clumps in the cooler hollows.
 const spread=noise(i/3.15,j/3.15,531),d=hash(s,301);
 if(tree||rock){
   stain(g,X+3,Y+1,43+v*17,17,'19,32,20',.44);
   patchMark(g,5,s,X-3,Y+2,1.4,.74);
   patchMark(g,3,s,X+8,Y+5,.73,.62)
 }else if(o===13){
   patchMark(g,5,s,X,Y+2,.94,.56)
 }else if(!o&&(spread<.32||l>.83)&&z<.53){
   patchMark(g,5,s,x,y,1.05+v*.8,.36+.42*l);
   if(v<.23)patchMark(g,3,s,x-9,y+3,.54,.55)
 }
 if(!o&&l>.53&&z>.49&&spread<.68){
   stain(g,x,y,26+v*28,11+v*9,'234,193,96',.07+.14*(l-.5));
 }
 if((tree&&d<.86)||(rock&&d<.63)||(verge&&d<.13)||(o===13&&d<.35)||(!o&&spread>.55&&z<.018+.31*(spread-.55))){
   const a=(tree||rock?X:x)+(tree||rock?(v>.5?-15:15):0),b=tree||rock?Y+4:y;
   const k=(tree?.89:rock?.76:verge?.62:.57)+hash(q,47)*.29-(FOURTH?.07:0);
   const n=Math.floor(hash(s,825)*16),prev=g.globalAlpha;
   g.globalAlpha=prev*(.85+.15*l);
   g.drawImage(runner(hash,n),a-52*k,b-37.5*k,104*k,54*k);
   if(tree||d<.055){
     const h=k*.56;
     g.drawImage(runner(hash,(n+3)%16),a+(v>.5?30:-30)-52*h,b+4-37.5*h,104*h,54*h)
   }
   g.globalAlpha=prev
 }
 if((edge&&v<.78)||(!o&&z<.06)){
   const a=edge?X:x,b=edge?Y:y;
   for(let t=0;t<5;t++){
     const U=a+(hash(s,t+16)-.5)*53,V=b+(hash(t+18,s)-.5)*20,w=.7+hash(s,t+50)*1.9;
     g.beginPath();g.ellipse(U,V,w,.4+w*.18,hash(t,s)*1.73-.86,0,6.284);
     g.fillStyle=t%3===0?'rgba(209,152,62,.63)':t%2?'rgba(133,94,48,.61)':'rgba(198,183,92,.51)';g.fill()
   }
 }
}

// Natural 04. Shared regional art direction. Profiles are independent of creature and gear IDs.
// key, ground shadows / reflected sun / low plants, relief, contact softness, seed scatter.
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
const spots=new Map();
R.touch=(g,p,x,w,h,z)=>{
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
// Calculate the extent of the roof over the visible masonry, not the bounds
// of a rectangular sprite. Generate once per facade, including mirrored shops.
function houseShadow(W,H,bed,bottom,p,mirror){
 const cold=p.key==='winter'||p.key==='snow',sand=p.key==='clay'||p.key==='sand';
 const tone=cold?'34,54,90':sand?'71,36,15':p.key==='ember'?'30,10,16':'16,21,24';
 const top=Math.max(0,Math.floor(bottom-H*.46)-7);
 const c=document.createElement('canvas');c.width=W+Math.ceil(H*.75)+5;c.height=bottom-top+Math.ceil(H*.34)+7;
 const g=c.getContext('2d');g.translate(0,-top);
 const coord=u=>mirror?W-1-u:u;
 const row=[];
 for(let j=0;j<W;j++){
   const x=coord(j),b=bed[x],t=bed.sky[x];if(b<bottom-H*.43||t>=b-3)continue;
   row.push([j,b,b-t])
 }
 // Sweep adjacent contours into strips, with a wider penumbra at roof height.
 for(const k of [-1,0,1]){
   const a=.535+k*.053,v=.218+k*.035;
   g.beginPath();
   for(let i=1;i<row.length;i++){
     const [x0,y0,h0]=row[i-1],[x,y,h]=row[i];
     if(x-x0>5||Math.abs(y-y0)>H*.25)continue;
     g.moveTo(x0,y0-2);g.lineTo(x+.5,y-2);g.lineTo(x+.5+a*h,y+v*h);g.lineTo(x0+a*h0,y0+v*h0);g.closePath()
   }
   g.fillStyle='rgba('+tone+','+(k===0?.149:.085)+')';g.fill('nonzero')
 }
 return {c,top}
}
// Two rows of embroidered cloth, the pole and the existing lantern share
// the same pivot. The sun is the one mounted on the square's meridian dial.
const regalia=new Map();
function standard(p){
 const code=p.key;
 if(regalia.has(code))return regalia.get(code);
 const c=document.createElement('canvas');c.width=72;c.height=144;
 const g=c.getContext('2d');g.scale(4,4);
 const cols=code==='sol'?['#0e3027','#4c876b','#244c3f']:code==='port'?['#112f42','#54819b','#1c4558']:code==='dawn'?['#461923','#a74432','#722a28']:['#212744','#536e99','#354976'];
 const line=(coords,color,w,fill=false)=>{
   g.beginPath();coords.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
   if(fill){g.fillStyle=color;g.fill()}else{g.lineWidth=w;g.strokeStyle=color;g.stroke()}
 };
 const trim='#d8b260',gleam='#ffdfa0',fold=g.createLinearGradient(2,0,16,0);
 for(let i=0;i<5;i++)fold.addColorStop(i/4,cols[[0,1,2,1,0][i]]);
 const cloth=[[2,2],[16,2],[16,31],[9,27.5],[2,31],[2,2]];
 line(cloth,'#211914',1.4);line(cloth,fold,0,true);
 for(let k=0;k<38;k++){const y=3+k*.635;line([[2,y],[15.7,y+(k%5)*.12]],k%2?'#140c1641':'#ffeaae1e',.32)}
 line([[3,3],[3,29],[9,26],[15,29],[15,3]],trim,.59);
 for(const h of [5,23.8])line([[3.2,h],[15,h]],trim,.51);
 for(const x of [3.4,9,14.6]){
   line([[x,29.1-(x===9?2.3:0)],[x,32-(x===9?2.3:0)]],'#815330',1.2);
   line([[x-.34,31],[x,33],[x+.45,31]],gleam,.56)
 }
 g.save();g.translate(9,14.5);g.scale(.86,1.23);
 for(let j=0;j<8;j++){
   g.rotate(Math.PI*.25);
   line([[-1.4,-3],[0,j%2?-5:-6.5],[1.4,-3]],j%2?trim:gleam,0,true)
 }
 g.beginPath();g.arc(0,0,3.14,0,6.284);g.fillStyle='#dfab50';g.fill();
 g.beginPath();g.arc(.23,.24,2,0,6.284);g.fillStyle=cols[0];g.fill();
 line([[0,-1.9],[1,0],[0,1.8],[-1,0]],gleam,0,true);g.restore();
 regalia.set(code,c);return c
}
R.standard=(g,x,y,i,j,p,time,alpha)=>{
 if(!p||!['sol','dawn','port','winter'].includes(p.key))return;
 const a=Math.sin(time*1.8+i*.8+j*.41),v=standard(p);
 g.save();g.globalAlpha*=alpha;g.translate(x,y-41);
 g.fillStyle='#2a1c12';g.fillRect(-16,-1,17,2.3);
 g.fillStyle='#b9874f';g.fillRect(-16,-.64,17,.66);
 g.fillStyle='#debb74';g.beginPath();g.arc(-16,0,1.4,0,6.28);g.fill();
 g.transform(1,0,.063*a-.036,1,0,0);
 g.drawImage(v,-15,-.5,14.2,27);g.restore()
};
// Jet paths follow the three visible bronze spouts in the painted dial.
R.fountain=(g,w,h,t,night)=>{
 const jets=[[174,199,163,278],[286,199,299,283],[302,157,315,224]];
 g.save();g.translate(-.5*w,-h);g.scale(w/480,h/434);
 g.globalCompositeOperation='screen';g.lineCap='round';
 for(let k=0;k<3;k++){
   const [x,y,tx,ty]=jets[k],s=t*1.29+k*.37;
   const alpha=g.globalAlpha;
   g.globalAlpha*=k===2?.62:1;
   const X=a=>x+(tx-x)*a+Math.sin(4*s+8*a)*.88;
   const Y=a=>y+(ty-y)*(.15*a+.85*a*a);
   for(let n=0;n<7;n++){
     const a=(s*.79+n*.143)%1,b=Math.min(1,a+.07+.048*Math.cos(n+s*4)),dx=2.6*Math.sin(n*2.6+s*4);
     g.lineWidth=1.25+1.3*(1-a);g.strokeStyle=n%3?'#bde6f4b0':'#f7ffffd7';
     g.beginPath();g.moveTo(X(a)+dx,Y(a));g.lineTo(X(b)+dx,Y(b));g.stroke()
   }
   for(let n=0;n<3;n++){
     const a=(s*.91+n/3)%1,r=4+22*a;
     g.beginPath();g.strokeStyle='rgba(187,239,245,'+(.72*(1-a))+')';g.lineWidth=1.9-a;
     g.ellipse(tx,ty,r,r*.43,0,n*2,n*2+4.85);g.stroke()
   }
   for(let n=0;n<11;n++){
     const a=(s*1.82+n*.463)%1,v=n*4.2;
     const px=tx+Math.cos(v)*a*17,py=ty+Math.sin(v)*a*8-39*a*(1-a);
     g.fillStyle=n%2?'#bff6ffbc':'#f4fffde1';g.fillRect(px,py,2.1,2.9)
   }
   g.globalAlpha=alpha
 }
 stain(g,231,223,147,69,'47,162,183',.12+.13*night);
 g.restore()
};
// The mark follows the foot in world space. Camera movement, a new floor
// and an airborne pose must not create a footfall.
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
 for(let j=0;j<c;j++){
   const a=s.a+Math.PI+Math.sin(j*2+s.seed)*1.55;
   const r=(1+f*10)*(.55+.086*j),X=Math.cos(a)*r,Y=Math.sin(a)*r*.55-(8+3*(j%4))*f*(1-f);
   g.fillStyle=colors[(j+1)%3];g.beginPath();g.ellipse(X,Y,soil===0?1.75:1.14,.63,a+f*3,0,6.284);g.fill()
 }
 g.restore();return c
};
R.sun=1;
R.rock=(g,s,X,Y,p,m,r,nk)=>{
 const cold=p&&/^(snow|winter|ice|aquifer|vein|cave|throne|depth|moon)$/.test(p.key);
 const dry=p&&/^(waste|sand|clay|cinder|ember|forge|camp)$/.test(p.key);
 const flip=m>.54,w=.84+.32*r,h=.75+.42*m,skew=(r-.5)*.23;
 const im=crown(s.c,Math.floor(((r*7+m*5)%1)*4),cold,dry);
 R.project(g,s.c,X,Y,s.w*w,s.h*h,s.ax*w,s.ay*h,1,flip,p,.35*(1-.58*nk));
 g.save();g.transform(flip?-w:w,0,skew,h,X,Y);g.drawImage(im,-s.ax,-s.ay,s.w,s.h);g.restore()
};
R.brokenSlab=(g,x,y,seed,hash)=>{
 const r=hash(seed,1263),v=r<.5?-1:1;
 g.save();g.translate(x,y);
 stain(g,0,0,25,10,'23,20,16',.46);
 stamp(g,'slabgrit',seed,hash,0,0,.54+.39*r,.88);
 if(r<.47)stamp(g,'ivy',seed+1,hash,9*v,1,.45+.3*r,.83);
 g.restore()
};
// Edge materials are anchored in tile space, including the diagonal
// rail connections at the airfields. The walk mesh is left alone.
// Tenth pass: material accumulating against silhouettes. All coordinates use tile seeds.
function materialVerge(g,E,i,j,x,y,p,t,tree,stone,o,m,r){
 const {T,N,layer,hash}=E,k=p.key,q=i+j*N;
 const ice=t===11||t===12||t===13||layer===4,fire=t===9||k==='forge',dry=t===4||t===6||k==='clay';
 const H=a=>hash(i*43+a*13,j*71-a*23);
 if(ELEVEN&&p.dust&&t!==2&&t!==3&&t!==8){
   // World-anchored deposits cluster on the sheltered side of rocks and roots.
   if(!o&&t!==5&&t!==1&&H(482)<.16){
     const cool=/^(cave|throne|ice|vein|snow|winter)$/.test(k),dryland=/^(sand|clay|spring|waste)$/.test(k),hotland=/^(cinder|forge|ember)$/.test(k);
     const cave=!!layer,wet=k==='aquifer'||k==='port'||k==='spring';
     const X=x+(m-.48)*38,Y=y+(r-.5)*17;
     const root=H(433),density=3+Math.floor(root*5);
     g.save();g.translate(X,Y);
     if(dryland){
       // Ripple shadows die off along the lee of the dune.
       g.rotate(-.16+.13*Math.sin(Y*.02));
       for(let j=0;j<3;j++){
        const w=18+H(220+j)*28,yy=3.1*j;
        g.beginPath();g.moveTo(-w*.45,yy);g.quadraticCurveTo(0,yy-4.8,w*.63,yy);
        g.strokeStyle='rgba(91,52,26,.23)';g.lineWidth=1.2;g.stroke();
        g.translate(0,-.9);g.strokeStyle='rgba(250,210,142,.47)';g.lineWidth=.8;g.stroke();g.translate(0,.9)
       }
     }
     if(!dryland||root>.72){
      stain(g,0,1,14,4,p.dust.join(','),.53);
      for(let a=0;a<density;a++){
       const dx=(H(610+a)-.5)*18,dy=(H(640+a)-.5)*7;
       const z=(.39+H(633+a))*(cool?3.8:cave?2.4:hotland?1.3:3.5);
       const tilt=(H(618+a)-.52)*6+(dryland?3:0);
       g.fillStyle=palette(p.dust,.91);g.beginPath();g.moveTo(dx-2,dy+1);g.lineTo(dx+tilt,dy-z);g.lineTo(dx+1,dy+.7);g.fill();
       g.fillStyle=palette(p.leaf,.91);g.fillRect(dx+tilt*.52,dy-z*.66,1.4,z*.6);
       g.fillStyle=hotland?'#f98637bf':wet?'#8ecbb795':cool?'#ddf2ffe8':palette(p.edge,.86);
       if(cave||cool||a%3===0)g.fillRect(dx+tilt-.3,dy-z-1,1.4+root,1.23)
      }
     }
     g.restore()
   }
   if(tree||stone){
     const sz=(tree?16:10)+m*8;
     stain(g,x+sz*.42,y+sz*.19,sz*1.8,sz*.64,p.dust.join(','),.39);
     const old=g.globalAlpha;
     for(let n=0;n<8;n++){
       const a=H(n+160)*5.4-.9,d=(.53+H(n+176)*.85)*sz;
       const X=x+Math.cos(a)*d,Y=y+Math.sin(a)*.38*d+.8,s=.65+H(n+198)*2.6;
       g.globalAlpha=old*(.35+.43*H(n+220));g.fillStyle=palette(p.dust,1);
       g.fillRect(X,Y,s+1,1.24);
       g.fillStyle=palette(p.edge,1);g.fillRect(X,Y-.64,s,.77)
     }
     g.globalAlpha=old
   }else if(!o&&!layer&&(t===4||t===11||t===12||t===9)&&H(208)<.34){
     const u=x+(m-.5)*30,v=y+(r-.5)*14;
     const theta=.15*Math.sin((u-v)*.012)+.09;
     g.save();g.translate(u,v);g.rotate(-theta);
     for(let n=0;n<3;n++){
       const a=H(310+n)*10-6,d=6+H(345+n)*18,b=n*2.1;
       for(let l=0;l<2;l++){
         g.beginPath();g.moveTo(a,b+l*.8);g.quadraticCurveTo(a+d*.52,b-1.7+l*.8,a+d,b+l*.8);
         g.lineWidth=l?.67:.88;g.strokeStyle=palette(l?p.edge:p.dust,l?.36:.27);g.stroke()
       }
     }
     g.restore()
   }
 }
 if(!layer&&t===9){
  for(const n of [1,-1,N,-N])if(T[q+n]===8){
   const u=n===1||n===-N?1:-1,v=n>0?1:-1;
   stain(g,x+u*14,y+v*7,45,23,'252,88,12',.48);
   for(let b=0;b<10;b++){
    const z=H(b+n)-.5,a=x+u*(16+29*z),c=y+v*(8-14*z),s=1+H(b+73)*4;
    stain(g,a,c,s*2,s,'42,14,14',.83);g.fillStyle=b%4?'#723424':'#ffa135';g.fillRect(a-s*.5,c,s,.84)
   }
  }
 }
 // Sand blown across ruined flagstones, including their exposed corners.
 if(!layer&&t===5){
  for(const n of [1,-1,N,-N]){
   if(T[q+n]!==4&&T[q+n]!==6&&T[q+n]!==0)continue;
   const u=n===1||n===-N?1:-1,v=n>0?1:-1;
   for(let l=0;l<4;l++){
    const z=(l+H(l+n))*.25-.5,a=x+u*(16+32*z),b=y+v*(8-16*z);
    stain(g,a,b,13+H(l+47)*10,6+H(l)*6,T[q+n]===0?'86,92,49':'162,119,78',.18+.15*H(n*5+l));
    if(H(34+l+n)>.75)stamp(g,'limestone',q+l,hash,a,b,.25+.36*m,.72)
   }
  }
 }
 if(!(tree||stone||o===8||o===21||o===18||layer&&o))return;
 const a=x+(r-.5)*20,b=y+2+5*m;
 const tone=ice?'45,73,105':dry?'86,46,26':fire?'35,12,18':'23,32,19';
 stain(g,a+5,b,tree?36:22,tree?13:8,tone,.38);
 const c=ice?['#748fa4','#adc9dc','#edfaff']:dry?['#724832','#b7895c','#edc885']:fire?['#321923','#743123','#ec7632']:layer?['#24252b','#585860','#99968a']:['#302b15','#857039','#c3aa59'];
 g.save();g.translate(a,b);g.globalAlpha*=.73;
 for(let l=0;l<(tree?21:10);l++){
  const d=H(80+l)*6.283,v=H(170+l),u=(tree?39:24)*v;
  const X=Math.cos(d)*u,Y=Math.sin(d)*u*.43,z=.65+H(41+l)*1.77;
  const dx=z*Math.cos(4*d),dy=z*.59*Math.sin(4*d);
  g.fillStyle=c[0];g.fillRect(X-z,Y+.54,z*1.86,.82);
  g.fillStyle=c[l%3?1:2];g.beginPath();g.moveTo(X-dx,Y-dy);g.quadraticCurveTo(X+dy,Y-dx,X+dx,Y+dy);g.quadraticCurveTo(X-dy,Y+dx*.69,X-dx,Y-dy);g.fill()
 }
 if(tree&&!layer&&!dry&&!ice&&!fire){
  // A few curling roots, shaded on their downhill edge.
  for(let l=0;l<3;l++){
   const d=(l-1)*1.19+H(l)*.64-.32,X=Math.sin(d)*(15+18*r),Y=Math.cos(d)*(6+6*m);
   for(let s=0;s<3;s++){
    g.beginPath();g.moveTo(x-a,y-b+1-s*.62);g.quadraticCurveTo(X*.25,Y*.9+2-s*.68,X,Y+1-s*.64);
    g.lineWidth=[3.1,2.2,.72][s];g.strokeStyle=['#171d13','#493725','#9a8250'][s];g.stroke()
   }
  }
 }
 g.restore()
}
// Irregular foundation stones accumulate earth, moss and snow behind the facade.
function sill(g,bed,x1,x2,bottom,depth,ice,arid,ash,rnd){
 const colors=ice?['#52657c','#98b0c9','#eef9ff']:arid?['#6e3926','#b4764a','#e3b376']:ash?['#291b22','#573735','#a06948']:['#393629','#70694e','#aca37b'];
 for(let i=x1+3;i<x2-5;){
   const w=3+Math.floor(9*rnd()),b=bed[i],d=bed[i+w];i+=w+1;
   if(!d||b<bottom-depth*.66||Math.abs(b-d)>w*.82||rnd()<.25)continue;
   const h=1.4+rnd()*3.6;
   g.save();g.globalAlpha*=ice?.79:.56;g.translate(i-w,b-.7);g.transform(1,(d-b)/w,0,1,0,0);
   stain(g,w*.5,h,w*1.8,h+3,'29,25,19',.48);
   for(let z=0;z<3;z++){
    g.fillStyle=colors[z];const y=h-z*.83;
    g.beginPath();g.moveTo(-.5,y-2);g.lineTo(.5,y);g.lineTo(w*.72,y+.49);g.lineTo(w,y-.7);g.lineTo(w-1,y-3);g.closePath();g.fill()
   }
   if(!arid&&!ash&&!ice&&rnd()<.66){
    for(let n=0;n<8;n++){
     g.fillStyle=n%3?'#414826':'#859044';g.fillRect(rnd()*w,rnd()*2+h-1,1.7,1)
    }
   }
   g.restore()
 }
}


function undergrowth(g,E,i,j,x,y,s,p,o,t,tree,stone,wall,m,r){
 const {T,N,O,hash,layer,noise}=E,q=j*N+i,k=p.key;
 const h=n=>hash(i*19+71*n,j*73+13*n);
 const cast=(type,a,b,size,weight,num=0)=>stamp(g,type,s+num,hash,x+a,y+b,size,weight);
 const frost=t===11||t===12||t===13||layer===4,hot=k==='cinder'||k==='forge'||k==='ember',sea=k==='spring'||k==='port'||k==='aquifer';
 const dry=t===4||t===6||k==='clay'||k==='sand';
 if(layer){
   const paved=t===3||t===5;
   const kind=frost?'traceIce':hot?'pumice':sea||k==='mine'||k==='depth'?'orechip':'slabgrit';
   if(paved){
     // Dress broken joints where quarried slabs meet exposed earth.
     for(const n of [1,-1,N,-N]){
       if(T[q+n]===3||T[q+n]===5||E.skip(q+n))continue;
       const offset=h(12+n)-.5,a=(n===1||n===-N?16:-16),b=n>0?8:-8;
       const dx=a*(1+offset*1.39),dy=b*(1-offset*1.39);
       if(h(n)<.38)continue;
       stain(g,x+dx,y+dy,19+13*m,7+6*r,hot?'38,19,17':frost?'38,56,73':'18,20,21',.52);
       cast(kind,dx,dy,.39+h(n*3)*.48,.72,n);
       if(h(n*47)>.62)cast(hot?'emberbed':frost?'rime':k==='crypt'?'ivy':sea?'quartzbed':'scree',dx+6,dy-1,.48+.42*m,.68,n+1)
     }
   }
   if((wall||stone||o===21)&&h(5)<.53){
     const dx=(m-.5)*40,dy=3+r*5;
     cast(kind,dx,dy,.69+h(9)*.48,.92,3);
     if((sea||k==='depth')&&h(6)<.66)cast('bell',dx,dy,.44+.36*r,.86,6)
   }
   return
 }
 if(o===8){
   const neighbour=(a,b)=>O[q+b*N+a]===8;
   for(const [a,b]of [[1,0],[0,1],[1,1],[1,-1]]){
     if(!neighbour(a,b)||b&&a&&(neighbour(a,0)||neighbour(0,b)))continue;
     const u=(a-b)*32,v=(a+b)*16;
     for(let l=0;l<5;l++){
       const f=(l+.25+h(l)*.5)/5,X=x+u*f,Y=y+v*f;
       stain(g,X+2,Y+1,12,4.5,frost?'43,66,99':dry?'71,36,23':'28,23,13',.29);
       if(frost){
         const w=2.8+h(l+8)*7;
         stain(g,X-1,Y+1,w*1.3,w*.54,'141,169,201',.76);
         stain(g,X-2,Y,w,w*.4,'229,244,255',.88)
       }
     }
     if(h(1)>.21)cast(frost?'frostbed':dry?'silt':hot?'pumice':k==='port'?'seafern':'hazel',u*.5,v*.5+2,.39+r*.36,.83)
   }
 }
 if(frost){
   if((tree||stone||o===8||o===11)&&t!==13){
     cast('traceIce',9*(m-.5),3,.54+.3*r,.74);
     for(let l=0;l<4;l++){
       const dx=24*h(l)-12,w=7*h(l+4)+6;
       stain(g,x+dx,y+3,w,w*.42,'204,224,239',.84);
       stain(g,x+dx-1.8,y+1.8,w*.81,w*.31,'237,250,255',.79)
     }
   }
   return
 }
 if(t===3||t===5||o===9||o===10)return;
 if(hot){
   if((stone||tree||o===4||t===9&&m<.019)&&h(7)<.62){
     cast('pumice',(r-.5)*34,3,.57+.51*h(6),.88);
     if(m<.56)cast('embersage',(r-.5)*49,2,.38+.35*h(11),.89,5)
   }
   return
 }
 const edge=t===0&&(T[q-1]===1||T[q+1]===1||T[q+N]===1||T[q-N]===1);
 const bramble=k==='thorn',moon=k==='moon'||k==='web'||k==='high',brush=tree||stone||o===5||o===15||o===22;
 const a=(h(1)-.5)*29,b=(h(7)-.5)*13;
 if(dry&&k!=='spring'){
   if(brush||o===3||o===18){
     cast('limestone',a,4,.72+.32*r,.82);
     if(h(4)<.7)cast('flax',a*1.78,4,.42+.45*r,.9)
   }
   return
 }
 const kind=sea?'seafern':moon?'bell':bramble?(TEN&&h(37)<.51?'fern':'sorrel'):k==='camp'||k==='orc'||k==='waste'?'flax':'hazel';
 if((t===0||k==='spring'&&brush)&&(brush||edge||o===13||o===6||o===19||!o&&m<.048)){
   const l=noise(i*.39,j*.39,917);
   if(l+.27*r<(brush?.42:edge?.58:.77))return;
   const width=brush?.61+.56*h(3):.41+.32*r,dy=brush?4:b;
   stain(g,x+a,y+dy,39*width,16*width,bramble?'23,42,21':'44,41,19',.28);
   cast(kind,a,dy,width,.71+.2*h(11));
   if(brush&&h(2)<.37)cast(kind,a>0?-20:20,b,.46+.32*h(10),.85,1);
   if(bramble&&h(6)<.51)cast('fern',a+9,dy+2,.72,.94,3)
 }
}
function silverwork(g,hash){
 g.save();g.lineCap='round';
 for(let n=0;n<12;n++){
   g.rotate(Math.PI/6);
   const a=n%3===0;
   for(const d of [-1,1]){
     for(let i=0;i<2;i++){
       g.strokeStyle=i?'#aabcca':'#222735';g.lineWidth=i?1.2:3.15;
       g.beginPath();g.moveTo(0,73);g.bezierCurveTo(d*3,80,d*14,77,d*17,90);
       g.quadraticCurveTo(d*6,91,0,73);g.stroke()
     }
     g.fillStyle='#b6a17a';g.beginPath();g.arc(d*7,78,1.46,0,6.283);g.fill()
   }
   if(!a)continue;
   stain(g,0,109,25,26,'61,159,209',.39);
   for(const [r,c]of [[8,'#1e2536'],[6,'#d7ba86'],[4.6,'#274966'],[3,'#86e3ec']]){
     g.fillStyle=c;g.beginPath();g.moveTo(0,111-r*1.62);g.lineTo(r,111);g.lineTo(0,111+r*1.62);g.lineTo(-r,111);g.fill()
   }
   g.fillStyle='#fff8c3';g.fillRect(-2,107,2.65,3)
 }
 for(let n=0;n<60;n++){
   const a=n*Math.PI/30,r=57.5;
   g.fillStyle=n%5?'#91aabf':'#dac288';g.beginPath();g.arc(Math.cos(a)*r,Math.sin(a)*r,n%5?.97:2.26,0,6.284);g.fill()
 }
 for(let n=0;n<37;n++){
   const angle=hash(9,n)*6.28;
   g.rotate(angle);const a=136+hash(n,55)*14;
   g.strokeStyle='#202131a6';g.lineWidth=1.8;
   g.beginPath();g.moveTo(0,a+9);g.lineTo(3,a);g.lineTo(-1,a-3);g.lineTo(5,a-6);g.stroke();
   g.rotate(-angle)
 }
 g.restore()
}

// Natural 08. Capture only the silhouette below the water-facing rail, once per
// heading. A sloping hull meets the water at a different y for every column.
const waterCasts=new WeakMap();
function keel(v){
 const W=Math.ceil(v.w),H=Math.ceil(v.h),depth=48;
 if(W<8||H<8||W>900||H>900)return null;
 const src=document.createElement('canvas');src.width=W;src.height=H;
 const t=src.getContext('2d',{willReadFrequently:true});t.drawImage(v.c,0,0,W,H);
 const px=t.getImageData(0,0,W,H).data,yline=new Int16Array(W).fill(-1);
 let end=0;
 for(let x=0;x<W;x++){
   for(let y=H-1;y>=1;y--){
     const i=(y*W+x)*4;
     if(px[i+3]<140||px[i+3-4*W]<72)continue;
     end=Math.max(end,y);yline[x]=y;break
   }
 }
 const top=Math.floor(Math.max(v.ay*.77,end-H*.31)),L=end-top+depth;
 if(L<=0)return null;
 const dest=document.createElement('canvas');dest.width=W;dest.height=L;
 const g=dest.getContext('2d'),d=g.createImageData(W,L),b=d.data;
 for(let x=1;x<W-1;x++){
   const foot=yline[x];if(foot<top||yline[x-1]<top||yline[x+1]<top)continue;
   const k=(foot-top)*W+x,drift=2*Math.sin(x*.15)+Math.sin(x*.37);
   for(let j=0;j<depth;j++){
     const y=foot-Math.floor(j*2.55+Math.sin(x*.081+j*.61)*1.7);
     if(y<0||y>=H)continue;
     const idx=(y*W+x)*4,a=(k+j*W)*4,s=.5+.5*Math.sin(2.7*j+drift);
     const opacity=(1-j/depth)**1.72*(.32+.32*s);
     const edge=j<2?0.32:1;
     b[a]=px[idx]*.86*edge+8;b[a+1]=px[idx+1]*.78*edge+22;b[a+2]=px[idx+2]*.72*edge+27;
     b[a+3]=opacity*px[idx+3];
     if(j===2&&s>.65){b[a]=188;b[a+1]=210;b[a+2]=184;b[a+3]=102}
   }
 }
 g.putImageData(d,0,0);src.width=0;
 return {dest,W,L,top}
}
R.wake=(g,v,time)=>{
 let pic=waterCasts.get(v.c);
 if(pic===undefined){
   try{pic=keel(v)}catch(error){if(error.name!=='SecurityError')throw error;pic=null}
   waterCasts.set(v.c,pic)
 }
 if(!pic)return;
 const {dest,W,L,top}=pic;
 g.save();g.imageSmoothingQuality='low';
 for(let y=0;y<L;y+=4){
   const h=Math.min(4,L-y),s=Math.sin(y*1.431+time*2.15),u=Math.sin(y*.27-time*1.59);
   g.drawImage(dest,0,y,W,h,-v.ax+s*1.6+u*1.4,top+y-v.ay-.5,W,h+.44)
 }
 g.restore()
};
R.pile=(g,x,y,i,j,t)=>{
 const time=t*1.7+i*13+j*47;
 g.save();g.translate(x,y);
 stain(g,1,1,9,4,'5,18,22',.62);
 for(let b=0;b<6;b++){
   g.fillStyle='rgba(124,92,60,'+(.38-.056*b)+')';g.fillRect(-2.3+Math.sin(time+b),b*1.7,4.5,1.27)
 }
 for(let b=0;b<2;b++){
   const a=time+b*2.45,r=5.65+b*2.9+.57*Math.sin(a);
   g.strokeStyle=b?'#abc7bf61':'#d3ddc18b';g.lineWidth=b?.55:.86;
   g.beginPath();g.ellipse(.3,0,r,r*.34,0,a,a+2.6);g.stroke()
 }
 g.restore()
};
// Eighth pass. The light map and the animated pose have different life spans.
// Keep the terrain sample on the draw call, out of the row cache.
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
R.soles=(g,row,col,x,y,w,h,ground,p)=>{
 const pads=row.pads?.[col];if(!pads?.length||!ground)return;
 const k=ground.soil;
 if(ELEVEN&&p.dust&&k!==3&&k!==2&&k!==8&&k!==13){
  g.save();g.fillStyle=palette(p.dust,.43);
  for(const [u,v,r]of pads){
   const rx=Math.max(1.8,Math.min(5.2,(r+1)*w/row.W));
   g.beginPath();g.ellipse(x+u*w/row.W+.42,y+v*h/row.H-.25,rx,Math.min(1.55,.42*rx),0,0,Math.PI*2);g.fill()
  }
  g.restore()
 }
 if(k===3||k===13||k===2||k===8||k===10||k===5)return;
 const mode=k===11||k===12?'snow':k===4||k===6?'sand':k===9?'ash':k===0?'grass':'dirt';
 const alpha=g.globalAlpha;
 g.globalAlpha*=mode==='snow'?.88:mode==='grass'?.52+.23*ground.light:.68;
 let j=0;
 for(const [u,v,r]of pads){
   const W=Math.max(6,Math.min(16,(r+3)*w/row.W*1.5)),z=Math.min(1.16,.57+W*.041);
   g.drawImage(fleck(mode,((j++)+p.id)%6),x+u*w/row.W-W*.5,y+v*h/row.H-4.83*z,W,7.34*z)
 }
 g.globalAlpha=alpha
};
// Ground traces under fixed perimeter objects, aligned with their real diagonal.
function footing(g,E,i,j,x,y,s,p,o,m,r){
 const {hash,N,O}=E;
 if(o!==8&&o!==24&&o!==26&&o!==7&&o!==38&&o!==18&&o!==19&&o!==21&&o!==11)return;
 const cold=/^(ice|snow|winter)$/.test(p.key),dry=/^(waste|sand|clay|orc|camp)$/.test(p.key),fire=/^(ember|cinder|forge)$/.test(p.key);
 const ink=cold?'41,66,102':dry?'55,32,15':'17,22,17';
 const foot=cold?'frostbed':dry?'silt':fire?'emberbed':'shorescree';
 const q=j*N+i;
 if(o===8||o===24||o===26){
   const gate=o===24;
   for(const n of [-1,1,N,-N]){
     const ne=O[q+n];if(ne!==8&&ne!==24&&ne!==26)continue;
     const u=n===1||n===-N?16:-16,v=n>0?8:-8;
     for(let b=0;b<4;b++){
       const a=(b+.34)/4,xx=x+a*u,yy=y+a*v+(o===8?0:3);
       stain(g,xx+1,yy+1,8,3.4,ink,o===8?.26:.29);
       stain(g,xx+6,yy+3,13,6,ink,.13)
     }
     if(n>0&&m<.64)stamp(g,foot,s+n,hash,x+u+1,y+v+4,.36+m*.43,.82)
   }
   if(gate){
     stain(g,x,y,28,12,ink,.74);
     stamp(g,foot,s+17,hash,x+2,y+1,.93,.83)
   }
 }
 if(o===18||o===19||o===21||o===38||o===11){
    const w=o===18?40:o===38?25:o===11?20:13;
    stain(g,x+1,y+2,w*1.46,w*.41,ink,.43);
    for(let a of [-1,1])stamp(g,foot,s+a,hash,x+w*.72*a,y+3,.46+.24*r,.82)
 }
 if(o===7||o===11||o===24){
   const w=o===7?7:o===11?15:13;
   stain(g,x+2,y+1,w*1.6,w*.79,ink,.6);
   for(let n=0;n<7;n++){
     const a=hash(s,n+57)*6.28,rad=w*(.87+hash(n,s)*.71);
     const xx=x+Math.cos(a)*rad,yy=y+Math.sin(a)*rad*.48+2;
     stain(g,xx+.65,yy+.55,2.65,1.35,ink,.57);
     g.fillStyle=cold?'#b6c5cb':dry?'#ad7544':'#8b8063';g.fillRect(xx-1,yy-1,2.5,1.1)
   }
 }
}
// A fan of worn flagstones reaching out from the painted building's front edge.
function stoop(g,bed,w,h,bottom,x1,x2,p,kind,rnd){
 if(kind!=='house'&&kind!=='tent'||w<60||h<42)return;
 const sand=p.key==='sand'||p.key==='clay',ice=p.key==='winter'||p.key==='snow',camp=kind==='tent',harbor=p.key==='port';
 let anchor=0,best=-1;
 for(let x=Math.max(6,x1+5);x<=Math.min(x2-5,bed.length-7);x++){
   const m=Math.min(bed[x-4],bed[x+4],bed[x])-Math.abs(x/w-.46)*h*.13;
   if(m>best){anchor=x;best=m}
 }
 if(!camp)anchor=bed.step; const y=bed[anchor];if(!anchor||bottom-y>h*.38)return;
 const material=ice?'43,59,82':sand?'84,49,22':'31,26,15';
 stain(g,anchor+1,y+2,camp?24:33,10,material,.46);
 if(camp){
   for(let k=0;k<22;k++){
     const x=anchor+rnd()*29-14,z=y+2+rnd()*8;
     g.lineWidth=.77;g.strokeStyle=k%3?'#b89b637a':'#48351e91';g.beginPath();g.moveTo(x,z);g.lineTo(x+3+rnd()*4,z-1+rnd()*4);g.stroke()
   }
   return
 }
 const palette=ice?['#5f6d80','#9faec2','#d3e0e8']:sand?['#815036','#bd8e60','#e0b980']:harbor?['#4d4b43','#786c54','#ac9871']:['#52483a','#827662','#bfaa82'];
 for(let k=0;k<7;k++){
   const row=k<3?0:k<5?1:2,q=k<3?k-1:k<5?k-3.5:k-5.5;
   if(k===6&&rnd()<.55)continue;
   const x=anchor+q*10-row*3+rnd()*3-1,z=y+3+row*5+rnd()*2;
   const a=4+rnd()*1.8,b=1.9+rnd()*1.25;
   stain(g,x+1,z+1,a+3,b+2.5,material,.62);
   g.globalAlpha=(1-.22*row)*.81;
   for(let side=1;side>=0;side--){
     const v=z+side*1.35;g.fillStyle=palette[side?0:1];
     g.beginPath();g.moveTo(x-a,v-.68);g.lineTo(x-1,v-b);g.lineTo(x+a,v-.6);g.lineTo(x+a-.6,v+.8);g.lineTo(x+1,v+b);g.lineTo(x-a,v+.6);g.fill()
   }
   g.strokeStyle=palette[2];g.lineWidth=.8;g.beginPath();g.moveTo(x-a,z-.68);g.lineTo(x-1,z-b);g.lineTo(x+a-.6,z-.56);g.stroke()
 }
 g.globalAlpha=1
}
function accents(g,E,i,j,x,y,seed,p,o,t,tree,stone,wall,m,r){
 const k=p.key,hash=E.hash;
 const place=(type,x0,y0,s,a)=>stamp(g,type,seed>>2,hash,x+x0,y+y0,s,a);
 const d=m<.5?-1:1;
 if(E.layer){
   if((o===3||o===21||o===36||o===19||wall&&m<.044)&&r<.54){
     const ice=E.layer===4||k==='aquifer',heat=k==='forge'||k==='mine';
     place(ice?'iceSeal':heat?'sunSeal':'seal',d*12,9,.73+.58*m,.58+.45*r)
   }
   return
 }
 if(o===35||o===37){
   if(r<.48)place('firlet',d*(18+m*18),4+m*6,.78+m*.44,.96);
   if(r<.16)place('firlet',-d*17,1,.58+m*.19,.92)
 }else if((tree||stone||o===5&&m<.35||o===15)&&r<(k==='web'?.42:.57)&&(k==='thorn'||k==='web')){
   place(k==='web'?'silk':'bramble',d*(11+18*r),5+3*m,.61+Math.abs(m-.5)*.68,k==='web'?.73:.87)
 }else if((tree||stone||o===22||o===18||o===19)&&r<.54){
   if(k==='sand'||k==='clay'||k==='waste'||k==='camp'||k==='orc')place('rush',d*18,5,.73+m*.5,.86);
   if(k==='cinder'||k==='ember')place('burntwig',d*17,4,.6+.64*m,.94)
 }else if((o===3||o===21)&&k==='ruin')place('seal',d*8,6,.93+r*.33,.65)
}
const tents=new WeakMap();
function canvasCloth(im,num){
 if(!num||!im.width||!im.height)return im;
 let set=tents.get(im);
 if(!set)tents.set(im,set=[]);
 if(set[num])return set[num];
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
 const t=c.getContext('2d');t.drawImage(im,0,0);
 const f=t.createLinearGradient(0,0,c.width*.4,c.height);
 f.addColorStop(0,['','#ffe4b7','#e9e3ac','#fff3df'][num]);
 f.addColorStop(1,['','#c37854','#838a66','#96a5a2'][num]);
 t.globalCompositeOperation='multiply';t.fillStyle=f;t.fillRect(0,0,c.width,c.height);
 t.globalCompositeOperation='destination-in';t.drawImage(im,0,0);
 set[num]=c;return c
}
R.tent=(g,v,X,Y,p,a,b,night)=>{
 const m=a>.5,z=.87+b*.21,h=.91+((a*5)%1)*.18;
 const c=canvasCloth(v.c,(a*4)|0);
 R.project(g,c,X,Y,v.w*z,v.h*h,v.ax*z,v.ay*h,1,m,p,.37*(1-.58*night));
 g.save();g.translate(X,Y);g.scale(m?-z:z,h);
 R.sill(g,c,-v.ax,-v.ay,v.w,v.h,p,'tent');
 for(const d of [-1,1]){
   const x=v.w*.464*d,y=3+3*b;
   stain(g,x+1,y+2,6,2.6,'30,20,8',.64);
   g.fillStyle='#52321d';g.fillRect(x-1.42,y-5,2.9,6.9);
   g.fillStyle='#c19766';g.fillRect(x-1.3,y-5,2.4,1.1);
   for(let j=1;j>=0;j--){
     g.lineWidth=j?1.45:.69;g.strokeStyle=j?'#33200e':'#d0ac6e';
     g.beginPath();g.moveTo(x,y-2+j*.54);g.quadraticCurveTo(.68*x,-v.ay*.15+j*.54,.33*x,-v.ay*.54);g.stroke()
   }
 }
 g.drawImage(c,-v.ax,-v.ay,v.w,v.h);g.restore()
};
// Detect a wide, fairly level course of pale steps near the front of the
// building. Skip an ambiguous facade instead of paving the lowest corner.
function threshold(data,bed,w,h){
 let best=0,score=.45;
 const bottom=Math.max(...bed);
 for(let x=19;x<w-19;x+=2){
   const z=bed[x];if(z<bottom-h*.38)continue;
   const slope=(bed[x+12]-bed[x-12])/24;
   if(Math.abs(slope)>.72)continue;
   let total=0,n=0;
   for(let u=-16;u<=16;u+=2){
     const y=bed[x+u];if(Math.abs(y-z-slope*u)>5||y<22)continue;
     let peak=0;
     for(let j=2;j<=17;j++){
       const b=((y-j)*w+x+u)*4;
       const green=data[b+1],r=data[b],blue=data[b+2];
       if(data[b+3]<204||green<88||Math.abs(r-blue)>67||green>r+8)continue;
       peak=Math.max(peak,green*.007-Math.abs(r-blue)*.0033)
     }
     total+=peak;n++
   }
   if(n<13)continue;
   const value=total/17-Math.abs(slope)*.049;
   if(value>score){best=x;score=value}
 }
 return best
}
const feet=new WeakMap();
R.gateFoot=(g,p,x,y,th)=>{
 if(!p.c?.width)return;
 let tile=feet.get(p.c);
 if(tile===undefined){
   let bed;try{bed=traceBase(p.c,p.w,p.h)}catch(e){if(e.name!=='SecurityError')throw e;feet.set(p.c,null);return}
   const bottom=Math.max(...bed);
   if(bottom<0){feet.set(p.c,null);return}
   const W=bed.length,thick=Math.max(3,Math.min(8,Math.round(p.fy-bottom)+4));
   tile=document.createElement('canvas');tile.width=W+8;tile.height=28;
   const c=tile.getContext('2d'),gold=th==='desert',wood=th==='orc';
   const tones=wood?['#39261a','#62462d','#8c6c45']:gold?['#482619','#81512e','#bd8a52']:['#332c27','#584a3d','#897766'];
   for(let u=2;u<W-2;u++){
     const z=Math.max(bed[u-1],bed[u],bed[u+1]);
     if(z<bottom-12)continue;
     const r=11+z-bottom,h=thick+(u%7===1?1:0);
     c.fillStyle=tones[0];c.fillRect(u+4,r-1,1,h+2);
     c.fillStyle=tones[u<p.fx&&u%6?2:1];c.fillRect(u+4,r-1,1,h);
     c.fillStyle='#21150b80';c.fillRect(u+4,r+2,1,h*.7);
     if(u%7<2){c.fillStyle=tones[0];c.fillRect(u+4,r,1,h-1)}
   }
   tile.dy=bottom-11;feet.set(p.c,tile)
 }
 if(tile)g.drawImage(tile,x-p.fx-4,y-p.fy+tile.dy)
};

// Natural 07 · illumination is evaluated in map space. The cached sheet still
// belongs to the region. The moving highlight never gets baked into the row.
const lavaLight=[115,255,88,19],lamps = {
  4:[124,255,137,49],7:[82,252,180,82],19:[57,239,111,52],36:[102,97,207,255]
};
R.lighting=(p,x,y,N,T,O,noise,night,time,level)=>{
 if(!SEVEN||!p)return p;
 const ix=x|0,iy=y|0;
 let power=0,side=0,rgb=null,fire=false;
 const hot=p.key==='cinder'||p.key==='ember'||p.key==='forge';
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
// Small cast shadows derived from each object's own outline. Colour is held in
// a weak cache, keyed by the image and the material, not its world position.
const casts=new WeakMap();
R.project=(g,im,x,y,w,h,ax,ay,scale,mirror,p,strength)=>{
 if(!SEVEN||!im?.width||!p||strength<=0)return;
 let set=casts.get(im);if(!set)casts.set(im,set=new Map());
 const cold=/^(winter|snow|ice|cave|throne|vein)$/.test(p.key);
 const warm=/^(sand|clay|waste|camp|orc)$/.test(p.key),tone=cold?'35,61,105':warm?'67,34,21':'14,20,26';
 let s=set.get(tone);
 if(!s){
   s=document.createElement('canvas');s.width=Math.min(144,Math.ceil(w));s.height=Math.min(206,Math.ceil(h));
   const c=s.getContext('2d');c.drawImage(im,0,0,s.width,s.height);
   const f=c.createLinearGradient(0,0,0,s.height);
   f.addColorStop(0,'rgba('+tone+',.16)');f.addColorStop(.42,'rgba('+tone+',.56)');f.addColorStop(1,'rgb('+tone+')');
   c.globalCompositeOperation='source-in';c.fillStyle=f;c.fillRect(0,0,s.width,s.height);set.set(tone,s)
 }
 g.save();g.translate(x,y);g.scale(scale,scale);
 const a=g.globalAlpha*strength;
 for(const q of [-1,0,1]){
   g.save();g.transform(mirror?-1:1,0,-.58+.04*q,-.24+.053*q,0,.17);
   g.globalAlpha=a*(q?.245:.55);g.drawImage(s,-ax,-ay,w,h);g.restore()
 }
 g.restore()
};
// The terrain renderer bakes these groups into its chunks. Sampling in world
// space keeps clusters continuous across cameras, chunks and repeated visits.
function ecology(g,E,i,j,x,y,s,p,o,t,tree,stone,wall,m,r){
 const k=p.key,{hash,noise,layer}=E,h=n=>hash(s+61,n*97+471);
 const add=(type,dx,dy,size,a=1,seed=s)=>stamp(g,type,seed,hash,x+dx,y+dy,size,a);
 const cold=k==='snow'||k==='ice'||k==='winter',fire=k==='cinder'||k==='ember'||k==='forge';
 if(layer){
   // The exposed ends of a run of paving are eroded, with small pieces of
   // local stone settling into the joints. Do not extend over a blocked cell.
   if((t===3||t===5)&&!wall){
     const q=j*E.N+i;
     for(const d of [1,-1,E.N,-E.N]){
       const z=E.T[q+d];if(z===3||z===5||E.skip(q+d))continue;
       const right=d===1||d===-E.N,down=d>0;
       const u=(right?1:-1)*16,v=(down?1:-1)*8;
       const snow=layer===4,wet=k==='aquifer',colour=snow?'107,137,169':wet?'30,77,69':fire?'92,46,32':'58,51,43';
       const grit=snow?'frostbed':fire?'emberbed':wet?'quartzbed':'shingle';
       for(let b=0;b<3;b++){
          const f=(b-1+h(16+b)*.72-.36)*.61,l=.89+.36*h(693+b);
          const tx=u*(l+f),ty=v*(l-f);
          stain(g,x+tx,y+ty,12+m*7,5+r*4,colour,.36);
          if(h(313+b)<.3)add(grit,tx,ty,.27+.23*h(275+b),.58+h(380+b)*.29,s+b+31)
       }
     }
   }
   if(wall||stone||o===4||o===21){
     const blue=k==='aquifer'||k==='vein'||k==='cave'||k==='throne';
     if(m<(stone?.53:.22)){
       const type=fire?'emberbed':blue?'quartzbed':k==='crypt'?'ivy':k==='mine'?'ore':k==='depth'?'amethyst':'copper';
       stain(g,x,y,33,11,p.shade.join(','),.37);
       add(type,(r-.5)*15,h(2)*6,.47+.54*h(5),.61+.32*h(1))
     }
   }
   return
 }
 if(t===2||o===9||o===10||t===3)return;
 const dx=(r-.5)*34,dy=(h(0)-.38)*14,scale=.46+h(4)*.46;
 if(cold){
   if(tree||stone||o===7||o===26){
     stain(g,x-5,y+1.5,31,7,'206,231,247',.38);
     add('frostbed',dx*.4,1.4,.69+h(6)*.48,.87);
     if(m<.31)add('bluebells',r>.5?-17:18,dy*.4+2,scale,.88)
   }else if(t===13&&m<.078){
     add('crack',dx,dy,.7+.58*r,.68)
   }
   return
 }
 if(fire){
   if((stone||tree||o===4||o===7||t===9&&m<.045)&&r>.39)add('emberbed',dx,dy+3,scale,.92);
   return
 }
 if(k==='sand'||k==='clay'||k==='waste'||k==='spring'){
   if(tree||stone||o===22||o===19||o===18||o===7||o===11){
     stain(g,x-4,y,32,9,'177,124,69',.27);
     add('silt',dx*.5,dy*.38+2,.8+h(3)*.42,.81);
     if(k==='spring'||m<.3)add(k==='spring'?'brine':'saffron',dx+4,dy+1,scale,.9)
   }else if(m<.04&&t===4)add('silt',dx,dy,.45+.38*r,.6);
   return
 }
 if(t!==0&&t!==6&&t!==1)return;
 const wood=k==='thorn'||k==='moss'||k==='web'||k==='moon',port=k==='port';
 const tuft=wood?(k==='thorn'?'honeythorn':k==='moon'?'bluebells':'mooncap'):
    port?'brine':k==='orc'||k==='camp'||k==='high'||k==='plain'?'saffron':'brine';
 // The Dawn cobblestones are drawn over grass. Keep flowers at the
 // foot of built objects here. Leave the paving and the arena empty.
 if(k==='dawn'&&!tree&&o!==8&&o!==5)return;
 if(k==='thorn'&&h(573)<(TEN?(tree?.26:.62):(tree?.11:.39)))return;
 if(tree||o===5||o===8||o===21||o===6||stone){
   if(wood&&tree)add('fern',-8,4,.83+h(3)*.3,.88);
   if(m<(tree?.67:.32))add(tuft,(r>.5?1:-1)*(tree?16+8*h(3):9),dy*.42+4,scale,.96)
 }else if(!o&&t!==1&&m<(wood?.22:.102)&&noise(i/3.2,j/3.2,871)>.48){
   add(tuft,dx,dy,scale,.86);
   if(h(1)<.34)add(tuft,dx-13,dy+4,scale*.61,.84,s+17)
 }
}
// Break the road lip with small overlapping wind drifts. Preserve the road core.
function driftEdge(q,E,i,j,x,y,rich){
 const {hash}=E,a=hash(i+175,j+56);
 if(a>.81)return;
 const u=x+(a-.44)*20,v=y+hash(j,i)*11-6;
 stain(q,u,v,13+18*rich,4+5*a,'203,159,100',.17+.31*rich);
 if(a<.19)stamp(q,'silt',i+j,hash,u,v,.41+a,.52);
 q.save();q.strokeStyle='#ffd8944d';q.lineWidth=.7;
 q.beginPath();q.moveTo(u-8,v+1);q.quadraticCurveTo(u+2,v-1,u+10,v-.3);q.stroke();q.restore()
}
// Natural 07. Use clusters of painted amber pixels in the wall as the source.
// Reject broad, bright masonry and trim by comparing a ring outside each core.
function windowLights(buf,base,W,H){
 const points=[],sample=(x,y)=>4*((y|0)*W+(x|0));
 for(let y=Math.floor(H*.36);y<H-7;y+=2)for(let x=6;x<W-6;x+=2){
   if(base[x]<y+7)continue;
   const i=sample(x,y),r=buf[i],g=buf[i+1],b=buf[i+2];
   if(buf[i+3]<224||r<188||g<114||r<g*1.09||g<b*1.39)continue;
   let high=0,low=0;
   for(let d=0;d<8;d++){
     const a=d*Math.PI*.25,u=Math.cos(a),v=Math.sin(a);
     const q=sample(x+1.93*u,y+1.93*v),e=sample(x+5.91*u,y+5.91*v);
     if(buf[q]>164&&buf[q+1]>102&&buf[q+2]<buf[q+1]*.78)high++;
     if(buf[e+3]>145&&buf[e+1]<g-47)low++;
   }
   if(high>=4&&low>=4)points.push({x,y,weight:high+low+g*.031})
 }
 const lamps=[];
 for(const v of points.sort((a,b)=>b.weight-a.weight)){
    if(lamps.some(q=>(q.x-v.x)**2+(q.y-v.y)**2<24**2))continue;
    lamps.push(v);if(lamps.length>=5)break
 }
 return lamps
}
const warmGlass=new WeakMap();
function fitLight(im,W,H,bed,bottom){
 if(!bed.lamps?.length||warmGlass.has(im))return;
 const lights=bed.lamps.map(({x,y})=>[x/W,y/H,Math.max(bottom-23,bed[x])/H]);
 warmGlass.set(im,lights)
}
R.facade=(g,im,x,y,w,h,night=0)=>{
 const pts=warmGlass.get(im);if(!pts||g.globalAlpha<.84)return;
 g.save();g.translate(x,y);g.globalCompositeOperation='screen';
 const k=.24+.76*night;
 for(const [u,v,t]of pts){
   const cx=u*w,cy=v*h;
   stain(g,cx,cy,17,18,'255,131,36',.38*k);
   stain(g,cx,cy,5.4,6,'255,222,125',.73*k);
   stain(g,cx+4,t*h+3,31,9,'255,158,62',.22*k)
 }
 g.restore()
};


// Transparent motif sheets, rendered at 2x just once for each visible variety.
// Coordinates are true world pixels. All light comes from upper left.
const smallArt=new Map();
function mark(type,seed,hash){
 const variant=seed&7,key=type+variant;
 if(smallArt.has(key))return smallArt.get(key);
 const c=document.createElement('canvas');c.width=184;c.height=120;
 const g=c.getContext('2d');g.setTransform(2,0,0,2,92,79);
 let k=0;const rand=()=>hash(variant*701+9231,++k*53+3),range=(a,b)=>a+rand()*(b-a);
 const pen=(p,col,w=1)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke()}else{g.fillStyle=col;g.fill()}};
 const poly=(p,col)=>pen(p,col,0);
 const dot=(x,y,w,h,col,a=0)=>{g.beginPath();g.ellipse(x,y,w,h,a,0,6.284);g.fillStyle=col;g.fill()};
 const petal=(x,y,a,s,base,light,width=.22)=>{
   const u=Math.cos(a)*s,v=Math.sin(a)*s,X=x+u,Y=y+v;
   const mx=x+u*.42,my=y+v*.42;
   poly([[x,y],[mx-v*width,my+u*width],[X,Y]],base);
   poly([[x,y],[mx+v*width,my-u*width-.4],[X,Y]],light)
 };
 const stone=(x,y,w,h,dark,side,lit)=>{
   const crest=range(-.45,.42)*w;
   dot(x+w*.29,y+.3,w*1.29,w*.44,'#130e0a58');
   poly([[x-w,y],[x-w*.69,y-h*.56],[x+crest,y-h],[x+w*.85,y-h*.7],[x+w,y],[x+w*.17,y+w*.29]],dark);
   poly([[x-w,y],[x-w*.69,y-h*.56],[x+crest,y-h],[x+w*.24,y-h*.48],[x+w*.12,y+w*.26]],side);
   poly([[x-w*.69,y-h*.56],[x+crest,y-h],[x+w*.85,y-h*.7],[x+w*.13,y-h*.44]],lit)
 };
 g.lineCap='round';g.lineJoin='round';
if(type==='hazel'||type==='flax'||type==='sorrel'||type==='bell'||type==='embersage'||type==='seafern'){
 const hot=type==='embersage',blue=type==='bell',thorn=type==='sorrel',sea=type==='seafern',flax=type==='flax';
 const tones=blue?['#132728','#354b43','#58716c','#8fa89b','#c9e8f8','#83adf2']:
   thorn?['#112419','#27412a','#495f2a','#859c43','#ffcf70','#d05b1f']:
   hot?['#271318','#492225','#783527','#b65e34','#ffc16c','#f87a28']:
   flax?['#432e18','#745225','#a58438','#d3b065','#fce09c','#b26528']:
   sea?['#14312b','#285842','#608044','#b2be6c','#f2ecd9','#a69e7d']:
   ['#192516','#364522','#687429','#91a848','#ffdf98','#eaad42'];
 const [low,shadow,mid,high,glow,flower]=tones;
 stain(g,4,2,34,10,hot?'49,14,8':'9,20,10',.31);
 // The stems bend at different heights. Their tips are light, their overlapping heart stays dark.
 for(let l=0;l<4;l++){
   const cx=range(-18,18),cy=range(-5,6),size=range(.43,1.12);
   dot(cx+1,cy+1,size*13,size*3.4,'#090d083e');
   for(let j=0;j<13;j++){
     const a=range(-3,-.17),w=Math.cos(a)*range(8,18)*size,h=-Math.sin(a)*range(6,18)*size;
     const x=cx+range(-4,4),y=cy+range(-1,1.6);
     let path=[[x,y],[x+w*.17,y-h*.72],[x+w*.59,y-h*1.13],[x+w,y-h*.82]];
     pen(path,low,1.76);pen(path,j%2?mid:shadow,.87);
     for(let k=1;k<6;k++){
       const t=k*.15,px=x+w*t*t,py=y-h*t*(2.87-2.08*t);
       const angle=Math.atan2(-h*(2.87-4.16*t),2*t*w);
       const di=k%2?-1:1,u=range(3,6.3)*size*(1.15-.63*t);
       petal(px,py,angle+di*.94,u,shadow,(k+j)%3?mid:high,.36)
     }
     if(j===0||j===3&&variant%3){
       const ex=x+w,ey=y-h*.82;
       for(let a=0;a<(flax?4:3);a++){
         const z=ex+range(-1.8,1.8),q=ey-a*1.4;
         dot(z+.37,q+.3,1.4,1.77,low);dot(z,q,1.04,1.31,flower);dot(z-.44,q-.64,.65,.77,glow)
       }
     }
   }
   for(let j=0;j<16;j++){
     const x=cx+range(-9,9),y=cy+range(-2,3.1);
     petal(x,y,range(-2.94,-.18),range(1.9,7),j%3?low:shadow,j%2?mid:high,.29)
   }
 }
}else if(type==='limestone'||type==='slabgrit'||type==='orechip'||type==='pumice'||type==='traceIce'){
 const ice=type==='traceIce',lava=type==='pumice',sand=type==='limestone',ore=type==='orechip';
 const colors=ice?['#2d3f5a','#546e8c','#9abbcb','#e8fcff']:lava?['#1d1015','#352125','#5d3d37','#b76839']:
   sand?['#5e3926','#9a693b','#c59766','#f3cca0']:ore?['#242128','#3d4244','#70746b','#b6a380']:['#14171a','#38383a','#5a5950','#949387'];
 const [d,m,h,l]=colors;
 for(let j=0;j<6;j++){
   const x=range(-27,27),y=range(-5,5),r=range(3,12);
   dot(x,y,r*1.52,r*.54,d+'52',range(-.24,.24));
   for(let k=0;k<12;k++){
     const a=x+range(-1.2,1.2)*r,b=y+range(-.44,.44)*r,s=range(.49,2.33);
     dot(a,b,s,s*.6,k%3?d+'86':h+'57')
   }
   for(let k=0;k<3;k++){
     const a=x+range(-8,8),b=y+range(-4,4),w=range(1.8,6.7),u=range(1.3,4.8);
     stone(a,b,w,u,d,m,h);pen([[a-w*.72,b-u*.49],[a-w*.12,b-u]],l,.52)
   }
 }
}else
if(type==='firlet'){
 const count=3+(variant%3),H=19+count*3,skew=range(-5,5);
 stain(g,2,1,19,6,'23,48,71',.62);
 pen([[0,0],[skew,-H+2]],'#443936',2.6);
 pen([[-.6,-1],[skew-.7,-H]],'#b6ad94',.72);
 for(let i=0;i<count;i++){
   const t=i/count,y=-(4+(H-10)*t),x=skew*(-y/H);
   for(let d of [-1,1]){
     const w=d*(1-t*.72)*range(9,16);
     for(let a=0;a<14;a++){
       const u=a/14,L=(1-t*.45)*(1-u*.61)*range(4,10),dx=x+w*u,dy=y+u*u*4-3+range(-1,1);
       petal(dx,dy,1.55-d*range(.4,1.1),L,'#223944',d===1?'#355568':'#506c76',.31)
     }
     const top=[[x,y-6],[x+w*.59,y-2.3],[x+w*.78,y-.7],[x+w,y-.4]];
     pen(top,'#4b6a83',3.3);pen(top,'#a0bdce',2.2);
     for(let z=0;z<13;z++){
       const u=rand(),dx=x+u*w,dy=y-6+u*5.65+range(-.76,.81);
       dot(dx,dy,range(.68,2),range(.7,1.68),rand()>.39?'#ecfaff':'#c2d8ed')
     }
   }
 }
 for(let i=0;i<9;i++)dot(range(-9,7),range(-.8,1.2),range(.7,2.9),1.05,i%3?'#dceafb':'#95b3cb')
}else if(type==='bramble'||type==='silk'||type==='burntwig'||type==='rush'){
 const web=type==='silk',gold=type==='rush',burnt=type==='burntwig',h=gold?13:23;
 const stem=burnt?'#2b1618':gold?'#704428':'#3c3018',rim=burnt?'#b15830':gold?'#e3b670':'#797337';
 stain(g,3,1,26,7,'27,24,8',.53);
 for(let d of [-1,1]){
   const len=d*range(16,31);
   for(let n=0;n<5;n++){
     const x=range(-13,13),y=range(-2,3),a=x+len*range(.29,1),b=y-h*range(.28,1);
     const mid=(x+a)*.5+range(-5,5),up=b+range(-4,8);
     const jx=x+(mid-x)*.6+range(-3,3),jy=y+(up-y)*.49;
     pen([[x,y],[jx,jy],[mid,up],[a,b]],stem,1.53);
     pen([[x-.45,y],[jx-.47,jy-.5],[mid-.44,up-.5],[a,b-.5]],rim,.57);
     if(!gold&&!burnt)for(let q=0;q<6;q++){
       const bx=jx+range(-4,4),by=jy+range(-2,3);
       petal(bx,by,range(-3,-.2),range(2.1,7.3),'#28301a',q%2?'#586225':'#768534',.35)
     }
     for(let l=0;l<4;l++){
       const u=.22+l*.19,px=mid+(a-mid)*u,py=up+(b-up)*u;
       if(!gold)poly([[px-1,py],[px+1,py],[px+d*2,py-range(2.1,4.5)]],stem);
       if(!burnt&&(!web||l===1))petal(px,py,range(-2.9,-.4),range(3.2,7.5),gold?'#97542c':'#445024',gold?'#deab61':l%2?'#98a34a':'#768634',.23)
     }
     if(!gold&&!burnt&&!web&&rand()<.49){
       dot(a,b+1,1.9,2.35,'#69261a');dot(a-.34,b,1.45,1.58,'#c96822');dot(a-.83,b-.6,.69,.6,'#ffe390')
     }
   }
 }
 if(web){
   g.save();g.translate(range(-4,4),range(-6,3));g.scale(range(.61,1.13),range(.64,1.14));g.rotate(range(-.32,.32));
   for(let i=0;i<5;i++){
     const u=.21+i*.185;
     pen([[-21*u,-11-9*u],[-8*u,-11-4*u],[4*u,-11-3*u],[22*u,-11-10*u]],'#d3ede980',.64);
     pen([[-21*u,-11-9*u],[-13*u,-11+6*u],[9*u,-11+7*u],[22*u,-11-10*u]],'#aecfdd69',.51)
   }
   for(let a of [[-21,-20],[-13,-5],[9,-4],[22,-21]])pen([[0,-11],a],'#d6deec9e',.52);
   g.restore()
 }
}else if(type==='seal'||type==='iceSeal'||type==='sunSeal'){
 const blue=type==='iceSeal',hot=type==='sunSeal',rim=blue?'#9fdfe1':hot?'#ef994b':'#c39d5a',shade=blue?'#427991':hot?'#ad5430':'#775331';
 const point=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r*.5];
 for(let n=0;n<12;n++){
   if(rand()<.22)continue;
   const a=n*Math.PI/6;
   for(let r of [19,28,31]){
     const v=rand()*.13;
     const q=[point(a+v,r),point(a+.23,r),point(a+.48,r)];
     pen(q,'#120e11af',2.48);pen(q,shade,1.39);pen(q.map(([x,y])=>[x,y-.6]),rim,.61)
   }
   const u=point(a,28),v=point(a-.11,23),w=point(a+.11,23),b=point(a,n%3?18:9);
   poly([u,v,b,w],'#100b0b');poly([u,v,b],rim);poly([u,b,w],shade)
 }
 for(let n=0;n<8;n++){const [x,y]=point(n*Math.PI/4,6);dot(x,y,1.2,.65,rim)}
}else
if(type==='honeythorn'||type==='bluebells'||type==='saffron'||type==='brine'||type==='mooncap'){
 const ice=type==='bluebells',thorn=type==='honeythorn',dry=type==='saffron',dew=type==='brine',cap=type==='mooncap';
 const stalk=ice?'#477186':dry?'#805c2f':dew?'#486b47':'#334125',
   leaf=ice?'#afcfda':dry?'#d5b061':dew?'#8eaf70':cap?'#859d72':'#80914a',
   fruit=ice?'#3893b2':dry?'#ca6728':thorn?'#bd4921':cap?'#725688':'#e5d2a3',
   light=ice?'#dcfffe':dry?'#ffe4a0':thorn?'#ffaa3f':cap?'#bea6da':'#fffbe5';
 stain(g,1,1,22,6,ice?'41,70,111':dry?'89,54,26':'13,25,17',.56);
 const n=3+(variant%3);
 for(let i=0;i<n;i++){
   const x=range(-12,12),y=range(-3,3),h=range(6,15),a=range(-5,5),X=x+a,Y=y-h;
   for(let j=0;j<9;j++){
     const t=range(-3.3,.1),z=range(3,10);
     petal(x+range(-4,4),y,t,z,stalk,j<5?stalk:leaf,range(.07,.21))
   }
   pen([[x+1,y],[x+a*.27+1,y-h*.7],[X+1,Y]],'#221c1caa',1.45);
   pen([[x,y],[x+a*.27,y-h*.7],[X,Y]],leaf,.85);
   if(cap){
     dot(X+1,Y+1,4,1.7,'#2c1e31');dot(X,Y,4,2.6,fruit);
     dot(X-1,Y-1,2.75,1.53,light);dot(X-2,Y-1.2,.7,.62,'#ffeed9')
   }else if(thorn){
     for(let j=0;j<3;j++){
       const u=X+j*1.96-2,v=Y+(j%2)*1.9;
       dot(u+.5,v+.9,1.8,1.95,'#532e20');dot(u,v,1.64,1.7,fruit);
       dot(u-.43,v-.44,.95,.92,light);dot(u-.81,v-.88,.49,.53,'#ffe596')
     }
   }else{
     for(let j=0;j<5;j++)petal(X,Y,j*1.257+.32,range(2.15,3.55),fruit,light,.32);
     dot(X,Y,1.2,.89,dry?'#8c3815':'#de9630');dot(X-.28,Y-.41,.69,.46,'#fff9ae')
   }
 }
}else if(type==='shorescree'||type==='frostbed'||type==='silt'){
 const cold=type==='frostbed',sand=type==='silt';
 stain(g,1,1,34,7,cold?'44,76,121':sand?'163,109,61':'47,48,31',.39);
 const shades=cold?['#607e9e','#aac2d9','#eefaff']:sand?['#87512e','#b87e49','#e3b879']:['#2b2c24','#68614d','#ada47b'];
 for(let j=0;j<25;j++){
   const x=range(-24,24),y=range(-4,4),w=range(.58,3.55)*(cold?1.5:1);
   stone(x,y,w,w*range(.32,.94),...shades);
   if(!cold&&!sand&&j%5===0)petal(x,y,range(-3,0),range(3,8),'#33432c','#90a054',.18)
 }
}else if(type==='emberbed'||type==='quartzbed'){
 const fire=type==='emberbed',lit=fire?'#ffba61':'#acf8fa';
 stain(g,0,0,23,8,fire?'223,77,9':'55,155,193',.25);
 for(let j=0;j<14;j++){
   const x=range(-19,19),y=range(-4,4),w=range(1.2,3.5);
   stone(x,y,w,w*range(.46,1.12),'#1b1820',fire?'#513233':'#3d4a61',fire?'#96613c':'#7196a7');
   if(j%3===0){
     petal(x,y,range(-2.57,-.61),range(3,9),fire?'#b43609':'#2f6787',fire?'#eb7427':'#73b4d1',.18);
     dot(x-1,y-2,1,.51,lit)
   }
 }
}else
if(type==='bramble'||type==='coppice'||type==='rush'||type==='thistle'){
   const thorn=type==='bramble',wet=type==='rush',dry=type==='thistle';
   const colors=thorn?['#112a22','#26452c','#486032','#6d8939','#9dab56','#edac48']:dry?['#4f391d','#785326','#a77934','#cea258','#eac581','#cd602e']:wet?['#1c352a','#2f5433','#617431','#909344','#c8bb69','#af7036']:['#182719','#33452a','#546431','#788940','#b2bd66','#ffe395'];
   stain(g,1,1,35,10,'14,19,12',.65);
   stain(g,5,4,25,6,'16,19,14',.56);
   // Runners hook back towards the ground, with paired leaves, broken spurs and a few copper hips.
   for(let j=0;j<9;j++){
     const s=rand()>.5?1:-1,x=range(-14,14),y=range(-4,6),w=range(8,25)*s,h=range(8,26),bend=range(.37,1.28);
     if(wet||dry){
       for(let a=0;a<9;a++){
         const u=range(-14,16),len=h*range(.56,1.38),k=x+range(-3,3);
         const path=[[k,y],[k+u*.1,y-len*.51],[k+u*.44,y-len*.84],[k+u,y-len]];
         pen(path,colors[0],1.6);pen(path,colors[1+(a%4)],.97);
         if(a===3&&j%2===1){
           const [cx,cy]=path[3];
           pen([[cx,cy],[cx+u*.07,cy-5]],colors[0],2.8);
           pen([[cx-.4,cy],[cx+u*.07-.4,cy-5]],colors[5],1.65);
           pen([[cx-.9,cy-2],[cx+u*.07-.8,cy-5]],colors[4],.58)
         }
       }
       continue
     }
     const point=t=>[x+w*t,y-h*(t*(1+bend)-t*t*bend*1.47)];
     const path=Array.from({length:9},(_,k)=>point(k/8));
     pen(path,'#14140f',2.38);pen(path.map(([x,y])=>[x-.36,y-.63]),thorn?'#926236':'#6f7135',1.22);
     for(let a=1;a<=8;a++){
       const [u,v]=path[a],l=range(3,7.8)*(1.13-a*.05),theta=Math.atan2(v-path[a-1][1],u-path[a-1][0]);
       for(const dir of [-1,1]){
         const T=theta+dir*range(.53,1.42);
         const L=1+(rand()*3|0);
         if(thorn&&rand()<.25)petal(u,v,T,4,'#4f2417','#e4b97a',.14);
         else {petal(u+.4,v+1,T,l+.7,colors[0],colors[0],.32);petal(u,v,T,l,colors[L-1],colors[L+(v<-6?1:0)],.27)}
       }
       if(thorn&&a>3&&rand()<.088){
         for(let z=0;z<3;z++){
           const U=u+range(-1.8,1.8),V=v+range(-1.8,1.8);
           dot(U,V+.8,1.83,1.97,'#4c1c0f');dot(U,V,1.42,1.43,'#d88023');dot(U-.38,V-.5,.84,.65,'#ffdd82')
         }
       }
     }
   }
 }else if(type==='scree'||type==='basalt'||type==='shale'||type==='shingle'||type==='icefall'){
   const cols=({scree:['#261c1b','#514139','#877461'],basalt:['#170f14','#372729','#745041'],shale:['#4f2e1f','#94613e','#d79e60'],shingle:['#1d2223','#42453c','#837c61'],icefall:['#1d293e','#495978','#99bbce']})[type];
   stain(g,0,2,37,11,'9,8,13',.53);
   for(let j=0;j<30;j++){
     const x=range(-31,31),y=j*.48-7+range(-2,2),w=range(1,8)*(1-Math.abs(x)*.022)*(type==='shingle'?.73:1.16);
     stone(x,y,w,w*range(.46,1.35),...cols);
     if(j%4===0)pen([[x-w*.54,y-w*.35],[x-w*.13,y-w*.72]],'#eddaad52',.69)
   }
 }else if(type==='roots'){
   stain(g,2,1,41,10,'9,11,8',.36);
   for(let i=0;i<10;i++){
     const a=range(-.5,3.66),w=range(14,35),p=[[0,-3]];
     for(let j=1;j<6;j++){
       const u=Math.cos(a)*w*j*.2,v=Math.sin(a)*w*j*.073;
       p.push([u+range(-2,2),v+range(-.85,1.1)])
     }
     for(let j=1;j<6;j++){
       const k=p.slice(j-1,j+1);
       pen(k,'#171815cc',(7-j)*.99);
       pen(k.map(([x,y])=>[x,y-.86]),'#453927',(6-j)*.81);
       pen(k.map(([x,y])=>[x-.37,y-1.21]),'#a2885999',(6-j)*.25)
     }
   }
 }else if(type==='snow'){


   stain(g,2,1,29,9,'59,89,125',.26);
   for(let j=0;j<9;j++){
     const x=range(-17,17),y=range(-4,4),w=range(3,12),h=range(1.3,3.4);
     const m=g.createLinearGradient(x,y-h,x+.9,y+h);
     m.addColorStop(0,'#f9fcffcf');m.addColorStop(.55,'#d4e7f3a9');m.addColorStop(1,'#7993b994');
     dot(x,y,w,h,m,range(-.18,.09))
   }
   for(let j=0;j<22;j++)dot(range(-25,25),range(-5,7),range(.26,1.12),.45,'#f9fcffae')
 }else if(type==='drift'){
   for(let j=0;j<6;j++){
     const x=range(-9,8),y=range(-6,10),w=range(11,32),b=range(-2,2);
     const p=[[x-w,y+3],[x-w*.5,y+b],[x+2,y-2],[x+w*.58,y-2+b],[x+w,y-5]];
     pen(p,'#79362239',1.6);
     pen(p.map(([u,v])=>[u,v-.79]),'#ffe6a36a',.89)
   }
   for(let j=0;j<22;j++)dot(range(-27,27),range(-6,9),range(.3,1.25),.39,'#ffde9782')
 }else if(['ore','quartz','amethyst','rime'].includes(type)){
   const [base,mid,bright]=({rime:['#487fa6','#92c6d6','#e2ffff'],amethyst:['#47357b','#9884da','#efdafe'],quartz:['#135f79','#51a9ae','#d9fff9'],ore:['#673d22','#c88138','#ffdd94']})[type];
   stain(g,2,0,21,7,'18,25,43',.43);
   for(let i=0;i<9;i++){
     const x=range(-13,13),y=i*.67-3,w=range(1.2,3.5),h=(1-Math.abs(x)/23)*range(7,20)*(type==='rime'?.7:1),u=x+x*.32+range(-2,2);
     poly([[x-w,y],[u-w*.8,y-h*.67],[u,y-h],[u+w,y-h*.7],[x+w,y+.3],[x,y+1]],base);
     poly([[x-w,y],[u-w*.8,y-h*.67],[u,y-h],[u+.5,y-h*.7],[x,y+1]],mid);
     poly([[u-w*.8,y-h*.67],[u,y-h],[u+.6,y-h*.7]],bright);
     pen([[x-w,y-1],[u-w*.8,y-h*.67],[u,y-h]],bright,.51)
   }
   for(let j=0;j<11;j++)stone(range(-20,20),range(1,6),range(1,3),range(.6,2.9),base,mid,bright)
 }else if(type==='coal'||type==='crack'){
   const fire=type==='coal';let x=-32,y=range(-8,4);const points=[[x,y]];
   for(let i=0;i<10;i++){
     x+=range(3.2,7.4);y+=range(-3.5,4);points.push([x,y]);
     if(i%3===1)pen([[x,y],[x-2,y+4],[x+4,y+7],[x+3,y+11]],fire?'#e147197f':'#d7f8ffac',.94)
   }
   if(fire)stain(g,2,y,34,11,'217,71,17',.23);
   pen(points,fire?'#1c0e09':'#35557494',2.34);
   pen(points,fire?'#b84820':'#bbecffde',.95);pen(points.slice(4,7),fire?'#ffb44d':'white',.67)
 }else if(['chips','copper','slag','clay','shell'].includes(type)){
   const cols=({chips:['#342d26','#655c49','#a19478'],clay:['#703e2d','#ab6544','#e4ab68'],slag:['#261f21','#4b3b38','#91685a'],copper:['#482e22','#92693b','#d3ad67'],shell:['#534233','#bba37b','#f8e4b7']})[type];
   for(let j=0;j<12;j++){
     const x=range(-28,28),y=range(-6,6),w=range(.65,3.4)*(type==='shell'?.66:1);
     stone(x,y,w,range(.42,1.2)*w,...cols);
     if(type==='slag'&&j%3===0)dot(x-1,y-1,.76,.44,'#fa823c')
   }
 }else if(type==='web'){
   const flip=rand()<.5?-1:1;g.scale(flip,1);
   const point=(k,r)=>[r*(7+k*6),r*(-22+4*k)+r*r*6];
   for(let j=0;j<=5;j++)pen([[0,0],point(j,1)],'#bcd1ca94',.57);
   for(let t=.24;t<1;t+=.17)for(let j=1;j<=5;j++){
     const [x,y]=point(j-1,t),[u,v]=point(j,t);
     const mid=[(x+u)/2-.5,(y+v)/2+t*1.38];
     pen([[x,y],mid,[u,v]],'#caddd686',.57);
     if(rand()<.12)dot(...mid,.82,.74,'#e2ffffd9')
   }
 }else{
   const colors=({herb:['#487444','#93a94f','#d8aff8'],daisy:['#617537','#b8bd51','#fff8d7'],heath:['#4a6252','#8e9972','#afa4df'],oats:['#77702c','#bca651','#f3d881'],straw:['#805326','#be843a','#f0cb7e'],fern:['#265137','#76a554','#cbdd78'],cup:['#385833','#829656','#f5a451'],reed:['#316a51','#7fa75e','#eed79b'],ivy:['#2b4a32','#6d8a42','#9baf60'],moon:['#285259','#75aab2','#d2f6ff'],briar:['#194536','#729750','#faab36']})[type];
   const [base,light,bud]=colors;
   stain(g,0,2,24,7,'13,23,15',.39);
   for(let j=0;j<(type==='fern'||type==='ivy'?4:5);j++){
     const x=range(-17,17),y=j*1.5-3;
     for(let m=0;m<8;m++){
       const a=-.12-rand()*2.87,len=range(3,10);
       petal(x,y,a,len,base,rand()<.36?light:base,type==='reed'?.079:.152)
     }
     if(type==='fern'||type==='ivy'||type==='briar'){
       const dx=range(-13,15),dy=-range(9,18),p=t=>[x+dx*t,y+dy*(1.76*t-.76*t*t)];
       for(let k=1;k<=7;k++){
         const t=k/7,[px,py]=p(t);pen([p(t-.15),[px,py]],type==='briar'?'#c48851':light,.65);
         for(let s of [-1,1])petal(px,py,Math.atan2(dy*(1.76-t*1.52),dx)+s*(.82+rand()*.5),5.2-t*2.5,base,rand()<.26?'#9fb666':light,type==='ivy'?.43:.19);
         if(type==='briar'&&k===5&&j%2===0){
           for(let b=0;b<3;b++){
             const u=px+Math.cos(b*2)*1.35,v=py+Math.sin(b*2)*1.35;
             dot(u,v+.51,1.62,1.63,'#6f3814');dot(u,v,1.27,1.24,bud);dot(u-.48,v-.56,.58,.44,'#fff2a2')
           }
         }
       }
     }else{
       const u=x+range(-6,6),v=y-range(5,17);
       pen([[x,y],[(x+u)*.5,y-5],[u,v]],light,.77);
       if(type==='oats'||type==='straw'||type==='reed'){
         for(let b=0;b<5;b++)petal(u,v+b*1.14,-1.57+(b%2?1:-1)*.61,3.85,light,bud,.13)
       }else if(type==='cup'){
         dot(u,v,3.5,1.75,'#935b21');dot(u-.3,v-.9,3.16,1.4,bud);dot(u-.91,v-1.4,1.49,.5,'#ffe58e')
       }else{
         for(let b=0;b<5;b++)petal(u,v,b*1.256,range(1.38,2.86),bud,bud,.48);
         dot(u,v,.87,.82,'#daa338')
       }
     }
   }
 }
 smallArt.set(key,c);return c
}

// Dappled pools of light and small terrain features are part of the static chunk.
// The lattice is aligned to world pixels, including the samples beyond the chunk.
// Use one native-resolution scratch surface only while a sprite crosses the player.
// Erase roof pixels around the head and chest, keeping the distant eaves and doors solid.
let cutout=null;
R.drawCover=(g,im,x,y,w,h,px,py,H)=>{
 const a=g.globalAlpha;
 if(!FIFTH||a>=.999||!im.width||!im.height||w<=0||h<=0){g.drawImage(im,x,y,w,h);return}
 const iw=im.width,ih=im.height,lift=Math.max(28,H||53),t=Math.min(1,(1-a)/.52);
 if(!cutout)cutout=document.createElement('canvas');
 if(cutout.width<iw||cutout.height<ih){cutout.width=iw;cutout.height=ih}
 const q=cutout.getContext('2d');
 q.save();q.clearRect(0,0,iw,ih);q.drawImage(im,0,0);
 q.globalCompositeOperation='destination-out';
 q.scale(iw/w,ih/h);q.translate(px-x,py-y-lift*.53);
 q.scale(54,lift*.69+27);
 const f=q.createRadialGradient(0,0,0,0,0,1);
 for(const [v,c] of [[0,.995],[.4,.98],[.56,.88],[.76,.41],[1,0]])f.addColorStop(v,'rgba(0,0,0,'+(c*t)+')');
 q.fillStyle=f;q.fillRect(-1,-1,2,2);q.restore();
 g.globalAlpha=1-.065*t;
 g.drawImage(cutout,0,0,iw,ih,x,y,w,h);g.globalAlpha=a
};
// Distinct crown temperatures, applied only once to the native sprites. No per-frame filter.
let tintBytes=0;
const trees=new WeakMap();
function crown(im,num,cold,dry){
 if(!cold&&!dry&&num===0)num=2;
 if(num===0||!im.width||!im.height)return im;
 let pool=trees.get(im);if(!pool){pool=[];trees.set(im,pool)}
 const k=num+(cold?4:dry?8:0);
 if(pool[k])return pool[k];
 const bytes=im.width*im.height*4;
 if(bytes+tintBytes>14e6)return im;
 tintBytes+=bytes;
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
 const g=c.getContext('2d');
 g.drawImage(im,0,0);g.globalCompositeOperation='multiply';
 g.fillStyle=(cold?['','#d3e1ef','#e5efff','#c0d1e3']:dry?['','#e1b887','#bdada1','#d5d3d6']:['','#d6d5b5','#bfcead','#bfbd9a'])[num];
 g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-in';g.drawImage(im,0,0);
 pool[k]=c;return c
}
function treeHeight(i,j,o,hash){
 const h=hash(i*19+7,j*21+16);
 return o===35?(.74+hash(i*3+7,j*5+1)*.56)*(h<.23?.62+h:.88+.15*h):o===20?.69+.42*h:.84+.26*h
}
R.tree=(ctx,s,i,j,X,Y,o,hash,time,px,py,head)=>{
 const cold=o===35,dry=o===20,t=hash(i*5+38,j*17+1),b=hash(j+79,i*13),v=treeHeight(i,j,o,hash);
 const w=v*(cold?(SEVEN?.7+.68*b:.78+.49*b):.89+.23*b)*(t>.5?-1:1);
 const sway=Math.sin(time*1.3+i*1.7+j)*(cold?1.36:dry?.82:1.87);
 const lean=((t*2%1)-.5)*(cold?(SEVEN?.205:.119):.11)-sway/Math.max(1,s.ay);
 const c=crown(s.c,Math.floor(hash(i+52,j-12)*4),cold,dry);
 if(NINE)R.project(ctx,s.c,X,Y,s.w*Math.abs(w),s.h*v,s.ax*Math.abs(w),s.ay*v,1,w<0,byKey[cold?'snow':dry?'waste':'meadow'],(.15+.15*R.sun)*(cold?.81:1));
 ctx.save();ctx.transform(w,0,lean*v,v,X,Y);
 if(ctx.globalAlpha<.999){
   const h=(py-Y)/v;
   R.drawCover(ctx,c,-s.ax,-s.ay,s.w,s.h,(px-X-lean*v*h)/w,h,head/v)
 }else ctx.drawImage(c,-s.ax,-s.ay,s.w,s.h);
 ctx.restore()
};

// Share the quarry sheet with the crypt. Walkable and blocked tiles stay in the original map.
// Choose joints in world space, so a long stone can cross a cache boundary.
function* masonryFloor(g,E){
 const {D,OX,GS,HW,HH,N,T,place,skip,hash,noise}=E;
 if(!window.DK1?.quarry||!DK1.ready()||D.dk1)return;
 const {SL,under,SEAM,JOINT}=DK1.quarry();
 const right=D.bx+D.c.width/GS,bottom=D.by+D.c.height/GS;
 const floor=(i,j)=>i>0&&j>0&&i<N-1&&j<N-1&&!skip(j*N+i);
 const stone=(i,j)=>floor(i,j)&&(T[j*N+i]===3||T[j*N+i]===5);
 const tiles=new Path2D();
 let any=0;
 for(let j=D.j0-3;j<=D.j1+3;j++)for(let i=D.i0-3;i<=D.i1+3;i++){
   if(!stone(i,j))continue;
   const x=OX+(i-j)*HW,y=(i+j+1)*HH;
   if(x<D.bx-HW||y<D.by-HH||x>right+HW||y>bottom+HH)continue;
   tiles.moveTo(x-HW,y);tiles.lineTo(x,y-HH);tiles.lineTo(x+HW,y);tiles.lineTo(x,y+HH);tiles.closePath();any++
 }
 if(!any)return;
 g.save();
 g.fillStyle='#26232a9c';g.fill(tiles);
 if(TEX.rock){
   g.globalAlpha=.36;g.fillStyle=isoPat(g,E,'rock');g.fill(tiles);g.globalAlpha=1
 }
 yield 1;
 const px=1/112,s=px*.86;
 let n=0;
 // Long stones are staggered at alternating offsets, with half-buried edges in the damp hollows.
 for(let j=D.j0-4;j<=D.j1+4;j++){
   const k=j&7,J=JOINT[k],y0=SEAM[k],h=SEAM[k+1]-y0;
   const v=j+.5;
   for(let a=Math.floor((D.i0-5)/(8*.86));a<=Math.ceil((D.i1+5)/(8*.86));a++)for(let m=0;m<J.length;m++){
     const x0=J[m],w=(m+1===J.length?J[0]+896:J[m+1])-x0;
     const u=(a*896+x0+w*.5)*s,i=Math.floor(u);
     const x=OX+(u-v)*HW,y=(u+v)*HH;
     if(x<D.bx-88||x>right+88||y<D.by-52||y>bottom+52||!floor(i,j))continue;
     const left=Math.floor(u-w*s*.5+.06),end=Math.floor(u+w*s*.5-.06);
     if(!floor(left,j)||!floor(end,j))continue;
     const c=+stone(i,j)*.6+(+stone(left,j)+ +stone(end,j))*.2;
     if(!c)continue;
     const b=hash(i+121,j*3),l=noise(u*.29,v*.34,739);
     const value=c*.67+l*.46+b*.18;
     if(value<.655)continue;
     const surround=SEVEN&&E.layer&&(!stone(i,j+1)||!stone(i,j-1)||!stone(i-1,j)||!stone(i+1,j));
     const wear=Math.min(1,(value-.63)*3.4)*(surround?.63+.36*hash(i+37,j+165):1),loose=wear<.73;
     const p=place(u,v),fire=p.key==='forge',ice=E.layer===4,wet=p.key==='aquifer'||p.key==='depth';
     const variant=ice||wet?2:fire||b<.59?1:0;
     const rot=loose?(b-.5)*.14:0,dx=loose?(b-.5)*3.4:0;
     const draw=(im,dy,alpha)=>{
       g.save();g.globalAlpha=alpha;g.transform(HW*s,HH*px,-HW*s,HH*px,x+dx,y+dy);
       if(rot)g.rotate(rot);
       g.drawImage(im,x0,y0,w,h,-w*.5,-h*.5,w,h);g.restore()
     };
     draw(under,1.8,wear*.84);draw(SL[variant],0,wear*(ice?.68:.86));
     if(++n%29===0)yield 1
   }
 }
 g.restore()
}
// The crescent has an outer walk of fractured slate, with earth and wildflowers
// in the wide gaps. Its centre and the raised rim are unchanged.
function outerWalk(g,hash){
 const tau=2*Math.PI;
 g.save();
 for(let i=0;i<44;i++){
   const a=i*tau/44,b=a+.137,m=hash(i,537),r=151+hash(517,i)*8,R=r+9+m*24;
   if(m<.16)continue;
   const shades=['#2c3244','#3d4957','#56616b','#435367'];
   for(const lift of [3,0]){
     g.beginPath();g.arc(0,lift,r,a,b);
     g.lineTo((R-2)*Math.cos(b-.009),(R-2)*Math.sin(b-.009)+lift);
     g.arc(0,lift,R,b-.029,a+.011,true);g.closePath();
     g.fillStyle=lift?'#13151f':shades[i%4];g.globalAlpha=lift?.62:.42+.54*m;g.fill();
     g.lineWidth=1.2;g.strokeStyle='#121620';g.stroke()
   }
   g.beginPath();g.arc(0,0,R-1,a+.02,b-.042);g.strokeStyle='#b1c6cb8a';g.stroke();
   if(i%4!==1)continue;
   const t=a+.065;
   g.save();g.rotate(t);g.translate(r+8,0);
   g.strokeStyle='#1d2330';g.lineWidth=3;g.beginPath();g.moveTo(-5,0);g.lineTo(2,-4);g.lineTo(6,0);g.lineTo(2,4);g.closePath();g.stroke();
   g.strokeStyle='#9ccccc';g.lineWidth=1.2;g.stroke();g.restore()
 }
 g.globalAlpha=1;
 for(let i=0;i<34;i++){
   const a=tau*hash(i,451),r=154+hash(691,i)*36;
   g.save();g.translate(r*Math.cos(a),r*Math.sin(a));g.scale(1,2);
   stamp(g,i%3?'chips':'moon',i+23,hash,0,0,.34+.48*hash(212,i),.87);g.restore()
 }
 g.restore()
}

// Ground clusters are baked into the same world chunk. Only the rims of structures
// and the shoulders of paths receive taller plants.
function site(g,E,i,j,x,y,s,p,o,t,tree,stone,wall,m,r){
 const {hash,noise,N,T,layer,D}=E,k=p.key,q=j*N+i,h=n=>hash(s+97,n*107+86);
 const markAt=(type,x1,y1,size,alpha,id=0)=>stamp(g,type,s+id,hash,x+x1,y+y1,size,alpha);
 const cold=k==='ice'||k==='snow'||k==='winter',fire=k==='cinder'||k==='ember';
 if(layer){
   const ice=layer===4,hot=k==='forge',wet=k==='aquifer',mine=k==='mine',large=D.dk1&&window.DK1?.ready();
   if(wall&&!large){
     // Join the broken edge to the neighbouring rock, never raise the walkable floor.
     for(const [d,a,b]of [[1,16,8],[-1,-16,-8],[N,-16,8],[-N,16,-8]]){
       if(!E.skip(q+d))continue;
       const shade=ice?'29,41,64':wet?'15,43,46':'23,18,24';
       stain(g,x+a,y+b,36,15,shade,.73);
       markAt(ice?'icefall':hot?'basalt':'scree',a*1.15,b*1.19,.6+h(d)*.56,.68+h(d+3)*.23,d);
       if(h(d+41)>.7)markAt(p.features[0],a,b-1,.54+h(d+1)*.45,.79,d+1)
     }
   }
   if(stone||o===21||o===16||o===17){
     stain(g,x+1,y+2,35,12,ice?'27,44,71':'13,11,17',.48);
     if(m<.79)markAt(ice?'icefall':hot?'basalt':large?'ivy':wet?'shingle':'scree',h(9)*19-10,5,.51+r*.38,.79);
     if(ice||wet||mine||hot)markAt(hot?'coal':wet?'quartz':ice?'rime':'ore',r>.5?-14:13,5,.5+m*.56,.87,3)
   }
   if(o||large||wall)return;
   if(m<.105&&noise(i*.25,j*.25,113)>.53){
     const cx=(r-.5)*32,cy=h(1)*13-7;
     if(wet||ice){
       stain(g,x+cx,y+cy,51,18,wet?'21,110,115':'71,112,162',.29);
       markAt(ice?'crack':'quartz',cx,cy,.42+h(2)*.48,.64)
     }else if(hot){
       stain(g,x+cx,y+cy,37,18,'188,68,21',.23);
       markAt('coal',cx,cy,.68+h(5)*.64,.85);
       markAt('slag',cx+6,cy+2,.82,.72,2)
     }else{
       markAt(mine?'ore':r>.67?'copper':'chips',cx,cy,.47+h(7)*.46,.72);
       markAt('scree',cx-5,cy+1,.44+h(6)*.38,.56,5)
     }
   }
   return
 }
 if(cold){
   if(tree||stone){
     const dx=(r-.5)*12;
     stain(g,x+dx+4,y+1,43,11,'54,85,119',.39);
     stain(g,x+dx-9,y+4,25,5,'233,249,255',.57);
     if(o===35&&m<.77)markAt('snow',dx-3,2,.5+.45*r,.51);
     if(o===36){
       stain(g,x-4,y+3,35,17,'34,148,202',.29);
       markAt('crack',dx,3,1.12,.83);markAt('rime',dx-16,5,.62,.91)
     }
   }else if(!o&&t!==3&&t!==13&&m<.097&&r<.61){
     const cx=x+(r-.45)*29,cy=y+h(2)*15-8;
     // Fine leeward ridges, tapered almost flat at both ends.
     for(let a=0;a<2;a++){
       const w=12+h(a)*28,dy=cy+a*2.3;
       g.beginPath();g.moveTo(cx-w,dy+2);g.quadraticCurveTo(cx,dy-3-r*3,cx+w,dy-2);
       g.quadraticCurveTo(cx,dy+1,cx-w,dy+2);
       g.fillStyle=a===0?'#eafaff39':'#546e931e';g.fill()
     }
   }
   return
 }
 const town=k==='dawn'||k==='port'||k==='sol'||k==='clay';
 if(town||fire){
   if(o===7||o===8||o===11||o===12||o===16||o===17){
     stain(g,x+3,y+2,24,8,'31,18,12',.48);
     if(m<.71)markAt(fire?'basalt':k==='clay'?'clay':k==='port'?'shell':r<.44?'herb':'ivy',m*16-7,3,.42+r*.38,.8);
     if(o===7)stain(g,x-2,y,24,13,'233,153,57',.23)
   }
 }
 if(fire){
   if(tree||stone||o>=44||t===9&&m<.079&&r>.39){
     markAt('basalt',h(55)*19-9,tree||stone?5:1,(tree||stone?.84:.49)+r*.45,.89);
     if(m<.5&&h(43)<.51)markAt('coal',7,2,.63+r*.55,.91,1)
   }
   return
 }
 if(k==='clay'||k==='sand'||k==='spring'){
   if(o===22||o===23||stone){
     stain(g,x-1,y+3,34,9,'97,56,23',.39);
     markAt('shale',3,3,.5+r*.48,.77);
     markAt(k==='spring'?'rush':'thistle',r<.5?14:-15,2,.44+h(6)*.35,.83,3)
   }else if(!o&&t===4&&m<.088&&noise(i/3.4,j/3.4,234)>.49){
     markAt('shale',13*r,-4,.36+r*.39,.59);
     if(r>.71)markAt('thistle',-5,3,.4+h(4)*.3,.77,7)
   }
   return
 }
 if(o===18||o===19){
   const tent=o===18;
   stain(g,x+5,y, tent?47:30,tent?18:12,'44,22,12',.67);
   for(const d of [-1,1]){
     const u=d*(tent?28:9);
     markAt(r>.75?'shale':'chips',u,4,.58+h(d)*.33,.81,d);
     if(tent){
       g.beginPath();g.moveTo(x+u*1.25,y-4);g.lineTo(x+u*1.25,y+6);g.strokeStyle='#41291c';g.lineWidth=2.4;g.stroke();
       g.beginPath();g.moveTo(x+u*.48,y-26);g.lineTo(x+u*1.25,y);g.strokeStyle='#d5ac6a';g.lineWidth=.93;g.stroke()
     }
   }
   return
 }
 if(t===1||t===3||t===5||o&&!(tree||stone||o===13||o===5||o===6))return;
 const thorn=k==='thorn',web=k==='web',wood=thorn||web||k==='moss',dry=t===6||k==='camp'||k==='orc'||k==='waste';
 const verge=T[q-1]===1||T[q+1]===1||T[q-N]===1||T[q+N]===1;
 const patch=noise(i/3.8,j/3.9,563),clump=patch>.56;
 if(tree||stone){
   const flip=r<.5?1:-1;
   stain(g,x+2,y+4,48,16,thorn?'22,37,23':'30,26,16',.45);
   if(tree)markAt('roots',0,2,.76+h(7)*.53,.94);
   const shrub=thorn?'bramble':dry?'thistle':k==='moon'?'moon':'coppice';
   markAt(shrub,flip*(12+h(2)*10),5,.62+h(3)*.63,wood?.98:.85);
   if(tree||clump)markAt(dry?'oats':web?'fern':thorn?'briar':k==='moon'?'heath':'ivy',-flip*17,6,.76+h(4)*.45,.91,3);
   if(web&&tree){
     markAt('web',0,0,1.45,.95);
     markAt('web',flip*11,4,.89,.9,5)
   }
   if(wood&&r<.68)markAt(shrub,-flip*31,10,.55+h(5)*.45,.81,6)
 }else if(m<(wood?.073:.018)+(clump?(wood?.23:.072):0)+(verge?.09:0)){
   const u=(r-.5)*38,v=h(2)*18-9;
   if(web&&r<.41)return;
   const type=dry?'thistle':thorn&&h(6)<.67?'bramble':web&&r<.64?'fern':k==='moon'?'moon':'coppice';
   markAt(type,u,v,.36+h(4)*(clump?.57:.34),.68+h(3)*.28);
   if(clump&&wood&&h(1)>.36)markAt(k==='moss'?'cup':thorn?'fern':'ivy',u-17,v+5,.49+h(11)*.39,.78,2)
 }
}

// Sample the same continuous field as the water painter. Skip piers, deep water and
// open sand between reed beds. No screen-coordinates or frame-time randomness.
R.strand=function*(g,E,L,field,stone,H,N){
 if(!FIFTH||!GON)return;
 const {HW,HH,OX,noise,place,piers}=E;
 let n=0;g.save();
 for(const [i,j]of L){
   if(++n%80===0)yield 0;
   const q=j*N+i;
   if(E.dd[q]>2||piers[q]||E.O[q]===9)continue;
   const density=noise(i/3.45,j/3.45,935);
   const count=SEVEN?5+Math.floor(density*7):2+Math.floor(density*6);
   for(let z=0;z<count;z++){
     const u=i+H(i,j,z+742),v=j+H(i,j,z+792),f=field(E,u,v);
     if(f<.21||f>.89)continue;
     const p=place(i+.5,j+.5);if(!p)continue;
     const k=p.key,fire=k==='ember'||k==='cinder',ice=k==='ice'||k==='winter'||k==='snow',
       desert=k==='sand'||k==='clay',port=k==='port',a=H(i,j,z+801),b=H(i,j,z+822);
     const x=(u-v)*HW+OX,y=(u+v)*HH;
     if(SEVEN&&f>.36&&f<.64&&a<.58){
       const tint=ice?'165,202,229':desert?'188,148,89':fire?'118,61,38':'119,111,66';
       stain(g,x,y,16+a*16,5+a*6,tint,.42);
       stamp(g,ice?'frostbed':desert?'silt':fire?'basalt':'shorescree',i*159+j+z,E.hash,x,y,.4+b*.52,.88);
       if(!ice&&!fire&&!port&&b>.73)stamp(g,'brine',i+z*69,E.hash,x+2,y-1,.35+.44*a,.92)
     }
     if(f>.49&&b<density*.62&&!fire&&!ice&&!desert&&!port){
       stain(g,x,y+1,21,6,'14,35,28',.45);
       stamp(g,a<.68?'rush':'coppice',i*111+j*35+z,E.hash,x,y,.37+a*.39+density*.37,.78+.16*b)
     }else if(f>.36&&b>.73&&density>.22){
       stamp(g,fire?'basalt':ice?'icefall':desert?'shale':'shingle',i*143+j+z,E.hash,x,y,.37+a*.72,.62+.26*density)
     }else if(f<.55&&a<.18+density*.28&&b>.12){
       const w=4+a*8,d=f>.42?1:.7;
       stain(g,x,y,w*1.47,w*.46,'6,26,27',.56);
       g.globalAlpha=d;stone(g,(H(i,j,z+854)*4)|0,x,y,.051+b*b*.16,b>.5,fire||desert);
       g.globalAlpha=1;
       g.beginPath();g.moveTo(x-w,y+1);g.quadraticCurveTo(x,y+2+b*3,x+w,y+.6);
       g.lineWidth=.59+b*.43;g.strokeStyle=fire?'#e6b69163':'#b1ddd979';g.stroke()
     }
   }
 }
 g.restore()
};

// Broken bronze and shell inlays seating the three market hearths. Blank sightlines at the centre.
function crest(g,x,y,r,n,red,sea){
 g.save();g.translate(x,y);g.scale(1,.5);if(!red&&!sea)g.globalAlpha*=.63;
 const tau=Math.PI*2,light=red?'#ffdb83':sea?'#b1ded0':'#b5a584',ink=red?'#591f13':sea?'#1b302d':'#40372b';
 const color=red?'#ae5728':sea?'#427d77':'#78694f';
 if(TEN&&(red||sea)){
   // A compass rose set in the sandstone and the harbour tide dial.
   g.save();g.scale(r/150,r/150);
   for(let j=0;j<n;j++){
     g.rotate(tau/n);g.save();g.rotate(Math.PI/n);
     for(const sign of [-1,1]){
       g.save();g.scale(sign,1);
       g.beginPath();g.moveTo(0,62);g.quadraticCurveTo(9,85,23,91);
       g.quadraticCurveTo(8,92,0,109);g.quadraticCurveTo(6,88,13,88);
       g.closePath();g.fillStyle=red?'#9a4a28':'#35685e';g.fill();
       g.lineWidth=1.35;g.strokeStyle=ink;g.stroke();
       g.beginPath();g.moveTo(0,63);g.quadraticCurveTo(9,86,22,91);
       g.strokeStyle=light;g.stroke();g.restore()
     }
     for(const [y,d,c] of [[88,5,ink],[87,3.85,light],[87,2.8,red?'#41847b':'#1a6163'],[86,1,'#fff3cd']]){
      g.fillStyle=c;g.beginPath();g.arc(0,y,d,0,tau);g.fill()
     }
     g.restore()
   }
   for(let j=0;j<n*4;j++){
    g.rotate(tau/(n*4));g.fillStyle=ink;g.fillRect(-.93,43,1.9,j%4?5:9);
    g.fillStyle=light;g.fillRect(-.28,44,.9,j%4?3:6)
   }
   g.restore()
 }
 const inner=red?.43:sea?.47:.255;
 for(let j=0;j<n;j++){
   g.save();g.rotate(j*tau/n);
   const a=inner*r,b=r*(red?.751:sea?.72:j%3===0?.605:.508),w=r*(red?.072:sea?.055:.034),m=a+(b-a)*.43;
   g.beginPath();g.moveTo(0,a);g.quadraticCurveTo(w*.59,a+w*.63,w,m);
   if(sea)g.bezierCurveTo(w*1.83,m-w,w*1.84,b,-w*.25,b);
   else g.lineTo(0,b);
   g.lineTo(-w,m);g.closePath();
   g.lineWidth=3.5;g.strokeStyle=ink;g.stroke();g.fillStyle=color;g.fill();
   g.lineWidth=1.23;g.strokeStyle=light;g.beginPath();g.moveTo(0,a+1);g.lineTo(-w+.85,m);g.lineTo(0,b-2);g.stroke();
   g.fillStyle=ink;g.beginPath();g.moveTo(0,a+1);g.lineTo(w*.56,m);g.lineTo(0,b-1);g.fill();
   g.beginPath();g.arc(0,m,w*.36,0,tau);g.fillStyle=sea?'#9ed1bb':red?'#e5c78b':'#31574a';g.fill();
   g.lineWidth=1.25;g.stroke();
   if(!sea&&!red){
     for(const side of [-1,1]){
       g.beginPath();g.moveTo(side*4,a-1);g.bezierCurveTo(side*20,a+22,side*25,m-8,side*31,m+7);
       g.bezierCurveTo(side*25,m+12,side*15,m+5,side*4,a-1);
       g.fillStyle=color;g.fill();g.strokeStyle=ink;g.lineWidth=1.9;g.stroke();
       g.beginPath();g.moveTo(side*14,a+18);g.lineTo(side*27,m+5);g.lineWidth=1;g.strokeStyle=light;g.stroke()
     }
   }
   g.restore()
 }
 g.restore()
}

function* colourLand(g,E){
 const {D,GS,OX,HW,HH,T,N,noise,place,skip}=E;
 const step=16,x0=Math.floor(D.bx/step)-1,y0=Math.floor(D.by/step)-1;
 const w=Math.ceil(D.c.width/(GS*step))+4,h=Math.ceil(D.c.height/(GS*step))+4;
 const map=document.createElement('canvas');map.width=w;map.height=h;
 const ctx=map.getContext('2d'),im=ctx.createImageData(w,h),d=im.data;
 for(let b=0;b<h;b++){
  if(b%16===15)yield 0;
  for(let a=0;a<w;a++){
    const x=((x0+a)*step-OX)/HW,y=(y0+b)*step/HH,u=(y+x)*.5,v=(y-x)*.5;
    if(u<0||v<0||u>=N||v>=N)continue;
    const q=Math.floor(v)*N+Math.floor(u);if(skip(q))continue;
    const p=place(u,v);if(!p)continue;
    const t=T[q],L=localLight(noise,u,v,p),s=noise(u*1.38,v*1.38,382);
    const key=p.key;
    let light=Math.min(1,Math.max(0,L+(s-.5)*.51));
    if(key==='web'||key==='crypt'||key==='depth')light*=.76;
    if(key==='ice'||key==='snow')light*=.81;
    const f=Math.min(1,Math.max(0,(light-.27)*2.06));
    const i=(b*w+a)*4,lo=p.shade,hi=p.lit;
    let weight=(.052+Math.abs(light-.5)*(light>.5?.24:.45))*p.lift;
    if(t===1||t===3)weight*=.67;
    if(key==='cinder'||key==='forge'||key==='ember'){
       const vein=noise((u+v)*.47,(u-v)*1.54,913);
       weight*=.72+vein*.49;
       if(t!==1&&t!==3&&vein>.56){const hot=(vein-.56)*1.5;
         d[i]=126+80*hot;d[i+1]=61+40*hot;d[i+2]=34;d[i+3]=15+52*hot;continue}
    }
    if(key==='crypt'||key==='depth'){weight*=1.28;if(light>.49)weight+=.036}
    if(key==='snow'||key==='winter'){d[i]=211;d[i+1]=193;d[i+2]=163;d[i+3]=17+12*s;continue}
    d[i]=lo[0]+(hi[0]-lo[0])*f;d[i+1]=lo[1]+(hi[1]-lo[1])*f;d[i+2]=lo[2]+(hi[2]-lo[2])*f;
    d[i+3]=Math.min(.32,weight)*255
  }
 }
 ctx.putImageData(im,0,0);
 g.save();g.globalCompositeOperation='source-atop';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';
 g.drawImage(map,(x0-.5)*step,(y0-.5)*step,w*step,h*step);g.restore();map.width=0;yield 1
}
function stamp(g,type,seed,hash,x,y,size,a){
 const im=mark(type,seed,hash),old=g.globalAlpha;
 if(TEN&&type==='drift'){
   g.save();g.translate(x,y);g.rotate((hash(seed,761)-.5)*.37);
   g.globalAlpha=old*a*(.32+.49*hash(seed,62));
   g.drawImage(im,-46*size,-39.5*size,92*size,60*size);g.restore();return
 }
 if(TEN&&/^(sorrel|fern|honeythorn|flax|bell|seafern|embersage|briar|bluebells|hazel|mooncap)$/.test(type)){
   const h=hash(seed,725),v=hash(seed,729);
   g.save();g.translate(x,y);g.transform((h<.5?-1:1)*(.73+.49*v),0,(h-.5)*.42,.63+.56*h,0,0);
   g.globalAlpha=old*a*(.77+.23*v);g.drawImage(im,-46*size,-39.5*size,92*size,60*size);g.restore();return
 }
 if(FIFTH&&(type==='coal'||type==='crack')){
   g.save();g.translate(x,y);g.scale(1,.57);g.rotate(hash(seed,944)*Math.PI);
   g.scale(.76+hash(121,seed)*.58,1.42);g.globalAlpha=old*a*.85;
   g.drawImage(im,-46*size,-39.5*size,92*size,60*size);g.restore();return
 }
 g.globalAlpha=old*a;
 g.drawImage(im,x-46*size,y-39.5*size,92*size,60*size);g.globalAlpha=old
}
// Natural 06. Sample the actual painted base once per image, rather than
// guessing a rectangle from the collision map. No readback of the main canvas.
const plinths=new WeakMap();
function traceBase(im,w,h){
 const W=Math.ceil(w),H=Math.ceil(h);
 const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;
 const c=tmp.getContext('2d',{willReadFrequently:true});c.drawImage(im,0,0,W,H);
 const pixels=c.getImageData(0,0,W,H).data,base=new Int16Array(W).fill(-1);
 for(let x=0;x<W;x++){
   for(let y=H-1;y>=1;y--){
     const k=(y*W+x)*4;
     if(pixels[k+3]<139||pixels[k-4*W+3]<94)continue;
     base[x]=y+1;break
   }
 }
 if(NINE){base.sky=new Int16Array(W);for(let x=0;x<W;x++)for(let y=0;y<base[x];y++)if(pixels[(y*W+x)*4+3]>158){base.sky[x]=y;break}}
 if(SEVEN)base.lamps=windowLights(pixels,base,W,H);
 if(EIGHT&&W>108)base.step=threshold(pixels,base,W,H);
 tmp.width=0;return base
}
function plinth(im,w,h,p,kind,mirror){
 const W=Math.ceil(w),H=Math.ceil(h),bed=traceBase(im,w,h);
 const arid=p.key==='clay'||p.key==='sand',ice=p.key==='winter'||p.key==='snow',ash=p.key==='ember'||p.key==='cinder',
  city=p.key==='dawn'||p.key==='sol',hall=kind==='house',board=kind==='board',tent=kind==='tent';
 const colour=ice?'29,51,94':arid?'76,36,21':ash?'27,14,27':'17,21,24';
 let bottom=0,x1=W,x2=0;
 for(let i=0;i<W;i++)if(bed[i]>bottom)bottom=bed[i];
 if(!bottom)return null;
 if(SEVEN&&hall)fitLight(im,W,H,bed,bottom);
 const depth=Math.min(109,Math.max(15,h*.43)),top=Math.floor(bottom-depth-14),left=36;
 const C=document.createElement('canvas');C.width=Math.ceil(w+left+Math.min(101,h*.56)+36);C.height=Math.ceil(bottom-top+50);
 const g=C.getContext('2d');g.translate(left,-top);
 let k=17+W*931+p.id*123;const rnd=()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<W;i++)if(bed[i]>bottom-depth){x1=Math.min(x1,i);x2=i}
 // Occlusion darkens towards the joint. The far side lies in shade.
 for(let x=x1;x<=x2;x+=3){
   const y=bed[x];if(y<bottom-depth||board&&y<bottom-6)continue;
   const u=(x-x1)/(x2-x1||1),side=.7+u*.48;
   stain(g,x+1,y-1.4,9,4.2,colour,.41*side);
   if((x-x1)%6===0)stain(g,x+3,y-.8,18,9+rnd()*4,colour,.2*side);
   if((hall||tent||board)&&u>.53&&x%2===0){
     const len=Math.min(69,h*.33)*(.52+u*.48);
     for(let j=1;j<=5;j++){
       const a=j/5;
       stain(g,x+len*a,y-3+len*.36*a,11+11*a,6+4*a,colour,.105*(1.14-a*.59))
     }
   }
 }
 const speck=(x,y,s)=>{
    stain(g,x+1,y+1,s*2.4,s,colour,.52);
    g.fillStyle=ice?'#91a7be':arid?'#906043':ash?'#523733':'#655843';
    g.beginPath();g.moveTo(x-s,y);g.lineTo(x-s*.6,y-s*.7);g.lineTo(x+s*.2,y-s*.83);g.lineTo(x+s,y-.4);g.lineTo(x+s*.6,y+s*.4);g.lineTo(x-.7*s,y+s*.37);g.fill();
    g.fillStyle=ice?'#f0faff':arid?'#e4b177':ash?'#b37a4e':'#ad996e';
    g.fillRect(x-s*.65,y-.69*s,s,.48*s)
 };
 const patch=(x,y)=>{
   if(ice||arid){
     const radius=2+5*rnd();
     stain(g,x+1,y+1.6,radius*1.9,radius*.65,colour,.24);
     for(let b=0;b<4;b++){
       const r=radius*(.37+.53*rnd()),cx=x+radius*(rnd()-.5),cy=y+rnd()*1.7;
       stain(g,cx,cy,r+2,r*.55,ice?'172,192,207':'157,110,66',.42);
       stain(g,cx-1,cy-.51,r,r*.32,ice?'219,232,244':'190,139,90',.42);
       speck(cx+2*rnd(),cy,.6+rnd()*.85)
     }
   }else if(!ash&&!board){
     stain(g,x,y+1,9,4,'19,29,19',.56);
     for(let n=0;n<13;n++){
       const q=x+rnd()*12-6,r=y+rnd()*3,dx=rnd()*6-3,dy=1+rnd()*5;
       g.fillStyle=n%4===0?'#b4ad62':n%2?'#374a2a':'#798044';
       g.beginPath();g.moveTo(q,r);g.lineTo(q+dx, r-dy);g.lineTo(q+1.8,r-1);g.fill()
     }
   }
 };
 // Weather gathers at the corners. Keep shop steps and doorways readable.
 for(let x=x1;x<=x2;x++){
   const y=bed[x];if(y<bottom-depth||board&&y<bottom-6||kind==='prop')continue;
   const u=(x-x1)/(x2-x1||1),edge=u<.13||u>.81||u>.49&&u<.6;
   if(!edge&&!arid&&!ice||!edge&&rnd()<.86)continue;
   if(rnd()<(city?.074:.24))speck(x+1,y+1+5*rnd(),.47+1.12*rnd());
   if(rnd()<(city?.055:.15))patch(x,y+1+rnd()*1.5)
 }
 if(SEVEN&&hall){
   const dust=arid?'silt':ice?'frostbed':ash?'emberbed':city?'brine':'shorescree';
   for(const x of [x1+8,x2-7]){
     const y=bed[x];if(!y||y<bottom-depth)continue;
     const hash=(i,j)=>{const v=Math.sin(i*94.82+j*16.348)*23877;return v-Math.floor(v)};
     stamp(g,dust,(W+x)|0,hash,x,y+2,.63+.27*rnd(),.93)
   }
 }
 if(EIGHT)stoop(g,bed,w,h,bottom,x1,x2,p,kind,rnd);
 if(TEN&&(hall||tent))sill(g,bed,x1,x2,bottom,depth,ice,arid,ash,rnd);
 if(ELEVEN&&p.dust&&(hall||tent||board||kind==='prop')){
   // Follow actual roof support and foundation contours. Leave gaps in doorways.
   g.save();
   for(let a=x1+2;a<x2-5;a+=3){
     const b=bed[a],d=bed[a+3];
     if(b<bottom-depth*.68||Math.abs(d-b)>3||rnd()<.28)continue;
     const v=(a-x1)/(x2-x1||1);
     if(v>.37&&v<.61&&hall)continue;
     stain(g,a+3,b+1.6,10+rnd()*7,3.4+rnd()*2.9,p.dust.join(','),.48);
     for(let j=0;j<3;j++){
       const r=a+rnd()*6,q=b+1+rnd()*4,h=ice||ash||arid?1:1+rnd()*3;
       g.fillStyle=palette(p.dust,.78);g.fillRect(r,q-h,1.4,h+1);
       g.fillStyle=palette(j===0?p.edge:p.leaf,.79);g.fillRect(r-.5,q-h-.6,1.32,.93)
     }
   }
   g.restore()
 }
 return {c:C,x:left,y:top,cast:NINE&&(hall||kind==='prop'||board)?houseShadow(W,H,bed,bottom,p,mirror):null}
}
R.sill=(g,im,x,y,w,h,p,kind='house',mirror=false)=>{
 if(!SIXTH||!p||!im?.width||!im.height||w<8||h<10||w>560||h>530)return;
 let variants=plinths.get(im);if(!variants)plinths.set(im,variants=new Map());
 const key=kind+'|'+p.id+'|'+w+'|'+h+(NINE&&mirror?'m':'');
 if(!variants.has(key)){
   try{variants.set(key,plinth(im,w,h,p,kind,mirror))}
   catch(e){if(e.name!=='SecurityError')throw e;variants.set(key,null)}
 }
 const b=variants.get(key);if(!b)return;
 if(b.cast){g.save();g.globalAlpha*=.28+.72*R.sun;g.drawImage(b.cast.c,x,y+b.cast.top);g.restore()}
 g.save();g.translate(x+(mirror?w:0),y);if(mirror)g.scale(-1,1);
 g.drawImage(b.c,-b.x,b.y);g.restore()
};
// Static contact and reflected light for smaller props. Baked by world coordinate.
function around(g,p,x,y,o,seed,hash,layer){
 if(!o)return;
 const cold=/^(snow|winter|ice|cave|vein|throne)$/.test(p.key);
 const low=/^(crypt|depth|barrow|cave|vein|throne|mine|aquifer|forge)$/.test(p.key);
 const material=cold?'25,57,89':low?'7,10,21':'24,18,13';
 if(o===7||o===11||o===12||o===16||o===17||o===19||o===3||o===21||o===22||o===36||o===37||o===20||o===2){
   const r=o===11||o===37?19:o===7||o===22?6:12;
   stain(g,x,y,1.42*r,r*.53,material,.42);
   const length=o===19||o===7||o===20?34:o===3||o===22?22:12;
   for(let i=1;i<6;i++)stain(g,x+length*i*.19,y+length*i*.075,r*.55+i,r*.27+i*.5,material,.16-i*.015);
   if(o===36||low&&o===2){
     stain(g,x-5,y+1,48,21,p.lit.join(','),.21);
     stain(g,x-7,y,21,7,p.lit.join(','),.26)
   }
 }
 if(o===18){
   stain(g,x+4,y-1,48,14,material,.49);
   for(let s of [-1,1]){
     const tx=x+s*33,ty=y+7;
     stain(g,tx,ty,12,5,material,.48);stamp(g,'straw',seed+s,hash,tx,ty+1,.48,.8)
   }
 }
 if((o===35||o===1||o===37)&&cold){
   for(let v=0;v<8;v++){
     const u=x+hash(v+21,seed)*20-10,z=y+hash(seed,v+11)*5,r=2+hash(v,seed+92)*7;
     stain(g,u+1,z+1,r*1.4,r*.53,material,.51);
     stain(g,u,z,r,r*.49,'220,239,252',.91);
     stain(g,u-1,z-.61,r*.61,r*.2,'252,255,255',.77)
   }
 }
 if((o===1||o===2)&&!layer&&/^(web|thorn|moss|meadow|fields)$/.test(p.key)){
   for(let j=0;j<6;j++){
     const q=hash(seed,j+34),u=x+(q-.5)*69,v=y+hash(j+4,seed)*17-6;
     stain(g,u,v,13,5,p.shade.join(','),.26);
     stamp(g,j%2?'fern':p.features[0],seed+j,hash,u,v,.34+hash(seed+12,j)*.32,.88)
   }
 }
}

// Woven pennants hung from the existing timber. Match the brass inlays in
// the village squares. The ivory paper and the text above remain untouched.
const pennants=new Map();
R.colours=(g,p)=>{
 if(!SIXTH||!p)return;
 let c=pennants.get(p.id);
 if(!c){
   const [dye,silk,trim,num]=({
      sol:['#253e26','#628145','#f4cb71',8],port:['#154047','#327c80','#fae0ac',4],
      dawn:['#1c2943','#435476','#ffd678',6],winter:['#243b63','#5185a0','#deffff',6],
      clay:['#571f20','#9c4732','#ffce74',4],ember:['#461a23','#852f28','#ffa950',3]
   })[p.key]||['#393129','#765239','#edba6b',4];
   c=document.createElement('canvas');c.width=196;c.height=148;
   const a=c.getContext('2d');a.setTransform(2,0,0,2,98,0);
   const poly=(path,fill,stroke,w=.65)=>{
      a.beginPath();for(const [x,y] of path)a.lineTo(x,y);a.closePath();
      if(fill){a.fillStyle=fill;a.fill()}if(stroke){a.strokeStyle=stroke;a.lineWidth=w;a.stroke()}
   };
   for(const side of [-1,1]){
     a.save();a.translate(side*34.25,21-2.1*side);a.scale(side,1);
     const gradient=a.createLinearGradient(-2,0,6,0);
     gradient.addColorStop(0,dye);gradient.addColorStop(.34,silk);gradient.addColorStop(1,dye);
     const points=[[-1,1],[6,0],[5,18],[4,28],[1.2,24],[-2,28],[-1,16]];
     poly(points.map(([x,y])=>[x+.9,y+1]),'#140f0bbb');
     poly(points,gradient,'#221710');
     poly([[0,3],[4.8,2],[4.6,3.3],[0,4.2]],trim);
     poly([[-.8,23],[1.8,19],[4,22.6],[1.7,20.9]],trim);
     a.fillStyle=trim;a.fillRect(-1.6,.2,8,1.2);
     a.translate(2.1,11);
     const star=[];
     for(let n=0;n<2*num;n++){
       const t=n*Math.PI/num,r=n%2?.36:1;star.push([Math.sin(t)*r*2.85,Math.cos(t)*r*5.2])
     }
     poly(star,trim);poly([[0,-2],[.8,0],[0,2],[-.8,0]],dye);a.restore()
   }
   pennants.set(p.id,c)
 }
 g.drawImage(c,-49,-88,98,74)
};
// Trails are drawn once on the ground, independent of the camera and list order.
// Store only a few recent steps. Travel, teleportation and layer switches reset them.
const steps=[];let lastStep=null,leg=1;
R.trail=(g,x,y,cx,cy,t,soil,lay,show)=>{
 if(!SIXTH)return 0;
 const cold=soil===11||soil===12,kind=cold?1:soil===4?2:soil===9?3:0;
 if(!show||lay||!lastStep||t<lastStep.t||Math.hypot(lastStep.x-x,2*(lastStep.y-y))>62||t-lastStep.t>1){
    steps.length=0;lastStep=show&&!lay?{x,y,t}:null;return 0
 }
 const dx=x-lastStep.x,dy=(y-lastStep.y)*2,d=Math.hypot(dx,dy);lastStep.t=t;
 if(d>=15){
   const a=Math.atan2(dy,dx),r=3*leg;
   if(kind&&lastStep.kind===kind){
     steps.push({x:lastStep.x-Math.sin(a)*r,y:lastStep.y+Math.cos(a)*r*.5,t,kind,a});
     leg=-leg
   }
   lastStep={x,y,t,kind}
 }
 while(steps.length>14||steps.length&&t-steps[0].t>5.4)steps.shift();
 for(const q of steps){
    const v=Math.min(1,(5.4-(t-q.t))*.52),ice=q.kind===1;
    if(v<=0)continue;
    g.save();g.translate(q.x-cx,q.y-cy);g.scale(1,.54);g.rotate(q.a);g.globalAlpha*=v*.8;
    const col=ice?'31,62,100':q.kind===2?'85,48,20':'26,15,17';
    stain(g,0,0,7,3.5,col,.39);stain(g,1.8,.1,3.65,2.55,col,.54);stain(g,-2.9,0,2.05,2.3,col,.52);
    g.fillStyle=ice?'rgba(239,250,255,.72)':'rgba(251,199,130,.33)';g.fillRect(.2,1.9,2.9,.68);g.restore()
 }
 return steps.length
};

// Underworld mask. Keep surface ripples outside the cut and break up its
// straight pixel edge with a lip of rough stone. Never change walkability.
const rims=new Map();
function crag(p,key,hash){
 const id=8*p.id+(key&7);if(rims.has(id))return rims.get(id);
 const c=document.createElement('canvas');c.width=152;c.height=88;
 const g=c.getContext('2d');g.setTransform(2,0,0,2,76,44);
 const point=(x,y,rx,ry,face)=>{
    const poly=(list,rgb)=>{
      g.beginPath();for(const [a,b]of list)g.lineTo(x+a*rx,y+b*ry);g.closePath();g.fillStyle=rgb;g.fill()
    };
    poly([[-1,.1],[-.5,-.85],[.25,-1],[1,-.23],[.74,.5],[.1,.9],[-.82,.57]],'#111019');
    poly([[.25,-.94],[.95,-.22],[.69,.5],[.1,.8],[-.01,-.25]],palette(p.shade,.51));
    poly([[-1,.04],[-.51,-.86],[.24,-.95],[.65,-.43],[-.03,.21]],palette(p.leaf,face));
    poly([[-1,.04],[-.51,-.86],[.22,-.95],[-.39,-.62]],palette(p.lit,face*.59))
 };
 stain(g,0,0,36,19,'12,11,19',.92);
 let t=0;const rand=()=>hash(id*47+17,++t*53);
 for(let q=0;q<28;q++){
   const u=(rand()-.5)*46,v=(rand()-.5)*15,r=1.1+rand()**2*6.1;
   point(u,v,r,r*.83,.12+rand()*.46)
 }
 rims.set(id,c);return c
}
R.cliff=(g,M,N,range,iso,place,hash)=>{
 const [a,b,c,d]=range;
 for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){
   const q=i+j*N;if(!M[q])continue;
   if(M[q+N]&&M[q-N]&&M[q-1]&&M[q+1])continue;
   const p=place(i+.5,j+.5);if(!p)continue;
   for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1]]){
     if(M[q+di+dj*N])continue;
     const [x,y]=iso(i+.5+di*.5,j+.5+dj*.5);
     const seed=i*937+j*103+di*27+dj;
     g.save();g.translate(x,y);g.rotate((di?.464:-.464));g.scale(.91+hash(seed,311)*.27,.73+hash(815,seed)*.4);
     g.drawImage(crag(p,seed,hash),-38,-22,76,44);g.restore()
   }
 }
};

function buildEdges(g,E){
 const {D,GS,HW,HH,OX,BLD,DVB,place,hash}=E;
 const at=(u,v)=>[(u-v)*HW+OX,(u+v)*HH],br=D.bx+D.c.width/GS,bb=D.by+D.c.height/GS;
 // Match the two front faces of the actual footprint. Keep the middle of each entrance clear.
 const walls=(i,j,w,d)=>{
   const x=(i-j)*HW+OX,y=(i+j)*HH;
   if(x<D.bx-350||x>br+350||y<D.by-280||y>bb+160)return;
   const p=place(i+.5,j+.5);if(!p)return;
   const seed=(i*241+j*103)|0;
   for(let face=0;face<2;face++){
    const a=i+w-.18,b=j+d-.18;
    const n=Math.ceil((face?d:w)*3.4);
    for(let k=0;k<=n;k++){
     const t=(k+.15)/n,S=seed+face*118+k,h=hash(S,757),f=hash(191,S);
     const [u,v]=at(a-(face?0:(w-.39)*t),b-(face?(d-.39)*t:0));
     stain(g,u+1.4,v+.45,15+h*9,6.7,'24,19,14',.18+.13*f);
     if(t>.29&&t<.71||h<.29)continue;
     const op=p.key==='clay'||p.key==='ember'||p.key==='winter';
     stamp(g,op?p.features[0]:h>.69?p.features[0]:'ivy',S,hash,u+f*7-3,v+2+f*5,.45+h*.4,.92);
     if(f>.62)stamp(g,'chips',S,hash,u,v+6,.64,.72)
    }
   }
 };
 for(const b of BLD)if(!b.des)walls(b.i,b.j,b.n||3,b.n||3);
 for(const b of DVB)walls(b.i,b.j,3,3);
 if(window.SOLBIG?.HOUSES)for(const [,a,b]of SOLBIG.HOUSES)walls(E.C+a,E.C+b,3,3);
 if(E.dawn)for(const [,a,b,n]of E.dawn.B)walls(E.dawn.ci+a,E.dawn.cj+b,n,n);
}
// Discontinuous frayed shade along a crown's projected edge. No full-screen fog.
const dapples=[];
function canopy(hash,n){
 if(dapples[n])return dapples[n];
 const c=document.createElement('canvas');c.width=288;c.height=138;const q=c.getContext('2d');q.translate(144,69);
 for(let k=0;k<105;k++){
   const x=(hash(n*103+17,k)-.5)*211,y=(hash(k*5,n+90)-.5)*98,z=hash(k,n+37);
   if(x*x/12500+y*y/2720>1)continue;
   stain(q,x,y,5+24*z,2+12*z,k%7===1?'255,215,119':'6,27,30',k%7===1?.29:.27)
 }
 return dapples[n]=c
}
const WOODLAND=new Set(['thorn','web','moss']);/* left for the third part */
R.detail=function*(g,E){
 if(!GON)return;
 const {D,N,GS,OX,HW,HH,T,O,place,hash,noise,skip,layer}=E;
 const mx=D.bx+D.c.width/GS,my=D.by+D.c.height/GS;
 if(FIFTH&&layer)yield*masonryFloor(g,E);
 yield*colourLand(g,E);
 if(!layer){
   if(FIFTH&&E.TE)for(const gate of [E.TE,E.SE,E.DK]){
     const x=OX+(gate.x-gate.y)*HW,y=(gate.x+gate.y+1)*HH;
     if(x<D.bx-240||x>mx+240||y<D.by-156||y>my+156)continue;
     stain(g,x,y,194,94,gate===E.DK?'31,25,42':'69,52,32',.62);
     const near=(i,j)=>Math.hypot(i-gate.x,j-gate.y);
     yield*masonryFloor(g,{...E,skip:q=>skip(q)||near(q%N,Math.floor(q/N))>4.55});
     for(let a=0;a<29;a++){
       const u=a*2.39996,r=96+68*hash(a,gate.x);
       const dx=r*Math.cos(u)/HW,dy=r*.5*Math.sin(u)/HH;
       const at=Math.floor(gate.y+.5+(dy-dx)*.5)*N+Math.floor(gate.x+.5+(dy+dx)*.5);
       if(skip(at)||skip(at+N)||skip(at-N)||skip(at-1)||skip(at+1))continue;
       stamp(g,a%3?'chips':gate===E.TE?'heath':'ivy',a+gate.y,hash,x+r*Math.cos(u),y+r*.5*Math.sin(u),.6+hash(gate.x,a)*.41,.86)
     }
   }
   buildEdges(g,E);yield 0
 }
 const quality=g.imageSmoothingQuality;g.imageSmoothingQuality='low';
 for(let j=Math.max(1,D.j0-6);j<Math.min(N-1,D.j1+6);j++){
  if(!(j%6))yield 0;
  for(let i=Math.max(1,D.i0-6);i<Math.min(N-1,D.i1+6);i++){
   const X=(i-j)*HW+OX,Y=(i+j+1)*HH;
   if(X<D.bx-166||X>mx+105||Y<D.by-102||Y>my+86)continue;
   const q=j*N+i;if(skip(q))continue;
   const o=O[q],t=T[q],p=place(i+.5,j+.5);if(!p||!WOODS&&WOODLAND.has(p.key))continue;
   const tree=o===1||o===35||o===20||o===23,stone=o===2||o===3||o===36||o===37,prop=stone||tree||o===18||o===19||o===12||o===16||o===17||o===22;
   const wall=layer&&(skip(q+1)||skip(q-1)||skip(q+N)||skip(q-N));
   const seed=i*4049+j*739,m=hash(i*17,j+562),r=hash(j-37,i*51),k=p.key;
   if(TEN)materialVerge(g,E,i,j,X,Y,p,t,tree,stone,o,m,r);
   if(SIXTH&&o)around(g,p,X,Y,o,seed,hash,layer);
   if(FIFTH)site(g,E,i,j,X,Y,seed,p,o,t,tree,stone,wall,m,r);
   if(SEVEN)ecology(g,E,i,j,X,Y,seed,p,o,t,tree,stone,wall,m,r);
   if(EIGHT&&o)footing(g,E,i,j,X,Y,seed,p,o,m,r);
   if(EIGHT&&(o||wall))accents(g,E,i,j,X,Y,seed,p,o,t,tree,stone,wall,m,r);
   if(NINE)undergrowth(g,E,i,j,X,Y,seed,p,o,t,tree,stone,wall,m,r);
   if(layer&&!(D.dk1&&window.DK1?.ready())&&(!FIFTH||!window.DK1?.quarry||!DK1.ready())&&(t===3||t===5))flagstone(g,X,Y,p,hash,seed);
   if(o===4){
     stain(g,X-2,Y,50,24,'244,129,43',.31);stamp(g,'slag',seed,hash,X+3,Y+3,.94,.83);continue
   }
   if(o&&!prop&&o!==13&&o!==5&&o!==6)continue;
   if(WOODS&&tree&&o!==20&&o!==23&&!layer&&t!==9&&t!==11&&t!==12){
     g.drawImage(canopy(hash,seed&7),X-30,Y-19,128+m*53,70);
     if(k==='thorn'||k==='moss'){
       // Broken gold light, concentrated where the canopy opens.
       for(let b=0;b<7;b++){
         const x=X-8-hash(seed,b)*65,y=Y-16+hash(b,seed)*30;
         stain(g,x,y,8+hash(b,seed+8)*14,4+hash(seed,b+30)*6,'238,216,121',.09+.078*m)
       }
     }
   }
   if(layer&&wall)stain(g,X,Y,36,19,'14,17,29',.28);
   if(prop){
     const wide=tree||o===18;
     stain(g,X+3,Y+1,wide?44:26,wide?14:9,'17,17,18',.30);
     if(o===18||o===3||o===19)stamp(g,'chips',seed,hash,X+8,Y+3,.97,.89)
   }
   if(!layer&&(t===3||t===1||t===5)&&!tree&&!stone)continue;
   if(!layer&&(k==='sol'&&Math.hypot(i+.5-E.C,j+.5-E.C)<7.6||k==='port'&&Math.hypot(i+.5-E.HV.x,j+.5-E.HV.y)<4.2))continue;
   const fringe=tree||stone||wall||o===13||prop;
   const density=noise((i+j*.12)/3.75,j/3.48,657);
   const arid=k==='snow'||k==='ice'||k==='cinder'||k==='sand'||!!layer;
   if(m>(fringe?wall?.16:tree?.85:.63:arid?.034+.11*density:.005+.21*Math.max(0,density-.43)))continue;
   let type=p.features[r<.54?0:1];
   if(k==='web')type=prop&&r>.19?'web':'fern';
   if(type==='web'&&!prop)type='chips';
   if(k==='thorn'&&tree)type=m<.47?'briar':'fern';
   if(k==='snow'&&tree)type='snow';if(FIFTH&&type==='snow')continue;
   if(k==='cinder'&&prop)type='slag';
   if(FIFTH&&layer&&!prop&&!wall&&m<.054)continue;
   const x=X+(prop?(r>.5?-1:1)*(7+hash(i,j)*14):(r-.5)*33),y=Y+(prop?3:0)+(hash(j,i)-.5)*13;
   const size=(prop?.76:.46)+hash(i+84,j)*.28;
   const soft=type==='fern'||type==='ivy'||type==='heath'||type==='herb';
   stamp(g,type,seed,hash,x,y,type==='web'?size*1.15:size,soft?(fringe?.72:.55):fringe?.9:.67);
   if(tree&&k==='thorn'&&r>.42)stamp(g,'fern',seed+1,hash,X+14,Y+5,.62,.67)
  }
 }
 if(!layer)altar(g,E);
 g.imageSmoothingQuality=quality
};

// Three versions of the same compass inlay, mortised into the plaza stones.
function inlay(g,x,y,r,p){
 if(!p)return;
 const sea=p.key==='port',red=p.key==='clay',metal=sea?'#78b2a7':red?'#f1bb7b':'#d6b06c',ink=red?'#73371e':'#3f3429',n=red?6:sea?8:12;
 if(FIFTH)crest(g,x,y,r,n,red,sea);g.save();g.translate(x,y);g.scale(1,.5);g.globalAlpha*=.79;
 for(const [u,w,c]of [[.806,2.5,ink],[.802,1,metal],[.864,2,ink],[.869,.96,metal]]){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,r*u,0,6.284);g.stroke()
 }
 for(let k=0;k<2*n;k++){
  g.rotate(Math.PI/n);const a=k%2?.789:.74,b=k%2?.87:.911;
  g.beginPath();g.moveTo(0,r*a);g.lineTo(4,r*.832);g.lineTo(0,r*b);g.lineTo(-4,r*.832);g.closePath();
  g.fillStyle=ink;g.fill();g.beginPath();g.moveTo(-2.7,r*.832);g.lineTo(0,r*a+1.4);g.lineTo(1.3,r*.832);g.lineTo(0,r*b-2);g.fillStyle=metal;g.fill();
 }
 g.restore()
}
const shafts=new Map();
R.pillar=(g,X,Y,h,p,hash)=>{
 const index=Math.floor(h*5),key=p.id*8+index;
 let c=shafts.get(key);
 if(!c){
   c=document.createElement('canvas');c.width=132;c.height=228;
   const q=c.getContext('2d');q.setTransform(2,0,0,2,66,193);
   const H=48+index*5,moon=p.key==='moon',cool=moon||p.key==='crypt'||p.key==='depth';
   const ring=(y,w,b,a)=>{q.beginPath();q.ellipse(0,y,w,w*.43,0,0,Math.PI*2);q.fillStyle=b;q.fill();q.strokeStyle=a;q.lineWidth=.7;q.stroke()};
   const slab=(w,y,d)=>{
    for(const [a,b,c] of [[0,d,'#403934'],[0,0,cool?'#797a80':'#96836b']]){
     q.beginPath();q.moveTo(-w,y+b);q.lineTo(0,y+w*.46+b);q.lineTo(w,y+b);q.lineTo(0,y-w*.46+b);q.closePath();q.fillStyle=c;q.fill();
     q.lineWidth=.9;q.strokeStyle=b?'#2e2523':'#c8b998';q.stroke()
    }
    q.fillStyle='#554c41';q.beginPath();q.moveTo(0,y+w*.46);q.lineTo(-w,y);q.lineTo(-w,y+d);q.lineTo(0,y+w*.46+d);q.fill()
   };
   stain(q,3,1,21,9,'19,19,21',.76);slab(16,-4,4);slab(13,-7,3);
   const grad=q.createLinearGradient(-9,0,9,0);
   for(const [a,c]of [[0,'#635946'],[.14,cool?'#b6b4a5':'#ccb787'],[.34,cool?'#a1a097':'#ad9572'],[.7,cool?'#646570':'#77644c'],[.98,'#373238']])grad.addColorStop(a,c);
   q.fillStyle=grad;q.fillRect(-8.6,-H,17.2,H-8);ring(-8,9.8,grad,'#3e342b');
   for(let j=-7;j<9;j+=3){
     q.fillStyle='#160e0f48';q.fillRect(j,-H+4,.71,H-16);
     q.fillStyle='#f7e7c040';q.fillRect(j+.79,-H+4,.65,H-16)
   }
   for(let i=0;i<470;i++){
     const x=(hash(i,index+1)-.5)*16,y=-11-hash(index,i)* (H-14);
     q.fillStyle=i%2?'#140e122d':'#f9e3c338';q.fillRect(x,y,hash(i,index+6)*1.4,.65)
   }
   for(const y of [-12,-H*.52,-H+5]){
     q.beginPath();q.ellipse(0,y,8.8,3.4,0,0,Math.PI);q.strokeStyle='#2c2121';q.lineWidth=1.3;q.stroke();
     q.beginPath();q.ellipse(0,y+.83,8.8,3.4,0,0,Math.PI);q.strokeStyle=moon?'#b6cbc4':'#b19964';q.lineWidth=.63;q.stroke()
   }
   ring(-H,9.3,cool?'#aaa8a1':'#baa079','#41382f');
   if(index%2===0)slab(13,-H-3,3);
   q.lineWidth=.69;q.strokeStyle='#201a16ce';q.beginPath();q.moveTo(2,-H+1);q.lineTo(-3,-H+8);q.lineTo(0,-H+10);q.lineTo(-1,-H+14);q.stroke();
   if(moon){
     q.fillStyle='#cfdfd6';q.beginPath();q.arc(-2,-H*.71,3.5,0,6.283);q.arc(-.45,-H*.71-1,3,0,6.283,true);q.fill('evenodd')
   }
   q.drawImage(mark(cool?'ivy':'chips',index,hash),-23,-21,46,30);shafts.set(key,c)
 }
 g.drawImage(c,X-33,Y-96.5,66,114)
};

// Worn slate courses. Follow the isometric projection without changing the tile grid.
function flagstone(g,X,Y,p,hash,seed){
 const shade=palette(p.shade,.37),edge=palette(p.lit,.34);
 const a=hash(seed,813),b=hash(900,seed);
 g.beginPath();g.moveTo(X-32,Y);g.lineTo(X,Y-16);g.lineTo(X+32,Y);g.lineTo(X,Y+16);g.closePath();
 g.fillStyle=shade;g.fill();
 const chip=a<.43?3.3:1;
 g.beginPath();g.moveTo(X-31,Y+.2);g.lineTo(X-31+chip,Y-chip*.47);g.lineTo(X-.2,Y-15.4);g.lineTo(X+29,Y-1.3);
 g.lineWidth=1.55;g.strokeStyle='#1216207a';g.stroke();
 g.beginPath();g.moveTo(X-29,Y+.24);g.lineTo(X,Y-14.3);g.lineTo(X+12,Y-8.3);g.strokeStyle=edge;g.lineWidth=.68;g.stroke();
 if(b<.22){
  g.beginPath();g.moveTo(X-19,Y-9);g.lineTo(X-8,Y-7+b*18);g.lineTo(X-9,Y-3+b*20);g.lineTo(X+4,Y+4);
  g.lineWidth=.74;g.strokeStyle='#170e1299';g.stroke()
 }
}
// A ring of weathered stones and a silver crescent on the actual altar footprint.
let altarTile=null;
function altar(target,E){
 const {D,GS,WWD,HW,HH,OX,hash}=E,X=OX+(WWD.x-WWD.y)*HW,Y=(WWD.x+WWD.y)*HH;
 if(X+213<D.bx||X-213>D.bx+D.c.width/GS||Y+128<D.by||Y-128>D.by+D.c.height/GS)return;
 if(altarTile){target.drawImage(altarTile,X-214,Y-120,428,240);return}
 const slab=document.createElement('canvas');slab.width=856;slab.height=480;
 const g=slab.getContext('2d');g.setTransform(2,0,0,1,428,240);g.save();
 const tau=Math.PI*2;
 stain(g,0,0,211,211,'28,35,53',.64);
 stain(g,5,9,170,166,'7,13,23',.78);if(FIFTH)outerWalk(g,hash);
 g.beginPath();g.arc(0,5,144,0,tau);g.fillStyle='#272528';g.fill();
 for(const [r,n]of [[144,36],[127,31],[99,23],[72,17],[48,1]]){
   const step=tau/n,a0=r*.29,ri=r===144?127:r===127?99:r===99?72:r===72?48:0;
   for(let k=0;k<n;k++){
     const a=a0+step*k,b=a+step-.008,c=hash(r,k);
     g.beginPath();g.arc(0,0,r,a,b);if(ri)g.arc(0,0,ri+.45,b,a,true);else g.lineTo(0,0);g.closePath();
     g.fillStyle=palette([63+c*36|0,75+c*33|0,91+c*29|0],r===144?.94:.78);g.fill();
     g.strokeStyle='#24212cce';g.lineWidth=1.6;g.stroke();
     g.beginPath();g.arc(0,0,r-1.8,a,b-.012);g.strokeStyle='#e6e2d174';g.lineWidth=.84;g.stroke()
   }
 }
 for(let i=0;i<1450;i++){
   const a=hash(404,i)*tau,r=144*Math.sqrt(hash(i,201));
   g.fillStyle=i%3?'#17172536':'#dfe4df55';g.fillRect(r*Math.cos(a),r*Math.sin(a),hash(471,i)*2.7,1.1)
 }
 for(let i=0;i<12;i++){
   g.rotate(tau/12);
   g.beginPath();g.moveTo(0,i%3?101:83);g.lineTo(-5,113);g.lineTo(0,125);g.lineTo(5,113);g.closePath();g.fillStyle='#949a94';g.fill();g.strokeStyle='#303245';g.lineWidth=1.6;g.stroke()
 }
 for(const r of [50,68,97,128]){g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=1.41;g.strokeStyle=r===68?'#d0b88b':'#b4c9d3';g.stroke()}
 g.beginPath();g.moveTo(14,-36);g.bezierCurveTo(-42,-48,-50,32,-4,37);g.bezierCurveTo(15,41,32,30,35,14);
 g.bezierCurveTo(-5,39,-34,-11,14,-36);g.fillStyle='#c1c9c1';g.fill();g.strokeStyle='#45485a';g.lineWidth=2;g.stroke();
 g.beginPath();g.moveTo(14,-24);g.lineTo(17,-9);g.lineTo(28,-5);g.lineTo(17,-2);g.lineTo(14,10);g.lineTo(11,-2);g.lineTo(0,-5);g.lineTo(11,-9);g.closePath();g.fillStyle='#e7cd98';g.fill();
 g.save();g.beginPath();g.arc(0,0,144,0,tau);g.clip();
 for(let t=0;t<48;t++){
   const a=hash(t,93)*tau,r=Math.sqrt(hash(t,121))*148;
   stain(g,r*Math.cos(a),r*Math.sin(a),12+hash(t,61)*40,13+hash(t,81)*32,t%3===1?'111,92,69':'32,33,34',.28)
 }
 for(let t=0;t<1300;t++){
   const a=hash(t,242)*tau,r=Math.sqrt(hash(18,t))*144;
   g.fillStyle=t%2?'#130f1754':'#f6ddbd44';
   g.fillRect(Math.cos(a)*r,Math.sin(a)*r,.51+hash(76,t)*1.56,1.04+hash(t,70)*1.54)
 }
 g.restore();
 for(let v=0;v<18;v++){
   const a=hash(87,v)*tau,u=Math.cos(a)*146,w=Math.sin(a)*146;
   g.save();g.translate(u,w);g.scale(1,2);stamp(g,v%3?'chips':'ivy',v,hash,0,0,.46+hash(v,97)*.38,.79);g.restore()
 }
 if(NINE)silverwork(g,hash);
 g.restore();altarTile=slab;target.drawImage(slab,X-214,Y-120,428,240)
}
// Give each hide tent leather panels, tiny stitch holes and an ochre band before the entrance is drawn.
R.hide=(g,seed)=>{
 const r=k=>{const n=Math.sin(seed*123.34+k*21.64)*73243.7;return n-Math.floor(n)};
 g.save();g.clip();
 for(let j=0;j<10;j++){
   const x=-43+j*9;
   g.beginPath();g.moveTo(0,-64);g.lineTo(x,7);g.lineTo(x+8,9);g.fillStyle=j%2?'#35160653':'#edbf8133';g.fill();
   for(let y=0;y<15;y++){g.fillStyle='#f8ce9154';g.fillRect(x*y/14,-60+y*4.44,.67,1.8)}
 }
 for(let i=0;i<1250;i++){
  g.fillStyle=i%2?'#fae1a831':'#25191044';g.fillRect(r(2*i)*78-39,r(2*i+1)*70-62,.5+r(i)*1.43,.53+r(i+1)*1.08)
 }
 for(let k=-4;k<5;k++){
   g.beginPath();g.moveTo(k*8-4,-25);g.lineTo(k*8,-18);g.lineTo(k*8+4,-25);g.strokeStyle='#903921';g.lineWidth=2;g.stroke()
 }
 g.restore()
};

function* habitat(g,E,px,Z,nr){
 const {hash,noise,T,N,O,GR,DIRT,SAND,DRY,DARK,SNOW,FROST,ASH,D,GS,HW,HH,OX}=E;
 const r=D.c.width/GS,bt=D.by+r,rt=D.bx+r;
 const inv=(x,y)=>[(y/HH+(x-OX)/HW)*.5,(y/HH-(x-OX)/HW)*.5];
 const [i0]=inv(D.bx,D.by),[i1]=inv(rt,bt),[,j0]=inv(rt,D.by),[,j1]=inv(D.bx,bt);
 for(let j=Math.max(1,Math.floor(j0)-4);j<=Math.min(N-2,j1+4);j++){
  if(!(j%8))yield 1;
  for(let i=Math.max(1,Math.floor(i0)-4);i<=Math.min(N-2,i1+4);i++){
    const X=(i-j)*HW+OX,Y=(i+j+1)*HH;
    if(X<D.bx-90||X>rt+90||Y<D.by-70||Y>bt+70)continue;
    const q=j*N+i,t=T[q],o=O[q],s=i*701+j*23,z=hash(i+731,j+83),v=hash(j*5+11,i*7);
    if(E.water(q)||E.keep(i,j))continue;
    const x=X+(hash(q,234)-.5)*47,y=Y+(v-.5)*22,tree=o===1||o===35,rock=o===2||o===37;
    if(t===SNOW||t===FROST){
      if(tree||rock||z<.089)patchMark(g,6,s,tree?X:x,tree?Y+2:y,.88+v*.69,.87);
      if(!o&&z>.983)patchMark(g,3,s,x,y,.58,.43);
      continue
    }
    if(t===ASH){
      if(z<.13||rock)patchMark(g,7,s,x,y,.7+v*.64,.73);
      if(z>.91)stain(g,x,y,48,21,'155,73,28',.16);
      continue
    }
    if(t===SAND||t===DRY){
      if(rock||o===3||o===23||(!o&&z<.075)){
        patchMark(g,5,s,x,y+2,1.28,.58);
        patchMark(g,3,s+4,x+v*17-8,y+1,.6+z,.78);
        if(v<.45)patchMark(g,2,s,x+15,y+1,.62+v,.73)
      }
      continue
    }
    if(t!==GR&&t!==DIRT&&t!==DARK)continue;
    if(WOODS&&E.thornWeight(i+.5,j+.5)>.5&&t!==DIRT){
      thornBed(g,E,i,j,X,Y,x,y,s,z,v,tree,rock,o);
      if(tree||rock||o===13||!o)continue
    }
    if(tree||rock){
      patchMark(g,5,s,X-1,Y+1,1+z*.45,.6);
      patchMark(g,3,s,X+8,Y+5,.72,.66);
      for(let m=0;m<(tree?Math.floor(v*3.6):1);m++){
       const d=(m%2?1:-1)*(z<.5?1:-1)*(9+hash(s,m)*20);
       patchMark(g,hash(s,m+91)<.46?1:0,s+m,X+d,Y+hash(m,s)*14-5,.48+.5*hash(m+3,s),.8)
      }
      continue
    }
    if(o===7||o===12||o===16||o===17||o===11||o===20){
      patchMark(g,5,s,X,Y,.82,.88);patchMark(g,3,s,X,Y+2,.7,.85);
      if(t===GR)patchMark(g,1,s,X-9,Y+3,.69,.8)
    }
    if(o===13)patchMark(g,t===DIRT?5:1,s,X,Y+2,.84,.71);
    if(o)continue;
    if(t===DIRT){
      const border=T[q-1]===GR||T[q+1]===GR||T[q+N]===GR||T[q-N]===GR;
      if(z<(border?.19:.042))patchMark(g,3,s,x,y,.58+v*.43,.73);
      if(border&&z>.78)patchMark(g,5,s,x,y,1.3,.63);
      continue
    }
    const wet=noise(i/4.9,j/4.9,361);
    if(z<.31&&wet<.45)patchMark(g,5,s,x,y,.94+v*.92,.32+(.45-wet)*.98);
    if(wet>.52&&z<.036+(wet-.52)*.38){
      patchMark(g,v<.6?1:0,s,x,y,.6+v*.34,.84);
      if(wet>.7)patchMark(g,1,s+3,x+20,y-4,.68,.72)
    }
  }
 }
 for(const [a,b,c,d] of Z.W.filter(nr)){
   let k=0;
   for(const [u,v] of [[a,d],[c,d],[c,b]]){
     const [x,y]=px(u,v),s=(u*679+v*137)|0;
     if(T[Math.floor(v)*N+Math.floor(u)]!==GR)continue;
     const side=k++===0?-1:1;
     patchMark(g,5,s,x,y,1.32,.83);
     patchMark(g,0,s,x+side*8,y+3,.95,.89);
     patchMark(g,1,s+2,x+side*19,y+5,.88,.96)
   }
 }
 yield 1
}

/* what stands on each 3x3 block, for its shadow: [x0,y0,x1,y1,height] in tiles and world px, straight from the pictures */
const BOX={dbld1:[[[0,0,2.7,.35,95],[0,0,.4,2.6,80],[.3,.2,2.8,2.6,105],[.8,.7,1.4,1.3,190]],[[.1,.1,2.9,2.8,112],[.5,.3,1.7,1.4,150]],[[.1,.1,2.9,2.9,160],[.3,.3,1.3,1.3,205]],[[.1,.1,2.2,2.8,100],[1.9,.4,2.9,2.7,58]],[[.15,2.05,.75,2.65,150],[2.05,.15,2.65,.75,150]]],
  dbld2:[[[.1,.3,2,2.8,125],[1.8,.4,2.9,2.4,85],[.5,.7,1.6,1.8,160]],[[.4,.4,2.3,2.8,215],[1.9,.3,2.9,2.4,80]],[[.1,.1,2.9,2.9,62],[.1,.3,1.2,2.3,105],[1.7,.1,2.9,1.4,120]],[[.1,.3,2.3,2.8,125],[1.5,.2,2.9,1.9,160],[1.6,.4,2.5,1.3,228]],[[.1,.1,2.9,2.8,80],[.4,.3,1.4,1.4,112]]]};
const SX=.46,SY=.11;/* px of shadow to the right and down for each px of height: the sun stands in the upper left, as in world/clarity.js */
const hull=P=>{P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=[],c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);for(const pass of[P,P.slice().reverse()]){const s=h.length;for(const p of pass){while(h.length>=s+2&&c(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop()}return h};

/* the outline of a set of tiles: a smooth field with a little unevenness, followed at one level (marching squares), in tiles. Q points to a tile, W x H
   tiles from x0,y0. The town's road is made once; elsewhere it is made for each chunk, with tiles to spare round it, so chunks meet */
function*outline(E,x0,y0,W,H,on){const{noise}=E,Q=4,n=W*Q,m=H*Q,w=n+1,LV=.46;
  let F=new Float32Array(w*(m+1));for(let b=0;b<=m;b++)for(let a=0;a<=n;a++)F[b*w+a]=on(x0+Math.floor((a+.5)/Q),y0+Math.floor((b+.5)/Q));
  for(let p=0;p<4;p++)for(const st of[1,w]){const G=new Float32Array(F.length);for(let b=0;b<=m;b++)for(let a=0;a<=n;a++){const k=b*w+a,t=st==1?a:b,l=Math.max(-t,-2),r=Math.min((st==1?n:m)-t,2);let s=0;for(let q=l;q<=r;q++)s+=F[k+q*st];G[k]=s/(r-l+1)}F=G;yield 0}
  for(let b=0;b<=m;b++)for(let a=0;a<=n;a++){const v=F[b*w+a];if(v>.02&&v<.98)F[b*w+a]+=(noise((x0+a/Q)/.9,(y0+b/Q)/.9,771)-.5)*(SEVEN?.52:.34)*(1-Math.abs(v*2-1)*.6)}yield 0;
  const seg=new Map(),key=p=>Math.round(p[0]*1e3)+','+Math.round(p[1]*1e3),at=(a,b)=>F[b*w+a]-LV;
  for(let b=0;b<m;b++)for(let a=0;a<n;a++){const c=[at(a,b),at(a+1,b),at(a+1,b+1),at(a,b+1)],k=(c[0]>0)|(c[1]>0)<<1|(c[2]>0)<<2|(c[3]>0)<<3;if(!k||k==15)continue;
    const V=[[a,b],[a+1,b],[a+1,b+1],[a,b+1]],e=q=>{const p=V[q],r=V[(q+1)%4],t=c[q]/(c[q]-c[(q+1)%4]);return[x0+(p[0]+(r[0]-p[0])*t)/Q,y0+(p[1]+(r[1]-p[1])*t)/Q]};
    /* from the edge where the road is left to the one where it is entered: the road stays on one side all along */
    const O=[],I=[];for(let q=0;q<4;q++){const f=c[q]>0,g=c[(q+1)%4]>0;if(f&&!g)O.push(q);else if(!f&&g)I.push(q)}O.forEach((q,z)=>{const s=e(q),t=e(I[O.length>1?(I.indexOf((q+3)%4)<0?z:I.indexOf((q+3)%4)):0]);seg.set(key(s),[s,t])})}
  yield 0;const L=[],ends=new Set();for(const[,t]of seg.values())ends.add(key(t));const open=[...seg.keys()].filter(k=>!ends.has(k));/* open ends first */
  while(seg.size){let k=open.pop();if(k===undefined)k=seg.keys().next().value;let s=seg.get(k);if(!s)continue;const p=[s[0]];while(s){seg.delete(k);p.push(s[1]);k=key(s[1]);s=seg.get(k)}if(p.length>12)L.push(p)}
  return{L,F,n,m,x0,y0,Q,LV}}
/* the same area as one path to fill, cell by cell */
function*area(R,px){const{F,n,m,LV,Q,x0,y0}=R,W=n+1,cl=new Path2D();
  for(let b=0;b<m;b++){if(b%48==47)yield 0;for(let a=0;a<n;a++){const k=b*W+a,c4=[F[k]-LV,F[k+1]-LV,F[k+W+1]-LV,F[k+W]-LV];if(c4[0]<=0&&c4[1]<=0&&c4[2]<=0&&c4[3]<=0)continue;let e=a;
    /* a run of full cells as one long cell */if(c4[0]>0&&c4[1]>0&&c4[2]>0&&c4[3]>0){while(e+1<n&&F[b*W+e+2]>LV&&F[(b+1)*W+e+2]>LV)e++}
    const V=[[a,b],[e+1,b],[e+1,b+1],[a,b+1]],P=[];if(e>a||c4.every(x=>x>0))P.push(...V);
    else for(let z=0;z<4;z++){const p=V[z],r=V[(z+1)%4],f=c4[z],h=c4[(z+1)%4];if(f>0)P.push(p);if(f>0!=h>0){const t=f/(f-h);P.push([p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t])}}
    P.forEach((p,z)=>{const[x,y]=px(x0+p[0]/Q,y0+p[1]/Q);z?cl.lineTo(x,y):cl.moveTo(x,y)});cl.closePath();a=e}}
  return cl}
let ROAD=null;function*road(E){return ROAD||(ROAD=yield*outline(E,Math.floor(E.DV.x)-22,Math.floor(E.DV.y)-22,44,44,(i,j)=>i>=0&&j>=0&&i<E.N&&j<E.N&&E.T[j*E.N+i]==E.DIRT?1:0))}
/* a road lies lower than the ground beside it: the bank on the sunny side throws a shadow on it, the far bank catches the light */
function*sunk(q,E,RD,px,fill,sh,lip){const cl=yield*area(RD,px),A=new Path2D();for(const p of RD.L)p.forEach(([u,w],k)=>{const[x,y]=px(u,w);k?A.lineTo(x,y):A.moveTo(x,y)});
  q.save();if(window.HRM){q.strokeStyle=fill;q.lineJoin='round';for(const[w,a]of(SEVEN?[[38,.085],[25,.18],[16,.26],[9,.35],[4,.48]]:[[26,.10],[19,.14],[12,.22],[6,.4]])){q.globalAlpha=a;q.lineWidth=w;q.stroke(A)}q.globalAlpha=1}q.fillStyle=fill;q.fill(cl);yield q.canvas;/* closes the hairlines between cells */q.strokeStyle=fill;q.lineWidth=.9;q.stroke(cl);yield q.canvas;
  q.lineJoin='round';q.lineCap='round';q.clip(cl);q.translate(3,2.6);for(const[w,a]of window.HRM?[[20,.05],[12,.06],[6,.07]]:[[13,.13],[8,.17],[4,.24]]){q.strokeStyle='rgba('+sh+','+a+')';q.lineWidth=w;q.stroke(A);yield q.canvas}q.restore();
  if(NATURAL){verge(q,E,RD,px);yield q.canvas}
  /* the lip */q.save();if(window.HRM)q.globalAlpha=NATURAL?.11:.25;q.lineJoin='round';q.translate(-.7,-.7);q.strokeStyle=lip;q.lineWidth=1.4;q.stroke(A);q.restore();yield q.canvas}
/* a round square one step above the ground, with a kerb. X0,Y0 its middle on the ground; RP radius, tiles; KH height, px; J kerb stones */
function*plaza(q,E,{X0,Y0,RP,KH,J,pave,tint,sh,side,joint,stone,hi,lo,kw}){const{HW,HH}=E,K=Math.SQRT2,el=(r,dy=0)=>{q.beginPath();q.ellipse(X0,Y0+dy,r*HW*K,r*HH*K,0,0,6.2832)};
  q.save();q.translate(9,4);for(const[r,a]of[[.10,.10],[.05,.13],[0,.17]]){q.fillStyle='rgba('+sh+','+a+')';el(RP+r,KH*.4);q.fill()}q.restore();
  const sd=q.createLinearGradient(X0-RP*HW*K,0,X0+RP*HW*K,0);side.forEach((c,k)=>sd.addColorStop([0,.45,1][k],c));
  q.fillStyle=sd;q.beginPath();q.ellipse(X0,Y0,RP*HW*K,RP*HH*K,0,0,Math.PI);q.ellipse(X0,Y0-KH,RP*HW*K,RP*HH*K,0,Math.PI,0,true);q.closePath();q.fill();
  /* joints on the riser */q.strokeStyle=joint;q.lineWidth=1;q.beginPath();for(let k=1;k<J/2;k++){const a=k/J*6.2832,x=X0+Math.cos(a)*RP*HW*K,y=Y0+Math.sin(a)*RP*HH*K;q.moveTo(x,y);q.lineTo(x,y-KH)}q.stroke();
  el(RP,-KH);q.fillStyle=pave;q.fill();if(tint){q.fillStyle=tint;q.fill()}
  if(SECOND){wornPlaza(q,E,X0,Y0-KH,(RP-kw)*HW*K);if(FOURTH)inlay(q,X0,Y0-KH,(RP-kw)*HW*K,E.place(((X0-E.OX)/HW+Y0/HH)*.5,(Y0/HH-(X0-E.OX)/HW)*.5));yield q.canvas}
  /* kerb stones: one by one, each with its own light */const ro=RP,ri=RP-kw;
  for(let k=0;k<J;k++){const a0=(k+.05)/J*6.2832,a1=(k+.95)/J*6.2832,t=E.hash(k*7+3,k*3+1),P=(a,r)=>[X0+Math.cos(a)*r*HW*K,Y0-KH+Math.sin(a)*r*HH*K];q.beginPath();for(let z=0;z<=3;z++)q.lineTo(...P(a0+(a1-a0)*z/3,ro));for(let z=3;z>=0;z--)q.lineTo(...P(a0+(a1-a0)*z/3,ri));q.closePath();
    q.fillStyle=stone(t);q.fill();q.strokeStyle=joint;q.lineWidth=1.1;q.stroke();
    /* light on the edge that faces the sun, shade on the other */const am=(a0+a1)/2,f=-Math.cos(am)*.8-Math.sin(am)*.6;for(const[r,s]of[[ro-.035,f],[ri+.035,-f]]){q.strokeStyle=s>0?'rgba('+hi+','+.6*s+')':'rgba('+lo+','+-.42*s+')';q.lineWidth=1.3;q.beginPath();q.moveTo(...P(a0+.012,r));q.lineTo(...P(a1-.012,r));q.stroke()}}
  q.strokeStyle='rgba('+lo+',.30)';q.lineWidth=2.4;el(ri-.02,-KH);q.stroke();yield q.canvas}
/* a side canvas over the chunk, and its way onto the chunk in three pieces */
/* a sheet is as large as a chunk (24 MB on a phone), and a field asks for two or three of them: the last two are kept for the next chunk, and let go when no chunk
   has asked for thirty seconds (b759: it was ten, and a walk asks every 5 to 15) */
const POOL=[];let PT=0;const back=c=>{if(POOL.length<2){POOL.push(c);clearTimeout(PT);PT=setTimeout(()=>{for(const p of POOL.splice(0))p.width=p.height=0},30000)}else c.width=c.height=0};
const sheet=(D,GS,mask=false)=>{const w=D.c.width,h=D.c.height;let c=null;for(let k=POOL.length;k--;)if(!!POOL[k].maskSurface===mask&&POOL[k].width==w&&POOL[k].height==h){c=POOL.splice(k,1)[0];break}if(!c){c=document.createElement('canvas');c.width=w;c.height=h;c.maskSurface=mask;sheet.fresh=1}const q=c.getContext('2d',mask?{willReadFrequently:true}:undefined);q.reset?q.reset():c.width=w;q.scale(GS,GS);q.translate(-D.bx,-D.by);return q};
function*lay(g,c){for(let k=0;k<3;k++){const h=c.height,a=Math.round(h*k/3),z=Math.round(h*(k+1)/3);g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,a,c.width,z-a,0,a,c.width,z-a);g.restore();yield 1}back(c)}
const strips=function*(q,D,GS){const c=q.canvas,h=c.height,bw=c.width/GS;/* b759: a phone took 80 to 100 ms for the first strip (its memory is set up then), so that comes by itself */if(sheet.fresh){sheet.fresh=0;q.clearRect(D.bx,D.by,1,1);yield c}for(let k=0;k<6;k++){const a=Math.round(h*k/6),z=Math.round(h*(k+1)/6);q.fillRect(D.bx,D.by+a/GS,bw,(z-a)/GS);yield c}};/* on whole pixels, so strips meet without a line */
const isoPat=(q,E,k)=>{const{im,tl,custom}=TEX[k],s=(tl||(custom?im.width*.49:384))/im.width,p=q.createPattern(im,'repeat');if(!tl){/* plants stand upright on the screen: 384 world px to a picture */p.setTransform(new DOMMatrix([s,0,0,s,0,0]));return p}p.setTransform(new DOMMatrix([E.HW*s,E.HH*s,-E.HW*s,E.HH*s,E.OX,0]));return p};
/* Natural 01. All marks are made in world coordinates while the static ground is baked.
   Reuse one small mineral texture on snow, dunes, paving and basalt. */
function mineral(q,E,amount){
 if(!TEX.grain)return;
 q.save();q.globalCompositeOperation='overlay';q.globalAlpha=amount;
 q.fillStyle=isoPat(q,E,'grain');
 q.fillRect(E.D.bx,E.D.by,E.D.c.width/E.GS,E.D.c.height/E.GS);
 q.restore()
}
// Loose leaf litter and pebbles, concentrated at the verge rather than across the walking line.
function litter(q,E,X,Y,seed,dry,scale=1){
 const h=n=>E.hash(seed+n*317,seed*7+n*29);
 q.save();q.translate(X,Y);q.scale(scale,scale);
 const count=3+Math.floor(h(1)*9);
 for(let k=0;k<count;k++){
  const n=10*k+7,x=(h(n)-.5)*32,y=(h(n+1)-.5)*15,w=.55+h(n+2)**2*2.4,a=h(n+3)*2-1;
  q.fillStyle='rgba(26,19,10,.39)';q.beginPath();q.ellipse(x+.7,y+.9,w*1.3,w*.54,a*.5,0,6.284);q.fill();
  q.fillStyle=(dry?['#a58a65','#77664f','#c3aa83']:['#828744','#646433','#a49051','#5d622d'])[Math.floor(h(n+4)*(dry?3:4))];
  q.beginPath();q.ellipse(x,y,w,w*.46,a*.5,0,6.284);q.fill();
  q.fillStyle='rgba(255,234,168,.46)';q.fillRect(x-w*.6,y-.45,w*.86,.56)
 }
 q.restore()
}
function verge(q,E,RD,px){
 const {D,GS,hash,noise}=E,bw=D.c.width/GS,bh=D.c.height/GS;
 const dust=new Path2D(),spots=new Path2D();
 for(const L of RD.L)for(const [u,v] of L){
  const [X,Y]=px(u,v);
  if(X<D.bx-32||X>D.bx+bw+32||Y<D.by-25||Y>D.by+bh+25)continue;
  const i=Math.round(u*93),j=Math.round(v*93),rich=noise(u*1.14,v*1.14,571);
  if(SEVEN&&E.DV&&Math.hypot(u-E.DV.x,v-E.DV.y)<20)driftEdge(q,E,i,j,X,Y,rich);
  if(hash(i,j)<.14*rich)litter(q,E,X,Y,i*719+j,true,.83);
  for(let a=0;a<4;a++){
   const x=X+(hash(i+a*5,j)-.5)*25,y=Y+(hash(i,j+a*13)-.5)*14;
   const r=1+hash(i*a+3,j+8)*4*rich,p=a<3?dust:spots;
   p.moveTo(x+r,y);p.ellipse(x,y,r,r*.48,0,0,6.284)
  }
 }
 q.fillStyle='rgba(54,37,16,.18)';q.fill(dust);
 q.fillStyle='rgba(212,184,136,.18)';q.fill(spots)
}
/* boxes swept along the light, as one path */
const swept=(px,boxes,k,out)=>{const p=new Path2D();for(const[x0,y0,x1,y1,h]of boxes){const P=[],L=h*k;for(const[u,w]of[[x0-out,y0-out],[x1+out,y0-out],[x1+out,y1+out],[x0-out,y1+out]]){const[x,y]=px(u,w);P.push([x,y],[x+L*SX,y+L*SY])}hull(P).forEach(([x,y],z)=>z?p.lineTo(x,y):p.moveTo(x,y));p.closePath()}return p};
const SOFT=SECOND?[[1.06,.076,.095],[1,.024,.155],[.93,-.019,.193]]:[[1.02,.03,.15],[.98,.01,.17],[.94,-.01,.19]],WALL=[[15,.10],[9,.15],[4,.24]];
function walls(g,L,rgb){g.lineJoin='round';g.lineCap='round';for(const[w,a]of WALL){g.strokeStyle='rgba('+rgb+','+a+')';g.lineWidth=w;g.beginPath();for(const P of L)P.forEach((p,k)=>k?g.lineTo(...p):g.moveTo(...p));g.stroke()}}

/* 붉은모래 마을: painted on a side canvas the size of the chunk, faded out at the edge of town, then laid on the chunk. A generator: it stops between
   layers when the chunk is painted ahead */
const R1=14.2,R2=18.4;/* where the floor starts to fade and ends, tiles */
function*desert(g,E){const{D,GS,HW,HH,OX,DV,DVB,i0,i1,j0,j1,N}=E;if(DV.x+R2+6<i0||DV.x-R2-6>i1||DV.y+R2+6<j0||DV.y-R2-6>j1)return;
  const X0=(DV.x-DV.y)*HW+OX,Y0=(DV.x+DV.y)*HH,px=(u,w)=>[(u-w)*HW+OX,(u+w)*HH],K=Math.SQRT2;
  if(GON){const q=sheet(D,GS),c=q.canvas,bw=c.width/GS,bh=c.height/GS;
    /* sand. A little of the old ground's broad light and shade shows through */
    q.globalAlpha=.86;q.fillStyle=isoPat(q,E,'sand');yield*strips(q,D,GS);q.globalAlpha=1;
    yield*sunk(q,E,yield*road(E),px,isoPat(q,E,'road'),'52,28,12','rgba(255,226,166,.30)');
    yield*plaza(q,E,{X0,Y0,RP:3.45,KH:7,J:44,kw:.42,pave:isoPat(q,E,'pave'),tint:'rgba(255,226,170,.10)',sh:'58,32,14',side:['#a27a4a','#7a5730','#4c341d'],joint:'rgba(60,35,16,.6)',stone:t=>'hsl('+(31+t*4)+','+(42+t*6)+'%,'+(59+t*8)+'%)',hi:'255,240,205',lo:'70,40,18'});
    if(NATURAL){mineral(q,E,.47);yield c}
    /* fade out at the edge of town, on an ellipse */
    q.globalCompositeOperation='destination-in';q.save();q.translate(X0,Y0);q.scale(1,.5);const f=q.createRadialGradient(0,0,R1*HW*K,0,0,R2*HW*K);f.addColorStop(0,'#000');f.addColorStop(.5,'rgba(0,0,0,.55)');f.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=f;q.fillRect(D.bx-X0-2,(D.by-Y0)*2-4,bw+4,bh*2+8);q.restore();yield c;
    yield*lay(g,c)}
  if(!SON)return;
  /* shadows: every box of a building swept along the light, all of a building in one shape so overlaps do not darken. Three sizes make a short soft edge */
  const near=DVB.filter(b=>b.i+9>i0&&b.i-7<i1&&b.j+9>j0&&b.j-7<j1),bx=[];for(const b of near)for(const[x0,y0,x1,y1,h]of BOX[b.des[0]][b.des[1]])bx.push([b.i+x0,b.j+y0,b.i+x1,b.j+y1,h]);
  for(const[k,o,a]of SOFT){g.fillStyle='rgba(62,34,30,'+a+')';g.fill(swept(px,bx,k,o),'nonzero')}
  /* the well */{const w=DVB.well;if(w!=null){const i=w%N,j=(w/N)|0;g.fillStyle='rgba(62,34,30,.34)';g.fill(swept(px,[[i+.2,j+.2,i+.8,j+.8,46]],1,0),'nonzero')}}yield 1;
  /* where the walls meet the ground */walls(g,near.filter(b=>!(b.des[0]=='dbld1'&&b.des[1]==4)).map(b=>[px(b.i+3,b.j),px(b.i+3,b.j+3),px(b.i,b.j+3)]),'56,30,16')}

/* every land above ground: plants that stand up, rippled sand, drifted snow, a low roll of the land, sunken paths, raised cobbles in the towns, and shadows
   of everything that stands. Shores and water stay as they were: the new ground thins out before it reaches them. 화염의 섬 keeps its own soil and glowing
   cracks and only gets light and shade */
let SB=null;function boxes(E){if(SB)return SB;const L=[],W=[],{N,O}=E;const add=(i,j,b)=>{for(const[x0,y0,x1,y1,h]of b)L.push([i+x0,j+y0,i+x1,j+y1,h])},wall=(x0,y0,x1,y1)=>W.push([x0,y0,x1,y1]);
  const RX=(n,h,r)=>[[.2,.2,n-.15,n-.15,h],[.2,n*.43,n-.15,n*.57,r]],RY=(n,h,r)=>[[.2,.2,n-.15,n-.15,h],[n*.43,.2,n*.57,n-.15,r]];/* a ridge along x or along y */
  for(const b of E.BLD){if(b.des)continue;if(b.low){const n=b.n,x1=b.i+n-.25,y1=b.j+n-.25,Rt=b.kind=='smith'||b.kind=='armor',dx=Rt?b.low.d:b.low.w,dy=Rt?b.low.w:b.low.d,x0=x1-dx,y0=y1-dy;
      L.push([x0,y0,x1,y1,66],Rt?[x0+dx*.42,y0,x0+dx*.58,y1,100]:[x0,y0+dy*.42,x1,y0+dy*.58,100]);wall(x0,y0,x1,y1)}
    else{const n=b.n||3;add(b.i,b.j,b.snow?[RY(3,95,150),RY(3,140,190),RX(3,78,125)][b.sa]||RX(3,88,138):b.kind=='house'?RX(3,88,138):RY(n,96,150));wall(b.i+.2,b.j+.2,b.i+n-.1,b.j+n-.1)}}
  const art=(k,x,y,n)=>{add(x,y,k=='house1'?RX(3,120,190):k=='house2'?[[.3,.4,2,2.85,74],[1,.4,1.3,2.85,112],[1.6,.2,2.85,1.5,58]]:k=='inn'?RX(n,135,205):k=='store'?RY(n,72,155):k=='guard'?[[.2,.2,2.85,2.85,110],[.7,.7,2.3,2.3,165],[1.5,.3,2.6,1.3,245]]:RX(n,80,130));wall(x+.2,y+.2,x+n-.1,y+n-.1)};
  if(window.SOLBIG&&SOLBIG.HOUSES)for(const[k,i,j]of SOLBIG.HOUSES)art(k,E.C+i,E.C+j,3);
  const P=E.dawn;if(P){for(const[k,a,b,n]of P.B)art(k,P.ci+a,P.cj+b,n);if(P.ap)art('hall',P.ci+P.ap[0]-8,P.cj+P.ap[1]-1,3);L.push([P.ci+1.1,P.cj+1.1,P.ci+1.7,P.cj+1.7,96],[P.ci-.2,P.cj-.2,P.ci+1.8,P.cj+1.8,22])}
  /* other things that fill whole tiles (boards, walls) */
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const o=O[j*N+i];if(o!=9&&o!=10||E.desert(i,j)||W.some(([a,b,c,d])=>i+1>a-1.1&&i<c+.6&&j+1>b-1.1&&j<d+.6))continue;L.push([i+.12,j+.3,i+.88,j+.7,48])}
  return SB={L,W}}
const COB={side:['#8d877a','#66614f','#3b382f'],joint:'rgba(34,31,24,.6)',stone:t=>'hsl('+(38+t*8)+','+(9+t*5)+'%,'+(50+t*11)+'%)',hi:'255,248,226',lo:'34,30,22',sh:'20,18,14',kw:.40,tint:0};
/* what the ground of a tile is made of here: a layer's number, 0 = left as it was */
const LAY=['','grass','dry','dark','sand','snow'];
function*land(g,E){const{D,GS,HW,HH,OX,C,T,O,N,GR,DIRT,STONE,SAND,DRY,DARK,SNOW,FROST,ISL,HV,i0,i1,j0,j1,noise,hash}=E,M=4,x0=i0-M,y0=j0-M,W=i1-i0+2*M,H=j1-j0+2*M,inM=(i,j)=>i>=0&&j>=0&&i<N&&j<N;
  const px=(u,w)=>[(u-w)*HW+OX,(u+w)*HH],bw=D.c.width/GS,bh=D.c.height/GS,seen=(i,j)=>{const X=(i-j)*HW+OX,Y=(i+j)*HH;return X>D.bx-HW*2&&X<D.bx+bw+HW*2&&Y>D.by-HH*4&&Y<D.by+bh+HH*2};
  /* round squares: their middle and radius, tiles */const SQ=[[C,C,6.5,5,92],[HV.x,HV.y,3.25,5,46]],sq=(i,j,m)=>SQ.some(([x,y,r])=>Math.hypot(i+.5-x,j+.5-y)<r+m),near=(x,y,r)=>i1>x-r&&i0<x+r&&j1>y-r&&j0<y+r;
  const K=new Int8Array(W*H),at=(i,j)=>i<x0||j<y0||i>=x0+W||j>=y0+H?0:K[(j-y0)*W+i-x0],cnt=[0,0,0,0,0,0],PAVE=6,ROAD=7;let fire=0,frost=0,roads=0,pave=0;
  for(let j=y0;j<y0+H;j++)for(let i=x0;i<x0+W;i++){if(!inM(i,j))continue;const q=j*N+i,t=T[q],s=seen(i,j);let k=0;if(ISL[q]==1){if(s&&!E.water(q))fire++;continue}const altarLand=FIFTH&&Math.hypot(i+.5-E.WWD.x,j+.5-E.WWD.y)<10;
    const entrance=FIFTH&&(Math.abs(i-E.TE.x)<11&&Math.abs(j-E.TE.y)<11||Math.abs(i-E.DK.x)<10&&Math.abs(j-E.DK.y)<10||Math.abs(i-E.SE.x)<6&&Math.abs(j-E.SE.y)<6);
    if(E.keep(i,j)&&!altarLand&&!entrance)continue;
    k=altarLand&&t!==DIRT&&!E.water(q)?3:entrance&&(t===STONE||t===5)?1:t==GR?1:t==DRY?2:t==DARK?3:t==SAND?4:t==SNOW||t==FROST?5:t==DIRT?ROAD:t==STONE&&ISL[q]==2?5:t==STONE&&!ISL[q]?(sq(i,j,1.6)?1:E.paved(i,j)?PAVE:0):0;K[(j-y0)*W+i-x0]=k;if(s){if(k==ROAD)roads++;else if(k==PAVE)pave++;else if(k)cnt[k]++;if(ISL[q]==2)frost++}}
  /* under a road or paving lies what is beside it */
  const base=cnt.indexOf(Math.max(...cnt.slice(1)),1),any=cnt[base]+roads+pave,ground=(i,j)=>{const k=at(i,j);if(k<6)return k;for(let r=1;r<4;r++)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const z=at(i+a,j+b);if(z&&z<6)return z}return base};
  /* a small picture with S points to a tile, laid over the chunk through the tile's shape: soft edges at no cost */
  const small=function*(q,S,op,f){const w=W*S+1,h=H*S+1,lo=document.createElement('canvas');lo.width=w;lo.height=h;const lc=lo.getContext('2d',cnt[4]>0&&cnt[1]>0?{willReadFrequently:true}:undefined),im=lc.createImageData(w,h);for(let b=0;b<h;b++)for(let a=0;a<w;a++)f(a/S,b/S,im.data,(b*w+a)*4);lc.putImageData(im,0,0);yield 0;/* in four bands, each a share of its own */const cw=q.canvas.width,ch=q.canvas.height;for(let z=0;z<4;z++){const a=Math.round(ch*z/4),T=q.getTransform();q.save();q.setTransform(1,0,0,1,0,0);q.beginPath();q.rect(0,a,cw,Math.round(ch*(z+1)/4)-a);q.clip();q.setTransform(T);q.globalCompositeOperation=op;q.transform(HW,HH,-HW,HH,OX,0);q.imageSmoothingQuality='high';q.drawImage(lo,x0-.5/S,y0-.5/S,w/S,h/S);q.restore();yield q.canvas}lo.width=0};

  // Combine colour and elevation in the same small mask to avoid another full-size blend.
  function terrainTone(a,b,d,n){
        const ar=d[n+3]/255,r=d[n],g=d[n+1],blue=d[n+2];
        const u=x0+a,v=y0+b,t=at(Math.floor(u),Math.floor(v));
        const l=noise(u/7,v/7,701)*.7+noise(u/2.8,v/2.8,775)*.3;
        if(t===1||t===3){
          const damp=l>.48;
          d[n]=damp?21:180;d[n+1]=damp?67:141;d[n+2]=damp?42:63;
          d[n+3]=Math.abs(l-.48)*(damp?166:151);
          const forest=THIRD?E.thornWeight(u,v):0;
          if(forest>0){
            const light=sunbreak(noise,u,v),gap=Math.max(0,(light-.53)/.47),cool=1-gap;
            // Premultiply before interpolating so the boundary doesn't show a dark fringe.
            const a0=(1-forest)*d[n+3],a1=forest*((1-light)*103+34+gap*29),a=a0+a1;
            d[n]=(d[n]*a0+((ELEVEN?53:12)*cool+189*gap)*a1)/a;
            d[n+1]=(d[n+1]*a0+((ELEVEN?76:73)*cool+182*gap)*a1)/a;
            d[n+2]=(d[n+2]*a0+((ELEVEN?29:68)*cool+76*gap)*a1)/a;
            d[n+3]=a
          }
        }else if(t===ROAD){
          d[n]=221;d[n+1]=187;d[n+2]=142;d[n+3]=12+l*38
        }else if(t===4||t===5){
          d[n]=t===5?82:150;d[n+1]=t===5?134:89;d[n+2]=t===5?196:57;d[n+3]=9+l*32
        }else return;
        if(ELEVEN&&t!==ROAD){
          const cool=t===5,arid=t===4,bright=l>.5;
          if(arid||cool){
            const mix=arid?(bright?[248,192,98]:[109,63,56]):(bright?[237,239,232]:[74,86,105]);
            for(let c=0;c<3;c++)d[n+c]=d[n+c]*.4+mix[c]*.6;
            d[n+3]+=Math.abs(l-.5)*48
          }else if(t===1||t===3){
            d[n+3]*=1.11;
            if(!bright&&E.thornWeight(u,v)<.1)d[n+2]+=5
          }
        }
        const w=ar*255,z=d[n+3]*(1-ar),sum=w+z;
        if(sum>0){
          d[n]=(r*w+d[n]*z)/sum;d[n+1]=(g*w+d[n+1]*z)/sum;
          d[n+2]=(blue*w+d[n+2]*z)/sum;d[n+3]=sum
        }
  }
  const roll=function*(q,k){const hz=(a,b)=>noise((x0+a)/7.5,(y0+b)/7.5,857)*1.9+noise((x0+a)/3.4,(y0+b)/3.4,859)*.5;/* broad heights, lit from the upper left (light goes to +x -y in tiles) */
    yield*small(q,1,'source-atop',(a,b,d,n)=>{const v=Math.max(-1,Math.min(1,(hz(a+1,b-.35)-hz(a-1,b+.35))*1.5));if(v>0){d[n]=255;d[n+1]=SECOND?242:238;d[n+2]=SECOND?183:170;d[n+3]=v*(SECOND?47:34)*k}else{d[n]=10;d[n+1]=16;d[n+2]=20;d[n+3]=-v*(SECOND?91:78)*k}if(SECOND)terrainTone(a,b,d,n)})};
  if(GON&&any){const q=sheet(D,GS),c=q.canvas;q.fillStyle=isoPat(q,E,LAY[base]);yield*strips(q,D,GS);
    /* the other kinds of ground, each through a ragged mask */
    for(let k=1;k<6;k++){if(k==base||!cnt[k])continue;
      // Use a separate software surface for the temporary material mask only.
      // The displayed terrain and sprite canvases keep their original resolution and backend.
      const z=sheet(D,GS,cnt[4]>0&&cnt[1]>0);z.fillStyle=isoPat(z,E,LAY[k]);yield*strips(z,D,GS);
      yield*small(z,2,'destination-in',(a,b,d,n)=>{const u=x0+a,v=y0+b;d[n+3]=ground(Math.floor(u+(noise(u/1.7,v/1.7,861)-.5)*2.6),Math.floor(v+(noise(u/1.7,v/1.7,863)-.5)*2.6))==k?255:0});
      yield*lay(q,z.canvas)}
    /* 거미 숲 lies in deeper shade */if(E.dim)yield*small(q,1,'source-atop',(a,b,d,n)=>{const v=E.dim(Math.floor(x0+a),Math.floor(y0+b));d[n]=12;d[n+1]=14;d[n+2]=8;d[n+3]=v*255});
    if(roads){const path=yield*outline(E,x0,y0,W,H,(i,j)=>at(i,j)==ROAD?1:0);yield 1;const sand=!NATURAL&&base==4,ice=!NATURAL&&base==5;yield*sunk(q,E,path,px,isoPat(q,E,sand?'road':'path'),sand?'52,28,12':'24,17,8',sand?'rgba(255,226,166,.30)':ice?'rgba(255,255,255,.5)':'rgba(176,190,96,.30)');
      /* plants leaning over the edge of the path */const P=[0,1,2,3,4,5].map(()=>new Path2D());for(const L of path.L)for(let k=0;k<L.length;k++){const[u,w]=L[k],[X,Y]=px(u,w);if(X<D.bx-12||X>D.bx+bw+12||Y<D.by-14||Y>D.by+bh+14)continue;const gk=ground(Math.floor(u),Math.floor(w));if(gk>3)continue;const s=(u*64|0)*7+3,t=(w*64|0)*5+1;
        for(let z=0,hm=window.HRM;z<(hm?9:4);z++){if(NATURAL&&hash(s+67,t+z*27)>noise(u*.98,w*.98,85)*1.42)continue;const a=hash(s+z*31,t),b=hash(s,t+z*17),x=X+(a-.5)*(hm?22:13),y=Y+(b-.5)*(hm?11:5)+1,h=((hm?3:4)+hash(s+z,t+z*3)*6)*(gk==1?1:.75),l=(hash(t+z,s)-.5)*5,p=P[((a*7+z)%3|0)+(gk==2?3:0)];p.moveTo(x-1,y);p.quadraticCurveTo(x+l*.3-.4,y-h*.6,x+l,y-h);p.quadraticCurveTo(x+l*.3+.8,y-h*.5,x+1,y)/* only ever filled: no closePath, which measures the whole path each time */}}
      [...(window.HRM?['#39452499','#56663499','#6b7b4188']:['#3d4a20','#5c6f2e','#7b8d3f']),'#5e4a26','#8a7038','#a98f4c'].forEach((f,k)=>{q.fillStyle=f;q.fill(P[k])});yield c}
    if(pave){/* streets and yards of cobbles, one low step up, with a kerb */const ST=yield*outline(E,x0,y0,W,H,(i,j)=>at(i,j)==PAVE?1:0),ar=yield*area(ST,px),A=new Path2D(),I=new Path2D();for(const p of ST.L)p.forEach(([u,w],k)=>{const[x,y]=px(u,w);if(k){A.lineTo(x,y);I.lineTo(u,w)}else{A.moveTo(x,y);I.moveTo(u,w)}});
      q.save();q.lineJoin='round';q.translate(5,3);q.fillStyle='rgba(20,18,14,.20)';q.fill(ar);q.restore();for(let k=0;k<4;k++){q.fillStyle=k?'#5d5848':'#37342b';q.fill(ar);if(k<3)q.translate(0,-1)}q.translate(0,-1);
      const pc=isoPat(q,E,'cob');q.fillStyle=pc;q.fill(ar);q.strokeStyle=pc;q.lineWidth=.9;q.stroke(ar);yield c;
      q.save();q.clip(ar);q.transform(HW,HH,-HW,HH,OX,0);q.lineJoin='round';for(const[w,col,ds]of[[.70,'rgba(34,30,22,.45)',null],[.60,'#8b8576',null],[.60,'rgba(34,31,24,.75)',[.035,.415]]]){q.lineWidth=w;q.strokeStyle=col;q.setLineDash(ds||[]);q.stroke(I)}q.setLineDash([]);q.restore();
      q.strokeStyle='rgba(255,248,226,.32)';q.lineWidth=1.2;q.stroke(A);q.translate(0,4);yield c}
    if(SECOND&&TEX.groundcover){thresholds(q,E,px);yield c}
    yield*roll(q,NATURAL?1:base==5?.6:base==4?.8:1);
    for(const[x,y,r,h,J]of SQ)if(near(x,y,r+2))yield*plaza(q,E,{...COB,X0:(x-y)*HW+OX,Y0:(x+y)*HH,RP:r,KH:h,J,pave:isoPat(q,E,'cob')});
    if(NATURAL){mineral(q,E,.28);yield c}
    /* keep off water, bridges, ruins and other lands */{const F=new Uint8Array((W+1)*(H+1));let cut=false;for(let b=0;b<=H;b++)for(let a=0;a<=W;a++){let v=1;for(let y=-1;y<=1&&v;y++)for(let x=-1;x<=1;x++)if(!at(x0+a+x,y0+b+y)){v=0;break}F[b*(W+1)+a]=v;if(!v)cut=true}
      if(cut){yield*small(q,1,'destination-in',(a,b,d,n)=>{d[n+3]=F[b*(W+1)+a]*255});yield c}}
    yield*lay(g,c)}
  if(GON&&fire){const q=sheet(D,GS),c=q.canvas;q.fillStyle=isoPat(q,E,'rock');yield*strips(q,D,GS);if(NATURAL){mineral(q,E,.86);yield c}yield*small(q,1,'destination-in',(a,b,d,n)=>{let v=1;for(let y=-1;y<=1&&v;y++)for(let x=-1;x<=1;x++){const i=x0+a+x,j=y0+b+y,z=j*N+i;if(!inM(i,j)||ISL[z]!=1||E.water(z)){v=0;break}}d[n+3]=v*230});yield c;
    g.save();g.globalCompositeOperation='overlay';yield*lay(g,c);g.restore();yield 1}
  if(!SON)return;
  const Z=boxes(E),nr=([a,b,c,d])=>c+5>i0&&a-9<i1&&d+5>j0&&b-9<j1,bx=Z.L.filter(nr),tr=[],low=[];
  for(let j=Math.max(0,j0-6);j<Math.min(N,j1+6);j++)for(let i=Math.max(0,i0-6);i<Math.min(N,i1+6);i++){const o=O[j*N+i];if(!o||o==8||o==5||o==6||o==13)continue;const[X,Y]=px(i+.5,j+.5);if(X<D.bx-150||X>D.bx+bw+60||Y<D.by-60||Y>D.by+bh+60)continue;
    if(o==1||o==35)tr.push([X,Y,i,j,E.fir(i,j)?35:1,o]);else if(o==20)low.push([i+.44,j+.44,i+.56,j+.56,95]);else if(o==7)low.push([i+.42,j+.42,i+.58,j+.58,72]);else if(o==12||o==17)low.push([i+.15,j+.15,i+.85,j+.85,26]);else if(o==2)low.push([i+.2,j+.2,i+.8,j+.8,18]);else if(o==3)low.push([i+.25,j+.25,i+.75,j+.75,80])}
  if(SECOND&&GON&&TEX.groundcover){const quality=g.imageSmoothingQuality;g.imageSmoothingQuality='low';yield*habitat(g,E,px,Z,nr);g.imageSmoothingQuality=quality}
  const col=fire>frost&&fire>any?'16,4,2':frost>any/2?'34,52,86':'14,18,22',st=frost>any/2?.62:1.18;for(const[k,o,a]of SOFT){const p=swept(px,bx,k,o);p.addPath(swept(px,low,k,SECOND?o*2:o*.5));
    for(const[X,Y,i,j,o1,o0]of window.HRM?[]:tr){const t=new Path2D();if(o1==35){/* a fir: a tapering shape with a jagged edge */const L=(o0==35?150*(.74+hash(i*3+7,j*5+1)*.56):128)*k,n=9,U=[],V=[];for(let z=0;z<=n;z++){const f=z/n,w=(1-f)*(26+o*20)*Math.min(1,.12+f*3.6)/* thin at the trunk, widest a little further out: no flat cut beside the foot */,cx=X+f*6+L*SX*f*1.15,cy=Y+L*SY*f*1.15;U.push([cx-w*.1+3*f,cy-w*.56],[cx+3*f,cy-w*.48]);V.push([cx-w*.1+3*f,cy+w*.56],[cx+3*f,cy+w*.48])}[...U,...V.reverse()].forEach((p,z)=>z?t.lineTo(...p):t.moveTo(...p));t.closePath()}
      else{/* the trunk's line on the ground, then the crown as a cluster of leaf masses at the end of it */const L=70*k,cx=X+L*SX,cy=Y+L*SY;t.moveTo(X-3,Y-4);t.lineTo(cx,cy-7);t.lineTo(cx,cy+5);t.lineTo(X+3,Y+4);t.closePath();
      for(let z=0;z<11;z++){const a=z/11*6.2832+hash(i,z)*.5,r=z<8?1:.4,rr=(11+hash(z,j+i)*7)*(k*2-1)+o*20,x=cx+6+Math.cos(a)*25*r,y=cy+Math.sin(a)*11*r;t.moveTo(x+rr,y);t.ellipse(x,y,rr,rr*.52,0,0,6.2832)}t.moveTo(cx+34,cy);t.ellipse(cx+6,cy,28,12,0,0,6.2832)}p.addPath(t)}
    g.fillStyle='rgba('+col+','+a*st+')';g.fill(p,'nonzero');yield 1}
  walls(g,Z.W.filter(nr).map(([a,b,c,d])=>[px(c,b),px(c,d),px(a,d)]),'18,16,10');
if(window.HRM){const LV=[[],[],[]],put=(n,x,y,a,b)=>LV[n].push([x,y,a,b]);let tc=0;for(const[X,Y,i,j,o1,o0]of tr){const fir=o1==35,H0=q=>hash(i*13+q*7,j*11+q*3),L=WOODS?(o0===35?142:fir?128:96)*treeHeight(i,j,o0,hash):fir?(o0==35?150*(.74+hash(i*3+7,j*5+1)*.56):128):96;
   /* one soft pool that starts at the foot, then leaf by leaf: thick near the middle, broken up at the edge */
   const cx=X+(fir?L*SX*.42:30),cy=Y+(fir?L*SY*.42:6),rx=fir?L*SX*.62:50,ry=fir?13:19;g.save();g.translate(cx,cy);g.rotate(.12);g.scale(1,ry/rx);const f=g.createRadialGradient(-rx*.15,0,0,0,0,rx);f.addColorStop(0,'rgba('+col+',.34)');f.addColorStop(.5,'rgba('+col+',.24)');f.addColorStop(1,'rgba('+col+',0)');g.fillStyle=f;g.beginPath();g.arc(0,0,rx,0,6.2832);g.fill();g.restore();
   for(let q=0;q<(fir?70:110);q++){let x,y,w;if(fir){const u=Math.pow(H0(q),.8),s=(1-u)*(17-4*u)+2;x=X+4+u*L*SX*1.12;y=Y+u*L*SY*1.12+(H0(q+200)-.5)*s*1.5;w=2+H0(q+400)*3.4*(1.2-u)}else{const an=H0(q)*6.2832,d=Math.sqrt(H0(q+200))*1.08;x=cx+Math.cos(an)*d*rx*.92;y=cy+Math.sin(an)*d*ry*.95+Math.cos(an)*d*4;w=(2.4+H0(q+400)*4.6)*(1.25-d*.5)}put(q%3,x,y,w,w*.5)}
   if(++tc%6==0)yield 1}
  for(let n=0;n<3;n++){g.fillStyle='rgba('+col+','+[.17,.14,.11][n]+')';g.beginPath();for(const[x,y,a,b]of LV[n]){g.moveTo(x+a,y);g.ellipse(x,y,a,b,0,0,6.2832)}g.fill('nonzero')}yield 1}
  if(NATURAL){
    g.save();
    for(const [x,y,i,j] of tr){
      if(ISL[j*N+i]===1)continue;
      if(at(i,j)===5){
        g.save();g.translate(x,y);g.scale(1,.44);
        const drift=g.createRadialGradient(0,0,1,0,0,20);
        drift.addColorStop(0,'rgba(27,41,54,.59)');drift.addColorStop(.55,'rgba(58,79,106,.22)');drift.addColorStop(1,'rgba(91,110,122,0)');
        g.fillStyle=drift;g.fillRect(-20,-20,40,40);g.restore();continue
      }
      const h=hash(i,j),r=22+22*h;
      g.save();g.translate(x+4,y+2);g.scale(1,.48);
      const shade=g.createRadialGradient(0,0,0,0,0,r);
      shade.addColorStop(0,'rgba(31,20,9,.40)');shade.addColorStop(.6,'rgba(49,34,17,.20)');shade.addColorStop(1,'rgba(51,35,14,0)');
      g.fillStyle=shade;g.fillRect(-r,-r,r*2,r*2);g.restore();
      if(h>.15)litter(g,E,x+(h-.5)*26,y+5,i*197+j,at(i,j)!==1,.84)
    }
    for(const [a,b,c,d] of Z.W.filter(nr)){
      // Interrupt the straight joint at the sunny and shady walls. Leave door centres clear.
      for(const [u,v] of [[c,b],[c,d],[a,d]]){
        const [x,y]=px(u,v);
        if(at(Math.floor(u),Math.floor(v))===5)continue;
        litter(g,E,x,y+2,Math.floor(u*961+v*317),true,1.16)
      }
    }
    g.restore();yield 1
  }
  /* roots */g.fillStyle=frost>any/2?'rgba(34,52,86,.09)':'rgba(12,14,8,.20)';g.beginPath();for(const[X,Y]of tr)for(const r of[17,11,7]){g.moveTo(X+r+2,Y+2);g.ellipse(X+2,Y+2,r,r*.42,0,0,6.2832)}g.fill();yield 1}

R.seam12=true;R.finish12=true;R.ground=function*(g,E){if(!E.D||!R.ready)return;if(GON||SON)yield*land(g,E);yield*desert(g,E)};
/* figures (heroes, townspeople, monsters): each finished cell of world/figclear.js gets the light of the land once, when it is made. The body is taken as a
   rounded shape grown from its outline: the side toward the upper left is lit and a little warm, the far side and the lower part fall into cool shade. Thin
   things (blades, bows, horns, legs of spiders) are too slight to have a far side and stay as bright as they were. d: the cell's pixels, fl: drawn mirrored */
let FB=null;
/* The rounded shape is worked out at half size (it is smooth anyway), which keeps a cell under half a millisecond */
if(FON)R.figure=(d,W,H,fl)=>{const w=(W+1)>>1,h2=(H+1)>>1,n=w*h2;if(!FB||FB.length<n*5)FB=new Float32Array(n*5);const A=FB.subarray(0,n),B=FB.subarray(n,2*n),S=FB.subarray(2*n,3*n),M=FB.subarray(3*n,4*n),V=FB.subarray(4*n,5*n);
  let y0=H,y1=-1;for(let y=0,i=0;y<h2;y++)for(let x=0;x<w;x++,i++){const X=Math.min(W-1,x*2+1),X0=x*2,q=Math.min(H-1,y*2+1)*W,q0=y*2*W,a=(d[(q0+X0)*4+3]+d[(q0+X)*4+3]+d[(q+X0)*4+3]+d[(q+X)*4+3])/4;A[i]=a/255;if(a>40){if(y*2<y0)y0=y*2;y1=Math.min(H-1,y*2+1)}}if(y1<y0)return;const h=y1-y0+1;if(h<10)return;
  /* mean over a (2r+1) square, twice, for a round fall-off */
  const mean=(I,O,r)=>{const q=1/(2*r+1);for(let y=0;y<h2;y++){const o=y*w;let t=0;for(let x=0;x<r&&x<w;x++)t+=I[o+x];for(let x=0;x<w;x++){if(x+r<w)t+=I[o+x+r];if(x>r)t-=I[o+x-r-1];M[o+x]=t*q}}
    /* down the columns a row at a time, kinder to the memory */O.fill(0,0,w);for(let y=0;y<r&&y<h2;y++)for(let x=0,o=y*w;x<w;x++)O[x]+=M[o+x];
    if(r<h2)for(let x=0,o=r*w;x<w;x++)O[x]+=M[o+x];
    for(let y=1;y<h2;y++){const o=y*w,u=(y+r)*w,v=(y-r-1)*w,U=y+r<h2,D=y>r;for(let x=0;x<w;x++)O[o+x]=O[o-w+x]+(U?M[u+x]:0)-(D?M[v+x]:0)}for(let i=0;i<n;i++)O[i]*=q};
  const r=Math.max(1,Math.round(h*.0275));mean(A,B,r);mean(B,S,r);/* and broader, for the turn of the whole body */const r2=Math.max(2,Math.round(h*.06));mean(S,B,r2);mean(B,V,r2);const sx=fl?-1:1,g=r*.75,g2=r2*1.15;
  /* light (B) and how much body there is round here (A) */A.fill(0);for(let y=1;y<h2-1;y++)for(let x=1,i=y*w+1;x<w-1;x++,i++){let b=(S[i]-.34)/.36;if(b<=0)continue;A[i]=b>1?1:b;const l=((S[i+1]-S[i-1])*sx*.80+(S[i+w]-S[i-w])*.60)*g+((V[i+1]-V[i-1])*sx*.80+(V[i+w]-V[i-w])*.60)*g2;B[i]=l>1?1:l<-1?-1:l}
  for(let y=Math.max(1,y0);y<=Math.min(H-2,y1);y++){const v=(y-y0)/h,low=v>.62?(v-.62)/.38:0,o=(y>>1)*w;for(let x=1,k=(y*W+1)*4;x<W-1;x++,k+=4){if(!d[k+3])continue;const i=o+(x>>1),b=A[i];if(!b)continue;const l=B[i];
    const lu=d[k]*.3+d[k+1]*.59+d[k+2]*.11,p=lu>180?.2:lu>116?1-(lu-116)*.0125:1,up=lu>240?.1:lu>170?1-(lu-170)*.0129:1;/* bright steel and light hair keep most of their light on the far side too: a blade in front of the body must stand out */
    let f=1+(l>0?l*.34*up:l*.52*p)*b-low*low*.13*b*p,z=l*b*.055;if(f<.56)f=.56;const R0=d[k]*(f+z),G=d[k+1]*f,B0=d[k+2]*(f-z);d[k]=R0>250?250:R0;d[k+1]=G>250?250:G;d[k+2]=B0>250?250:B0}}};
if(window.HRM&&window.FIGS){FIGS.LOOK.glow=[.3,.42];FIGS.LOOK.sum=[.3,.24]}if(FON&&window.FIGS)Object.assign(FIGS.LOOK,window.HRM?{day:SECOND?.43:NATURAL?.37:.46,night:SECOND?.22:NATURAL?.32:.38,lie:NATURAL?[.46,.11]:[.54,.14]}:{day:.34});/* their shadows, as firm as those of the houses */
R.src=p=>BON&&ONE.has(p)?p+'r':p;/* a single picture with its light, by path without the ending */
})();
