/* 바닥 드롭 그림 2차(drop3): art/drops/drops3.webp 와 art/drops/meta3.js 를 만듦. 실행: node tools/build_drop3.js
   - 금화 3단계, 물약 4가지 병, 말린 주문서를 여기서 직접 그림 (다른 게임 그림을 쓰지 않음). 화면에서 12~22픽셀로 보일 것에 맞춰 선과 면을 굵게 함
   원본 art/drops/drops.webp 는 건드리지 않음 */
const{chromium}=require('playwright'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const page=`(()=>{const S=128;
const N=['gold1','gold2','gold3','hp0','hp1','hp2','hp3','mp','spd','spd0','anti','s_enh','s_aenh','s_jenh','s_benh','s_baenh','s_bjenh','s_safe'],W=6;
const A=document.createElement('canvas');A.width=S*W;A.height=S*Math.ceil(N.length/W);const G=A.getContext('2d'),meta={};
const cell=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c};
/* one coin, drawn for about 12 screen pixels: a bright rim, a darker field and one bold star */
function coin(g,x,y,r,a=0,sq=.7,th=.26){g.save();g.translate(x,y);g.rotate(a);const ry=r*sq,t=r*th;
  const side=g.createLinearGradient(-r,0,r,0);[[0,'#7a4a08'],[.3,'#f0b83a'],[.5,'#c8861a'],[1,'#5a3404']].forEach(q=>side.addColorStop(...q));
  g.fillStyle=side;g.strokeStyle='#3c2202';g.lineWidth=4.5;g.beginPath();g.ellipse(0,t,r,ry,0,0,Math.PI);g.lineTo(-r,0);g.ellipse(0,0,r,ry,0,Math.PI,0,true);g.closePath();g.fill();g.stroke();
  const f=g.createLinearGradient(-r*.7,-ry,r*.6,ry);[[0,'#fffbe0'],[.4,'#ffe680'],[1,'#f0ac2a']].forEach(q=>f.addColorStop(...q));g.fillStyle=f;g.beginPath();g.ellipse(0,0,r,ry,0,0,7);g.fill();g.lineWidth=3;g.stroke();
  const q=g.createLinearGradient(-r*.5,-ry*.6,r*.5,ry*.6);q.addColorStop(0,'#c27c12');q.addColorStop(1,'#eaa42a');g.fillStyle=q;g.beginPath();g.ellipse(0,0,r*.7,ry*.7,0,0,7);g.fill();
  g.beginPath();for(let i=0;i<8;i++){const z=i*Math.PI/4-Math.PI/2,k=i%2?.24:.66;g.lineTo(Math.cos(z)*r*k,Math.sin(z)*ry*k)}g.closePath();g.fillStyle='#fff3a8';g.fill();g.restore()}
const GOLD={gold1:[[40,58,33,-.12],[80,78,36,.1]],gold2:[[32,82,31,-.1],[96,82,31,.12],[64,50,34,0]],
 gold3:[[36,62,28,-.1],[92,62,28,.1],[64,48,30,0],[64,32,30,.06],[28,94,28,-.12],[100,94,28,.12],[64,86,33,0]]};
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
/* bottles, drawn for about 20 screen pixels: one clear outline per kind, a wide band of liquid, one hard highlight.
   round = health, tall = mana, cone = speed, square = antidote; hp3 has a gold neck */
const BODY={round:g=>g.arc(64,82,35,0,7),tall:g=>g.roundRect(43,42,42,76,9),cone:g=>{g.moveTo(54,44);g.lineTo(74,44);g.lineTo(101,104);g.quadraticCurveTo(104,117,90,117);g.lineTo(38,117);g.quadraticCurveTo(24,117,27,104);g.closePath()},square:g=>g.roundRect(34,54,60,63,12)};
const NECK={round:[51,30,26,24],tall:[53,26,22,20],cone:[53,24,22,24],square:[50,34,28,24]},TOP={round:56,tall:52,cone:66,square:66};
function bottle(g,kind,hi,mid,lo,gold,small){g.save();if(small){g.translate(64,118);g.scale(.92,.92);g.translate(-64,-118)}
  const B=()=>{g.beginPath();BODY[kind](g)},[nx,ny,nw,nh]=NECK[kind];g.strokeStyle='#120a08';g.lineJoin='round';
  const gl=g.createLinearGradient(nx,0,nx+nw,0);gl.addColorStop(0,'#f4fbff');gl.addColorStop(.5,'#b4c8d2');gl.addColorStop(1,'#6e828e');g.fillStyle=gl;g.lineWidth=6;g.beginPath();g.rect(nx+2,ny,nw-4,nh);g.stroke();g.fill();
  B();g.stroke();g.fillStyle=gl;g.fill();g.save();B();g.clip();const t=TOP[kind],q=g.createLinearGradient(30,t,98,118);q.addColorStop(0,hi);q.addColorStop(.42,mid);q.addColorStop(1,lo);g.fillStyle=q;g.fillRect(0,t,128,72);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,t,128,4);
  g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.ellipse(82,106,16,6,-.4,0,7);g.fill();g.restore();
  /* highlight */g.fillStyle='#fff';g.beginPath();if(kind=='round')g.ellipse(49,74,7,12,.5,0,7);else if(kind=='cone')g.ellipse(50,90,5.5,15,.42,0,7);else g.roundRect(kind=='tall'?50:42,kind=='tall'?60:73,8,kind=='tall'?36:26,4);g.fill();
  /* neck ring and cork */g.lineWidth=4;g.fillStyle=gold?'#ffd24a':'#dfe8ec';g.beginPath();g.roundRect(nx-3,ny+nh-11,nw+6,9,3);g.stroke();g.fill();const c=g.createLinearGradient(nx,0,nx+nw,0);c.addColorStop(0,gold?'#fff0a0':'#e8b878');c.addColorStop(1,gold?'#c07c14':'#7e4e24');g.fillStyle=c;g.lineWidth=5;g.beginPath();g.roundRect(nx+1,ny-14,nw-2,17,4);g.stroke();g.fill();g.restore()}
const POT={hp0:['round','#ffd0c8','#f08c84','#a84a48',0,1],hp1:['round','#ff8a78','#ec1c1c','#7c0410'],hp2:['round','#ffd088','#ff8a14','#a83c00'],hp3:['round','#ff8ac8','#e0106c','#6c0440',1],mp:['tall','#8cd0ff','#1c6cf4','#0a2494'],spd:['cone','#a8ffa0','#26c444','#066024'],spd0:['cone','#ecf6b8','#b0cc64','#5c7428',0,1],anti:['square','#e0b0ff','#9a40e4','#481080']};
N.forEach((n,i)=>{const c=cell(),g=c.getContext('2d',{willReadFrequently:true});g.lineJoin='round';if(GOLD[n])for(const q of GOLD[n])coin(g,...q);else if(POT[n])bottle(g,...POT[n]);else scroll(g,...RIB[n]);
  const d=g.getImageData(0,0,S,S).data;let x0=S,y0=S,x1=0,y1=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(d[(y*S+x)*4+3]>60){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  meta[n]=[i%W*S+x0,(i/W|0)*S+y0,x1-x0+1,y1-y0+1];G.drawImage(c,i%W*S,(i/W|0)*S)});
return{u:A.toDataURL('image/webp',.92),meta}})()`;
(async()=>{const b=await chromium.launch(),p=await b.newPage(),r=await p.evaluate(page);await b.close();
 fs.writeFileSync(R+'/art/drops/drops3.webp',Buffer.from(r.u.split(',')[1],'base64'));
 fs.writeFileSync(R+'/art/drops/meta3.js','/* built by tools/build_drop3.js: [x, y, w, h] of each picture in drops3.webp */\nwindow.DROPART3='+JSON.stringify(r.meta)+';\n')})();
