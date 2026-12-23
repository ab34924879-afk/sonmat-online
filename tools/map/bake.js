// 1) 게임 화면을 조각으로 찍기: node tools/map/bake.js <작업폴더>/tiles 0 0 21 21 [일꾼번호 일꾼수]
// usage: node bake.js outdir x0 y0 x1 y1 [worker nworkers]  (world px in 2048x1024 tiles)
const h=require('./harness.js'),fs=require('fs');const [,,out,TX0,TY0,TX1,TY1,wk=0,nw=1]=process.argv;fs.mkdirSync(out,{recursive:true});
const patch=t=>{t=h.rep(t,'camX=camFX;camY=camFY;CLP=','camX=camFX;camY=camFY;if(window.__cam){camX=__cam[0];camY=__cam[1];gJump=1}CLP=');
 t=h.rep(t,'  list.sort((a,b)=>a.d-b.d);\n  const[PX,PY]=isoP();','  if(window.__cam){const L=list.filter(e=>e.k==0||e.k==9||e.k==10||(e.k!==1&&e.k!==2&&e.k!==3&&e.k!==4&&e.k!==6&&e.k!==7&&e.k!==8));list.length=0;list.push(...L)}\n  list.sort((a,b)=>a.d-b.d);\n  const[PX,PY]=isoP();');
 t=h.rep(t,'  // cloud shadows drifting over the land\n','  if(window.__cam)return;\n  // cloud shadows drifting over the land\n');return t};
(async()=>{const s=await h.serve(patch),b=await h.launch(),p=await h.open(b,s);
await p.waitForFunction("__EV(\"GINIT&&GTX.n>=8&&FIELDART.ready&&WATERFX.ready&&SEAFX.ready\")",null,{timeout:60000,polling:500});await p.waitForTimeout(2500);
await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
await p.ev(`GS=1;for(const t of GCK.values())t.c.width=0;GCK.clear();GJOB=null;P.x=P.y=-500;LQ=0;frameDt=.016;NK=0;1`);
for(const w of '9_14 9_13 10_14 15_9 14_9 14_12 15_13 15_12 13_14 17_10 18_10 16_7 13_7 6_9 9_3 10_9 9_9 16_12 18_11 11_14 5_9'.split(' ')){const[a,b]=w.split('_').map(Number);await p.evaluate(([x,y])=>{window.__cam=[x,y];__EV("(()=>{const o=[W,H,ZM,DPR];W=2048;H=1024;ZM=1;DPR=1;const m=gMake;draw();[W,H,ZM,DPR]=o})()")},[a*2048-21120,b*1024])}await p.waitForTimeout(8000);
const T0=Date.now();let n=0,k=0;for(let ty=+TY0;ty<+TY1;ty++)for(let tx=+TX0;tx<+TX1;tx++){
 const cx=(tx+.5)*2048-21120,cy=(ty+.5)*1024;if(Math.abs(cx)/21120+Math.abs(cy-10560)/10560>1.12)continue;if(k++%+nw!=+wk)continue;const f=`${out}/${tx}_${ty}.png`;if(fs.existsSync(f))continue;
 const u=await p.evaluate(([x,y])=>{window.__cam=[x,y];return __EV("(()=>{const o=[W,H,ZM,DPR,cv.width,cv.height];W=2048;H=1024;ZM=1;DPR=1;if(cv.width!=2048||cv.height!=1024){cv.width=2048;cv.height=1024}time=100;draw();const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cv,0,0,1024,512);[W,H,ZM,DPR]=o;return c.toDataURL('image/png')})()")},[tx*2048-21120,ty*1024]);
 fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));n++}
console.log(n,'tiles',(Date.now()-T0)/1000,'s',p.errs);await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)})
