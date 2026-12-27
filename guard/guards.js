/* 손맛 온라인 · 마을 경비병 (GUARDART)
   마을마다 다른 경비병 그림: 여명(장밋빛 겉옷·말총 투구·둥근 방패), 솔빛(푸른 판금·소나무 문장·연 방패), 바람항(놋쇠 장식 해안 경비), 서리성(흰 털망토 서리 기사), 잿불(검은 쇠와 진홍).
   그림은 모두 이 파일의 코드로 그린 게임 고유 그림이고, 마을·자세(숨쉬기 4장)마다 한 번만 그려 두고 다시 씁니다(폰 부담 없음).
   index.html의 drawNPC 'guard' 자리에서 GUARDART.draw(ctx,n,br)를 부릅니다. 이 파일이 없으면 예전 그림 그대로입니다. */
(function(){
'use strict';
const TAU=Math.PI*2,SC=3,BX=34,BY=118,BW=68,BH=128;/* local box: x -34..34, y -118..10, drawn at 3x */
const LG=(g,x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const RG=(g,x,y,r,st)=>{const q=g.createRadialGradient(x,y,0,x,y,Math.max(.01,r));st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const OL='#1a120c';
/* village looks */
const ST={
  sol:{name:'솔빛',metal:['#dfe3e6','#a9b0b7','#6a7480','#3a424c'],trim:'#d8b24a',cloth:['#2e4a78','#1c3058','#0e1a34'],cape:['#283f68','#14223e'],plume:['#ff8a3a','#c8401a'],helm:'kettle',emblem:'pine',weapon:'spear',shield:'kite',skin:['#f0c49c','#d09a72','#a06c48']},
  dawn:{name:'여명',metal:['#ece2d0','#cdb894','#9a8060','#4e3e2a'],trim:'#f0c050',cloth:['#c8506a','#8e2a48','#4e1428'],cape:['#e8a050','#a85a2a'],plume:null,crest:['#fff0d0','#f0a040'],helm:'crest',emblem:'sun',weapon:'spear',shield:'round',skin:['#f2c8a0','#d4a07a','#a2724e']},
  port:{name:'바람항',metal:['#ddd8ca','#b2aa94','#7a7058','#3e382a'],trim:'#c89a3a',cloth:['#2a8a8a','#1a6066','#0c3438'],cape:null,sash:'#e8e0c8',plume:null,helm:'morion',emblem:'anchor',weapon:'halberd',shield:null,skin:['#e2b088','#c08860','#8a5a38']},
  frost:{name:'서리성',metal:['#eef2f6','#c6d2de','#8a9cb4','#4a5a74'],trim:'#9ec8f0',cloth:['#f4f8fc','#c8d6e6','#8aa0bc'],cape:['#eef2f6','#b8c4d0'],fur:true,plume:null,helm:'winged',emblem:'flake',weapon:'icespear',shield:null,skin:['#f6d4bc','#dcae92','#a87c62']},
  ember:{name:'잿불',metal:['#8a8a90','#4a4a52','#2a2a30','#121216'],trim:'#d87a2a',cloth:['#b02a22','#7a1612','#3e0a08'],cape:['#5a1410','#2a0806'],plume:null,helm:'horned',emblem:'flame',weapon:'glaive',shield:null,skin:['#e0a880','#b87a56','#7a4a2e']}};
let TOWNS=null;/* [{x,y,r,st}] from index.html */
function styleAt(x,y){if(TOWNS){let best=null,bd=1e9;for(const t of TOWNS){const d=Math.hypot(x-t.x,y-t.y)-t.r;if(d<bd){bd=d;best=t}}if(best&&bd<30)return best.st}return'sol'}

function paint(g,s,br){
  const P2=(pts,f,lw)=>{g.beginPath();pts.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=f;g.fill();g.strokeStyle=OL;g.lineWidth=lw||1.1;g.stroke()};
  const M=s.metal,Cl=s.cloth,b=br;g.lineJoin='round';g.lineCap='round';
  /* cape behind */
  if(s.cape){P2([[-10,-46+b],[10,-46+b],[15,-6],[5,-3],[-5,-4],[-15,-6]],LG(g,-15,0,15,0,[s.cape[1],s.cape[0],s.cape[1]]));if(s.fur){g.fillStyle='#ffffff';for(let k=0;k<9;k++){g.beginPath();g.arc(-15+k*3.75,-5.5+(k%2)*.8,1.6,0,TAU);g.fill()}}}
  /* weapon shaft behind the body */
  const wx=13.5;g.strokeStyle=OL;g.lineWidth=3.6;g.beginPath();g.moveTo(wx,4);g.lineTo(wx,-86+b);g.stroke();g.strokeStyle=s.weapon=='icespear'?'#c8d8ea':s.weapon=='glaive'?'#3a2a22':'#6a4426';g.lineWidth=2.2;g.stroke();
  g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=.6;g.beginPath();g.moveTo(wx-.5,2);g.lineTo(wx-.5,-84+b);g.stroke();
  for(const y of[-30,-60])if(s.weapon!='icespear'){g.fillStyle=s.trim;g.fillRect(wx-1.6,y+b,3.2,2)}
  const tip=-86+b;
  if(s.weapon=='spear'){P2([[wx,tip-15],[wx+3.6,tip-4],[wx+1.6,tip+1],[wx-1.6,tip+1],[wx-3.6,tip-4]],LG(g,wx-4,0,wx+4,0,[M[2],M[0],M[1]]),.9);g.strokeStyle='rgba(60,70,80,.6)';g.lineWidth=.5;g.beginPath();g.moveTo(wx,tip-13);g.lineTo(wx,tip);g.stroke();
    g.fillStyle=s.trim;g.fillRect(wx-2.4,tip+1,4.8,2.4);g.fillStyle=s.cloth[0];g.beginPath();g.moveTo(wx-1.5,tip+3.4);g.quadraticCurveTo(wx-7,tip+8,wx-9,tip+16);g.lineTo(wx-4,tip+12);g.lineTo(wx-1,tip+8);g.closePath();g.fill();g.strokeStyle=OL;g.lineWidth=.6;g.stroke()}
  else if(s.weapon=='halberd'){P2([[wx,tip-14],[wx+2,tip-4],[wx-2,tip-4]],LG(g,wx-2,0,wx+2,0,[M[1],M[0],M[2]]),.8);
    P2([[wx+1,tip-3],[wx+10,tip-6],[wx+12,tip+2],[wx+9,tip+8],[wx+1,tip+6]],LG(g,wx,0,wx+12,0,[M[1],M[0],M[2]]),.9);P2([[wx-1,tip-1],[wx-6,tip+1],[wx-1,tip+4]],M[1],.8);g.fillStyle=s.trim;g.fillRect(wx-2,tip+6,4,2.4)}
  else if(s.weapon=='icespear'){P2([[wx,tip-19],[wx+4,tip-6],[wx,tip+1],[wx-4,tip-6]],LG(g,wx-4,tip-19,wx+4,tip,['#ffffff','#a8e0ff','#4a9ad8']),.9);g.fillStyle='rgba(255,255,255,.8)';g.fillRect(wx-1.2,tip-14,1,7);
    P2([[wx-5,tip+1],[wx+5,tip+1],[wx+3,tip+4],[wx-3,tip+4]],s.trim,.7);g.fillStyle='#4a9ad8';g.beginPath();g.moveTo(wx-1,tip+4);g.lineTo(wx-4,tip+14);g.lineTo(wx+1,tip+10);g.closePath();g.fill()}
  else{/* glaive: long curved blade with a hot edge */P2([[wx-1.5,tip+4],[wx-1.5,tip-6],[wx+2,tip-18],[wx+6,tip-8],[wx+2,tip+4]],LG(g,wx-2,0,wx+6,0,[M[1],M[0],M[2]]),.9);g.strokeStyle='#ffb050';g.lineWidth=1.1;g.beginPath();g.moveTo(wx+2.2,tip-16);g.lineTo(wx+5.6,tip-8);g.lineTo(wx+2.2,tip+3);g.stroke();P2([[wx-4,tip+4],[wx+5,tip+4],[wx+4,tip+7],[wx-3,tip+7]],s.trim,.7)}
  /* legs: greaves over dark hose, boots */
  for(const lx of[-5.5,1]){g.fillStyle=LG(g,lx,0,lx+5,0,['#3a2c22','#24180e']);g.beginPath();g.roundRect(lx,-24,4.8,16,1.6);g.fill();g.strokeStyle=OL;g.lineWidth=1;g.stroke();
    P2([[lx-.4,-17],[lx+5.2,-17],[lx+4.8,-6],[lx,-6]],LG(g,lx,0,lx+5,0,[M[1],M[0],M[2]]),.8);g.fillStyle=M[0];g.beginPath();g.ellipse(lx+2.4,-17.5,3.2,2,0,0,TAU);g.fill();g.stroke();
    P2([[lx-1,-6],[lx+5.6,-6],[lx+6.4,0],[lx-1.4,0]],LG(g,0,-6,0,0,['#4a3020','#1e120a']),.8)}
  /* skirt of mail and tabard */
  g.fillStyle=M[2];for(let r=0;r<3;r++)for(let c=0;c<7;c++){g.beginPath();g.arc(-7.5+c*2.5+(r%2)*1.2,-26+r*1.8,1.3,0,Math.PI);g.fill()}
  P2([[-10,-44+b],[10,-44+b],[11,-23],[-11,-23]],LG(g,-10,0,10,0,[M[2],M[1],M[3]]));/* mail under the plate */
  /* breastplate */
  P2([[-9.5,-46+b],[9.5,-46+b],[10,-34+b],[7,-27+b],[-7,-27+b],[-10,-34+b]],LG(g,-10,-46+b,10,-27+b,[M[0],M[1],M[2],M[3]]));
  g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=.8;g.beginPath();g.moveTo(-5,-44+b);g.quadraticCurveTo(-7,-37+b,-4.5,-30+b);g.stroke();g.strokeStyle='rgba(0,0,0,.35)';g.beginPath();g.moveTo(0,-45+b);g.lineTo(0,-28+b);g.stroke();
  /* tabard over the plate's lower half */
  P2([[-6.5,-36+b],[6.5,-36+b],[7.5,-12],[0,-9],[-7.5,-12]],LG(g,-7,0,7,0,[Cl[0],Cl[1],Cl[2]]));g.strokeStyle=s.trim;g.lineWidth=.9;g.beginPath();g.moveTo(-6,-35+b);g.lineTo(-7,-12.4);g.lineTo(0,-9.6);g.lineTo(7,-12.4);g.lineTo(6,-35+b);g.stroke();
  /* emblem */
  const ey=-27+b;g.save();g.translate(0,ey);
  if(s.emblem=='sun'){g.fillStyle=s.trim;g.beginPath();g.arc(0,1.5,3,Math.PI,0);g.fill();g.strokeStyle=s.trim;g.lineWidth=.8;for(let k=0;k<7;k++){const a=Math.PI+k/6*Math.PI;g.beginPath();g.moveTo(Math.cos(a)*4,1.5+Math.sin(a)*4);g.lineTo(Math.cos(a)*6.2,1.5+Math.sin(a)*6.2);g.stroke()}g.fillRect(-5,1.8,10,.8)}
  else if(s.emblem=='pine'){g.fillStyle=s.trim;for(let k=0;k<3;k++){g.beginPath();g.moveTo(0,-5.5+k*2.6);g.lineTo(3+k*.9,-1.5+k*2.6);g.lineTo(-3-k*.9,-1.5+k*2.6);g.closePath();g.fill()}g.fillRect(-.7,4,1.4,2.2)}
  else if(s.emblem=='anchor'){g.strokeStyle=s.trim;g.lineWidth=1.2;g.beginPath();g.arc(0,-3.5,1.4,0,TAU);g.moveTo(0,-2);g.lineTo(0,5);g.moveTo(-3,-.5);g.lineTo(3,-.5);g.moveTo(-4,2.6);g.quadraticCurveTo(0,7.5,4,2.6);g.stroke()}
  else if(s.emblem=='flake'){g.strokeStyle='#4a86c8';g.lineWidth=1;for(let k=0;k<3;k++){const a=k/3*Math.PI+Math.PI/2;g.beginPath();g.moveTo(-Math.cos(a)*5,-Math.sin(a)*5);g.lineTo(Math.cos(a)*5,Math.sin(a)*5);g.stroke()}g.fillStyle='#4a86c8';g.beginPath();g.arc(0,0,1.3,0,TAU);g.fill()}
  else{g.fillStyle=LG(g,0,-6,0,5,['#ffd070','#ff7a2a','#c03a1a']);g.beginPath();g.moveTo(0,-6);g.quadraticCurveTo(4.5,-1,3,3);g.quadraticCurveTo(1,5.5,0,5);g.quadraticCurveTo(-1,5.5,-3,3);g.quadraticCurveTo(-4.5,-1,0,-6);g.fill()}
  g.restore();
  /* belt */
  g.fillStyle=s.sash||'#3a2414';g.fillRect(-9.5,-27.5+b,19,2.6);g.strokeStyle=OL;g.lineWidth=.7;g.strokeRect(-9.5,-27.5+b,19,2.6);g.fillStyle=s.trim;g.fillRect(-1.8,-28+b,3.6,3.4);
  /* shield on the left arm */
  if(s.shield=='kite'){P2([[-19,-44+b],[-9,-44+b],[-9,-30+b],[-14,-18+b],[-19,-30+b]],LG(g,-19,0,-9,0,[Cl[0],Cl[1],Cl[2]]),1.1);g.strokeStyle=M[1];g.lineWidth=1.3;g.beginPath();g.moveTo(-18.4,-43.4+b);g.lineTo(-9.6,-43.4+b);g.lineTo(-9.6,-30.2+b);g.lineTo(-14,-19.4+b);g.lineTo(-18.4,-30.2+b);g.closePath();g.stroke();
    g.fillStyle=s.trim;g.beginPath();g.arc(-14,-35+b,2.4,Math.PI,0);g.fill();g.fillRect(-16.6,-34.8+b,5.2,.7)}
  else if(s.shield=='round'){const cx=-14,cy=-33+b;g.fillStyle=RG(g,cx-2,cy-3,9,[Cl[0],Cl[1],Cl[2]]);g.beginPath();g.arc(cx,cy,7.5,0,TAU);g.fill();g.strokeStyle=OL;g.lineWidth=1.1;g.stroke();g.strokeStyle=s.trim;g.lineWidth=1.4;g.beginPath();g.arc(cx,cy,6.4,0,TAU);g.stroke();
    g.fillStyle=RG(g,cx-1,cy-1,3,[M[0],M[1],M[2]]);g.beginPath();g.arc(cx,cy,2.4,0,TAU);g.fill();g.strokeStyle=OL;g.lineWidth=.6;g.stroke();g.strokeStyle=s.trim;g.lineWidth=.8;for(let k=0;k<8;k++){const a=k/8*TAU;g.beginPath();g.moveTo(cx+Math.cos(a)*3.2,cy+Math.sin(a)*3.2);g.lineTo(cx+Math.cos(a)*5.4,cy+Math.sin(a)*5.4);g.stroke()}}
  else{/* bare left arm with vambrace */g.strokeStyle=OL;g.lineWidth=7;g.beginPath();g.moveTo(-10.5,-43+b);g.lineTo(-12,-26+b);g.stroke();g.strokeStyle=M[2];g.lineWidth=5;g.stroke();g.strokeStyle=M[0];g.lineWidth=1.4;g.beginPath();g.moveTo(-11.6,-36+b);g.lineTo(-12.3,-28+b);g.stroke();g.fillStyle=LG(g,0,-27+b,0,-22+b,['#5a4030','#2a1c12']);g.beginPath();g.arc(-12,-24.5+b,2.6,0,TAU);g.fill();g.strokeStyle=OL;g.lineWidth=.9;g.stroke()}
  /* right arm reaching to the shaft */
  g.strokeStyle=OL;g.lineWidth=7;g.beginPath();g.moveTo(10.5,-43+b);g.quadraticCurveTo(13,-36+b,wx-.5,-31+b);g.stroke();g.strokeStyle=M[2];g.lineWidth=5;g.stroke();g.strokeStyle=M[0];g.lineWidth=1.3;g.beginPath();g.moveTo(11.5,-40+b);g.lineTo(12.6,-34+b);g.stroke();
  g.fillStyle=LG(g,0,-34+b,0,-28+b,['#5a4030','#2a1c12']);g.beginPath();g.arc(wx,-31+b,2.8,0,TAU);g.fill();g.strokeStyle=OL;g.lineWidth=.9;g.stroke();
  /* pauldrons */
  for(const sx of[-1,1]){const x=sx*10;g.fillStyle=LG(g,x-5,-50+b,x+5,-41+b,[M[0],M[1],M[3]]);g.beginPath();g.ellipse(x,-45+b,5.6,4.2,sx*.2,Math.PI*.95,Math.PI*2.05);g.closePath();g.fill();g.strokeStyle=OL;g.lineWidth=1;g.stroke();g.strokeStyle=s.trim;g.lineWidth=.8;g.beginPath();g.ellipse(x,-44.6+b,4.6,3.2,sx*.2,Math.PI*1.05,Math.PI*1.95);g.stroke()}
  if(s.fur){g.fillStyle='#fbfbf8';for(let k=0;k<8;k++){g.beginPath();g.arc(-10+k*2.85,-47+b+(k%2)*1.2,2.4,0,TAU);g.fill()}g.strokeStyle='rgba(150,160,175,.6)';g.lineWidth=.5;for(let k=0;k<8;k++){g.beginPath();g.arc(-10+k*2.85,-47+b+(k%2)*1.2,2.4,.2,1.4);g.stroke()}}
  /* gorget and head */
  P2([[-4.2,-49+b],[4.2,-49+b],[5,-46+b],[-5,-46+b]],LG(g,-5,0,5,0,[M[1],M[0],M[2]]),.8);
  const hy=-54.5+b;g.fillStyle=RG(g,-1.5,hy-2,7,s.skin);g.beginPath();g.ellipse(0,hy,5.2,5.8,0,0,TAU);g.fill();g.strokeStyle=OL;g.lineWidth=1.1;g.stroke();
  for(const ex of[-2,2]){g.fillStyle='#fff';g.beginPath();g.arc(ex,hy-.3,1,0,TAU);g.fill();g.fillStyle='#1b120c';g.beginPath();g.arc(ex,hy-.2,.6,0,TAU);g.fill()}
  g.strokeStyle='#3a2a1a';g.lineWidth=.9;g.beginPath();g.moveTo(-3.2,hy-1.9);g.lineTo(-1,hy-1.5);g.moveTo(3.2,hy-1.9);g.lineTo(1,hy-1.5);g.stroke();g.strokeStyle='rgba(90,50,30,.6)';g.lineWidth=.6;g.beginPath();g.moveTo(-1.3,hy+3);g.lineTo(1.3,hy+3);g.stroke();
  /* helmets */
  const hm=LG(g,-7,hy-10,7,hy,[M[0],M[1],M[2]]);
  if(s.helm=='kettle'){P2([[-6.4,hy-1],[-6,hy-8],[-3,hy-11.5],[3,hy-11.5],[6,hy-8],[6.4,hy-1],[5,hy-2.6],[5,hy-5],[-5,hy-5],[-5,hy-2.6]],hm);P2([[-9.5,hy-4.5],[9.5,hy-4.5],[8,hy-2.8],[-8,hy-2.8]],LG(g,-9,0,9,0,[M[1],M[0],M[2]]),.8);
    g.strokeStyle=s.trim;g.lineWidth=.9;g.beginPath();g.moveTo(0,hy-11.4);g.lineTo(0,hy-5);g.stroke();
    g.fillStyle=LG(g,0,hy-20,0,hy-10,[s.plume[0],s.plume[1]]);g.beginPath();g.moveTo(-.5,hy-11);g.quadraticCurveTo(1,hy-21,9,hy-19);g.quadraticCurveTo(5,hy-17,3,hy-11);g.closePath();g.fill();g.strokeStyle=OL;g.lineWidth=.8;g.stroke()}
  else if(s.helm=='crest'){P2([[-6.4,hy+1.5],[-6.6,hy-7],[-3,hy-11.5],[3,hy-11.5],[6.6,hy-7],[6.4,hy+1.5],[4.4,hy+1],[4.2,hy-3.4],[-4.2,hy-3.4],[-4.4,hy+1]],hm);g.strokeStyle=s.trim;g.lineWidth=.9;g.beginPath();g.moveTo(-6.4,hy-5.2);g.quadraticCurveTo(0,hy-6.6,6.4,hy-5.2);g.stroke();
    g.fillStyle=LG(g,-8,hy-18,8,hy-8,[s.crest[0],s.crest[1]]);g.beginPath();g.moveTo(-3.5,hy-11);g.quadraticCurveTo(-2,hy-18,4,hy-17);g.quadraticCurveTo(10,hy-16,11,hy-8);g.quadraticCurveTo(7,hy-12,3.5,hy-11);g.closePath();g.fill();g.strokeStyle=OL;g.lineWidth=.8;g.stroke();g.fillStyle=s.trim;g.beginPath();g.arc(0,hy-11.6,1.2,0,TAU);g.fill()}
  else if(s.helm=='morion'){P2([[-11,hy-4],[-7,hy-7],[-5,hy-12],[0,hy-17],[5,hy-12],[7,hy-7],[11,hy-4],[8,hy-5.2],[0,hy-6.4],[-8,hy-5.2]],hm);g.strokeStyle=s.trim;g.lineWidth=1;g.beginPath();g.moveTo(-5,hy-12);g.lineTo(0,hy-17);g.lineTo(5,hy-12);g.stroke();
    g.fillStyle=s.trim;for(const x of[-4,0,4]){g.beginPath();g.arc(x,hy-7.4,.8,0,TAU);g.fill()}}
  else if(s.helm=='winged'){P2([[-6,hy-1],[-6,hy-8],[0,hy-12.5],[6,hy-8],[6,hy-1],[4.8,hy-3],[1.2,hy-3.4],[1.2,hy+1.4],[-1.2,hy+1.4],[-1.2,hy-3.4],[-4.8,hy-3]],hm);
    for(const sx of[-1,1]){g.fillStyle=LG(g,sx*6,0,sx*16,0,['#ffffff','#c8d8ea']);g.beginPath();g.moveTo(sx*5.6,hy-6);for(let k=0;k<3;k++){g.lineTo(sx*(10+k*2.6),hy-9-k*4);g.lineTo(sx*(8.2+k*1.8),hy-7-k*3.2)}g.lineTo(sx*5.8,hy-9.5);g.closePath();g.fill();g.strokeStyle='#6a7a90';g.lineWidth=.7;g.stroke()}
    g.fillStyle='#9ec8f0';g.beginPath();g.moveTo(0,hy-11.6);g.lineTo(1.4,hy-9.6);g.lineTo(0,hy-7.8);g.lineTo(-1.4,hy-9.6);g.fill()}
  else{/* horned great-helm with a T slit, face hidden */P2([[-6.6,hy+3],[-6.8,hy-7],[-3.6,hy-11.5],[3.6,hy-11.5],[6.8,hy-7],[6.6,hy+3],[0,hy+4.6]],hm);g.fillStyle='#ff8a3a';g.fillRect(-4.6,hy-3.2,9.2,1.2);g.fillRect(-.6,hy-3.2,1.2,5.4);g.fillStyle='rgba(255,140,60,.35)';g.fillRect(-5.5,hy-4,11,3);
    for(const sx of[-1,1]){g.fillStyle=LG(g,sx*6,hy-14,sx*13,hy-20,['#e8dcc0','#8a7a60']);g.beginPath();g.moveTo(sx*5.6,hy-8);g.quadraticCurveTo(sx*12,hy-9,sx*12.5,hy-19);g.quadraticCurveTo(sx*9.5,hy-12.5,sx*4.6,hy-10.4);g.closePath();g.fill();g.strokeStyle=OL;g.lineWidth=.8;g.stroke()}
    g.strokeStyle=s.trim;g.lineWidth=.8;g.beginPath();g.moveTo(-6.6,hy-6.5);g.lineTo(6.6,hy-6.5);g.stroke()}
}
const cache={};
function sprite(st,f){const kk=st+f;if(cache[kk])return cache[kk];const c=document.createElement('canvas');c.width=BW*SC;c.height=BH*SC;const g=c.getContext('2d');g.scale(SC,SC);g.translate(BX,BY);paint(g,ST[st],Math.sin(f/4*TAU)*.6);/* b331: worn steel and lived-in cloth: grain, a duller palette, light falling from helm to boots, grime at the feet */if(window.WEATHERCV)WEATHERCV(c,{grain:.07,desat:.2,foot:.25,footH:.14,fall:.14});return cache[kk]=c}
/* ctx is already at the guard's feet and scaled like the painted NPCs (0.66) */
const PAINTED=['sol','dawn','port','frost','ember'];
/* the white-furred frost guard gets a thin dark edge once, so the silhouette holds on bright snow; the colours inside stay as painted */
function rimmed(p){if(p.rim)return p.rim;const c=document.createElement('canvas');c.width=p.c.width;c.height=p.c.height;const g=c.getContext('2d');
  for(const[dx,dy]of[[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1]])g.drawImage(p.c,dx,dy);g.globalCompositeOperation='source-in';g.fillStyle='rgba(34,40,56,.6)';g.fillRect(0,0,c.width,c.height);
  g.globalCompositeOperation='source-over';g.drawImage(p.c,0,0);return p.rim={c,w:p.w,h:p.h,fx:p.fx,fy:p.fy}}
function draw(ctx,n,br,time){const st=n.gst||(n.gst=styleAt(n.x,n.y));
  /* b409: painted guards in the heroes' style (art/field/guard.webp, one per town); a slow breath instead of the 4 drawn poses */
  const PG=window.FIELDART&&FIELDART.n('guard')?FIELDART.cells.guard:null;
  if(PG){const p0=PG[Math.max(0,PAINTED.indexOf(st))],p=st=='frost'?rimmed(p0):p0,k=1.5,b=1+.008*Math.sin((time||0)*1.7+n.x*3);ctx.save();if((n.face||1)>0)ctx.scale(-1,1);ctx.scale(1,b);ctx.drawImage(p.c,-p.fx*k,-p.fy*k,p.w*k,p.h*k);ctx.restore();return true}
  const f=((((time||0)*2+n.x)%4)+4)%4|0,c=sprite(st,f);ctx.save();if((n.face||1)<0)ctx.scale(-1,1);ctx.drawImage(c,-BX,-BY,BW,BH);ctx.restore();return true}
/* b650: use the same painted guard atlas at its original rendered scale, through the common NPC light/shadow path. */
const LOOK650=new WeakMap();
function getPainted(n){const PG=window.FIELDART&&FIELDART.n('guard')?FIELDART.cells.guard:null;if(!PG)return null;
  const st=n.gst||(n.gst=styleAt(n.x,n.y)),p0=PG[Math.max(0,PAINTED.indexOf(st))];if(!p0)return null;const p=st==='frost'?rimmed(p0):p0;
  let A=LOOK650.get(p);if(!A){const k=.66*1.5;A={c:p.c,w:p.w*k,h:p.h*k,fx:p.fx*k,fy:p.fy*k,guard:true};LOOK650.set(p,A)}return A;
}
window.GUARDART={draw,getPainted,styleAt,setTowns:t=>{TOWNS=t},styles:Object.keys(ST),sprite};
})();
