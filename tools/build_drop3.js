/* 바닥 드롭 그림 2차(drop3): art/drops/drops3.webp 와 art/drops/meta3.js 를 만듦. 실행: node tools/build_drop3.js
   - 금화 3단계(몇 닢, 작은 더미, 큰 더미)와 말린 주문서는 여기서 직접 그림 (다른 게임 그림을 쓰지 않음)
   - 물약은 승인된 그림(art/drops/drops.webp)의 병을 그대로 쓰고 종류별로 액체 색만 바꿈
   원본 art/drops/drops.webp 는 건드리지 않음 */
const{chromium}=require('playwright'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const page=src=>`(async()=>{const S=128,im=new Image();im.src=${JSON.stringify(src)};await im.decode();
const N=['gold1','gold2','gold3','hp0','hp1','hp2','hp3','mp','spd','spd0','anti','s_enh','s_aenh','s_jenh','s_benh','s_baenh','s_bjenh','s_safe'],W=6;
const A=document.createElement('canvas');A.width=S*W;A.height=S*Math.ceil(N.length/W);const G=A.getContext('2d'),meta={};
const cell=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c};
/* one coin lying on the ground: x,y the middle of its top face, r its radius, a its tilt */
function coin(g,x,y,r,a=0,sq=.58,th=.26){g.save();g.translate(x,y);g.rotate(a);const ry=r*sq,t=r*th;
  const side=g.createLinearGradient(-r,0,r,0);[[0,'#6a4208'],[.18,'#c08a1e'],[.36,'#ffe27a'],[.5,'#d49a26'],[.8,'#8a5a0e'],[1,'#4e2f04']].forEach(q=>side.addColorStop(...q));
  g.fillStyle=side;g.beginPath();g.ellipse(0,t,r,ry,0,0,Math.PI);g.lineTo(-r,0);g.ellipse(0,0,r,ry,0,Math.PI,0,true);g.closePath();g.fill();
  g.strokeStyle='#3c2404';g.lineWidth=5;g.beginPath();g.ellipse(0,t,r,ry,0,0,Math.PI);g.stroke();
  const f=g.createLinearGradient(-r*.8,-ry,r*.7,ry);[[0,'#fffad8'],[.34,'#ffe474'],[.68,'#f8bc38'],[1,'#d08a18']].forEach(q=>f.addColorStop(...q));
  g.fillStyle=f;g.beginPath();g.ellipse(0,0,r,ry,0,0,7);g.fill();g.strokeStyle='#4a2c04';g.lineWidth=4;g.stroke();
  g.strokeStyle='rgba(110,66,8,.75)';g.lineWidth=2.4;g.beginPath();g.ellipse(0,0,r*.74,ry*.74,0,0,7);g.stroke();
  g.strokeStyle='rgba(255,248,200,.9)';g.lineWidth=1.6;g.beginPath();g.ellipse(0,1.6,r*.74,ry*.74,0,.2,2.7);g.stroke();
  g.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4-Math.PI/2,k=i%2?.2:.56;g.lineTo(Math.cos(q)*r*k,Math.sin(q)*ry*k)}g.closePath();g.fillStyle='#a8690e';g.fill();g.translate(-.8,-1.2);g.fillStyle='#fff0a0';g.globalAlpha=.75;g.fill();g.restore()}
const GOLD={gold1:[[42,66,34,-.1],[86,84,34,.12]],
 gold2:[[34,84,31,-.08],[94,86,31,.1],[64,66,31,0],[64,44,31,.08]],
 gold3:[[34,74,30,-.06],[94,74,30,.06],[64,64,31,0],[64,50,31,.1],[64,36,31,-.06],[32,96,30,-.12],[96,96,30,.12],[64,92,31,.02]]};
/* rolled parchment with a ribbon and a wax seal */
function scroll(g,rib,dark,bless){g.save();g.translate(64,66);g.rotate(-.42);const L=48,h=17;
  const p=g.createLinearGradient(0,-h,0,h);[[0,'#b89a62'],[.16,'#f6e8bf'],[.42,'#ecd8a2'],[.75,'#b8935a'],[1,'#6e4e28']].forEach(q=>p.addColorStop(...q));
  g.fillStyle=p;g.strokeStyle='#3e2810';g.lineWidth=2.4;g.beginPath();g.moveTo(-L,-h);g.lineTo(L,-h);g.ellipse(L,0,8,h,0,-Math.PI/2,Math.PI/2);g.lineTo(-L,h);g.ellipse(-L,0,8,h,0,Math.PI/2,Math.PI*1.5);g.closePath();g.fill();g.stroke();
  /* loose edge of the sheet */g.fillStyle='rgba(90,60,26,.55)';g.beginPath();g.moveTo(-L+4,h*.38);g.lineTo(L+4,h*.3);g.lineTo(L+3,h*.52);g.lineTo(-L+4,h*.56);g.fill();
  /* open end with the roll */g.fillStyle='#d9bd84';g.beginPath();g.ellipse(L,0,8,h,0,0,7);g.fill();g.stroke();g.strokeStyle='#6e4a22';g.lineWidth=2;for(const k of[.62,.28]){g.beginPath();g.ellipse(L,0,8*k,h*k,0,0,7);g.stroke()}
  if(bless)for(const x of[-L+3,L-14]){const q=g.createLinearGradient(0,-h,0,h);[[0,'#a87414'],[.25,'#fff0a0'],[.6,'#e0a42c'],[1,'#6e4408']].forEach(z=>q.addColorStop(...z));g.fillStyle=q;g.fillRect(x,-h-1,9,h*2+2);g.strokeStyle='#4a2c04';g.lineWidth=1.6;g.strokeRect(x,-h-1,9,h*2+2)}
  const r=g.createLinearGradient(0,-h,0,h);r.addColorStop(0,dark);r.addColorStop(.28,rib);r.addColorStop(1,dark);g.fillStyle=r;g.strokeStyle='#1c0c08';g.lineWidth=1.8;g.fillRect(-10,-h-1.5,18,h*2+3);g.strokeRect(-10,-h-1.5,18,h*2+3);
  /* tails and seal */g.beginPath();g.moveTo(-7,h);g.lineTo(-15,h+17);g.lineTo(-7,h+13);g.lineTo(-1,h+18);g.lineTo(3,h);g.closePath();g.fill();g.stroke();
  const s=g.createRadialGradient(-4,-4,1,-1,0,13);s.addColorStop(0,'#fff');s.addColorStop(.25,rib);s.addColorStop(1,dark);g.fillStyle=s;g.beginPath();g.arc(-1,1,12,0,7);g.fill();g.stroke();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;g.beginPath();g.arc(-1,1,7,2.6,5.2);g.stroke();g.restore()}
const RIB={s_enh:['#e2402e','#7c1410'],s_aenh:['#3c86e6','#12357e'],s_jenh:['#b45ae0','#4e1a74'],s_benh:['#e2402e','#7c1410',1],s_baenh:['#3c86e6','#12357e',1],s_bjenh:['#b45ae0','#4e1a74',1],s_safe:['#42b45a','#125226']};
/* bottle: the approved painting; only strongly coloured liquid pixels change, glass, cork and rope stay */
function bottle(g,row,f){g.drawImage(im,384,row*192,192,192,0,0,S,S);if(!f)return;const D=g.getImageData(0,0,S,S),a=D.data;for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const r=a[i],gg=a[i+1],b=a[i+2],mx=Math.max(r,gg,b),mn=Math.min(r,gg,b);
   const liq=row==3?r-Math.max(gg,b)*1.55-14:b-Math.max(r,gg*.9)*1.12-8;if(liq<=0)continue;const k=Math.min(1,liq/26),c=f(mx,mn);for(let j=0;j<3;j++)a[i+j]+=(c[j]-a[i+j])*k}g.putImageData(D,0,0)}
const tint=(r,g,b)=>(mx,mn)=>{const v=mx/235,w=mn*.9;return[Math.min(255,r*v+w),Math.min(255,g*v+w),Math.min(255,b*v+w)]};
const POT={hp0:[3,tint(236,112,104)],hp1:[3],hp2:[3,tint(246,112,22)],hp3:[3,tint(214,16,92)],mp:[4],spd:[3,tint(44,186,58)],spd0:[3,tint(160,196,92)],anti:[4,tint(160,72,232)]};
N.forEach((n,i)=>{const c=cell(),g=c.getContext('2d',{willReadFrequently:true});g.lineJoin='round';if(GOLD[n])for(const q of GOLD[n])coin(g,...q);else if(POT[n])bottle(g,...POT[n]);else scroll(g,...RIB[n]);
  const d=g.getImageData(0,0,S,S).data;let x0=S,y0=S,x1=0,y1=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(d[(y*S+x)*4+3]>60){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  meta[n]=[i%W*S+x0,(i/W|0)*S+y0,x1-x0+1,y1-y0+1];G.drawImage(c,i%W*S,(i/W|0)*S)});
return{u:A.toDataURL('image/webp',.92),meta}})()`;
(async()=>{const b=await chromium.launch(),p=await b.newPage(),r=await p.evaluate(page('data:image/webp;base64,'+fs.readFileSync(R+'/art/drops/drops.webp','base64')));await b.close();
 fs.writeFileSync(R+'/art/drops/drops3.webp',Buffer.from(r.u.split(',')[1],'base64'));
 fs.writeFileSync(R+'/art/drops/meta3.js','/* built by tools/build_drop3.js: [x, y, w, h] of each picture in drops3.webp */\nwindow.DROPART3='+JSON.stringify(r.meta)+';\n')})();
