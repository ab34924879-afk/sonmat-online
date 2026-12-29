/* 살아 있을 때의 기술 104조건을 4초씩 한 걸음마다 적음 (자리, 방향, MP, 피해, 재사용 대기) + 사망 비용. 실행: node tools/live_trace.js <index.html> <이름> > 기록.jsonl. 두 파일의 기록을 견줌: node tools/live_trace.js diff A.jsonl B.jsonl */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [IDX,LABEL]=process.argv.slice(2),E12=0,ROOT=path.join(__dirname,'..'),ASSET=ROOT,base='http://localhost:34998';
if(IDX=='diff'){const R=f=>new Map(fs.readFileSync(f,'utf8').trim().split('\n').map(l=>JSON.parse(l)).map(r=>[[r.cls,r.sk,r.tgt,r.wall].join(' '),r])),A=R(process.argv[3]),B=R(process.argv[4]);let n=0,d=[];for(const[k,a]of A){if('jump'in a)continue;n++;if(!B.has(k)||B.get(k).trace!==a.trace)d.push(k)}console.log(n+'조건 가운데 다른 것 '+d.length,d.slice(0,9));process.exit(d.length||A.size!=B.size?1:0)}
const rng=s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
(async()=>{const b=await chromium.launch({args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const out=[];
await Promise.all(['knight','elf','mage'].map(async cls=>{
 const c=await b.newContext({viewport:{width:1000,height:700},serviceWorkers:'block'});await c.addInitScript(rng,1);
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();const f=decodeURIComponent(u.pathname).slice(1);
  const file=f==='index.html'?IDX:[ASSET,ROOT].map(d=>path.join(d,f)).find(x=>fs.existsSync(x)&&fs.statSync(x).isFile());if(f==='index.html')return r.fulfill({contentType:'text/html',body:fs.readFileSync(IDX,'utf8').replace('const R=rng(20261213);','let R=rng(20261213);')});return file?r.fulfill({path:file}):r.fulfill({status:404,body:''})});
 const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
 await p.goto(`${base}/qa/play.html?cls=${cls}&g=m&lv=39&enh=3&gfx=0&drsmin=1&tod=day${E12?'&space=e12':''}`,{waitUntil:'load'});
 await p.waitForFunction(()=>document.body?.dataset.qa==='ready',null,{timeout:90000});
 const rows=await p.evaluate(async cls=>{
  window.requestAnimationFrame=()=>0;const G=QA.G,P=G.P,q=window.__qa,step=q('dt=>update(dt)'),dt=1/30;
  // 가짜 시계: 게임 시간과 타이머를 함께 진행
  let T=0,tq=[],tid=1e6;const pump=()=>{T+=dt*1000;for(;;){tq.sort((a,b)=>a.t-b.t);if(!tq.length||tq[0].t>T)break;const e=tq.shift();e.f()}};
  window.setTimeout=(f,ms,...a)=>{tq.push({t:T+(ms||0),f:()=>f(...a),id:++tid});return tid};window.clearTimeout=id=>{tq=tq.filter(e=>e.id!==id)};
  const fx=q("(d)=>{for(let i=skfx.length-1;i>=0;i--){const f=skfx[i];if(f.k!='farrow'||f.done)continue;f.t+=d;if(f.t+d>f.life){f.done=1;if(!f.m.dead)hit(f.m,f.mult,SPDICE.farrow)}}}");// 불화살은 그리기에서 맞음
  const tick=()=>{step(dt);pump();fx(dt)};
  const kill=q("()=>{const m={...mobs[0],x:P.x+1,y:P.y,t:{...MT.orc,lv:39,str:60}};for(let i=0;i<400&&!P.dead;i++){P.hp=1;hurt(m,9,0,1)}}");
  q("P.learn.push(...Object.keys(SKSHOP),'m:sk40','sk:guard','sk:bash','sk:pull','sk:aim','sk:evade','sk:back','sk:frost','sk:blink')");
  const BR={knight:['kl','kd'],elf:['el','ed'],mage:['ml','md']}[cls];
  const S={knight:['sk:dash','sk:whirl','sk:main','sk:atk','sk:bash','sk:pull','sk:kl2','sk:kd1','sk:guard'],elf:['sk:back','sk:aim','sk:evade','sk:main','sk:atk','sk:rain','sk:el1','sk:ed1'],mage:['sk:blink','sk:frost','sk:main','sk:atk','sk:farrow','sk:thunder','sk:brain','sk:ml2','sk:md1']}[cls];
  const spot={x:308.2,y:308.1},rows=[];
  const busy=q("()=>DASH.busy()||KN.busy()||!!(window.SK40&&SK40.busy())");
  const run=(sk,tgt,k,mode,where)=>{
   tq=[];G.stop();QA.clear();P.dead=false;document.getElementById('deadOv').hidden=true;q("mobs.length=0;eproj.length=0;proj.length=0;TELE.length=0;drops.length=0;skfx.length=0;BLOWQ.length=0;atkNext=null");
   for(let i=0;i<40;i++)tick();if(busy())throw Error('busy '+sk);
   if(/^sk:[kem][ld]/.test(sk)){P.learn=P.learn.filter(z=>!z.startsWith('j2:'));P.learn.push('j2:'+sk.slice(3,5))}
   const o=where=='near'?{x:312.2,y:308.1}:{x:334,y:344};G.place(o.x,o.y);P.hp=G.maxHp();P.mp=999;P.cds={};P.atkCd=P.skCd=0;P.swingT=P.shotT=0;P.buffs.length=0;P.dot=null;P.fx=1;P.fy=.5;
   const m=G.mk('orc',o.x+(where=='near'?-3:sk=='sk:dash'||cls!='knight'?4:1.1),o.y);m.hp=1e7;m.t={...m.t,hp:1e7,spd:0,atk:[0,0]};m.cd=1e9;
   if(where=='near'){m.x=spot.x+1.2;m.y=spot.y}const m0=[m.x,m.y];q('m=>{target=m}')(tgt?m:null);
   const mp0=P.mp;P.mp=q('maxMp()')+200;const mpA=P.mp;q('k=>SKL[k]().use()')(sk);const fired=P.mp<mpA||busy()||P.atkCd>0;
   for(let i=0;i<k;i++){tick();m.x=m0[0];m.y=m0[1]}
   const x0=P.x,h1=m.hp;let xp=P.xp;
   if(mode!='alive'){kill();if(!P.dead)throw Error('alive');
    if(mode=='wait')for(let i=0;i<30;i++)tick();
    const hp=m.hp;
    if(mode=='wait')document.getElementById('revBtn').click();else{const d=document.body.classList.contains('dock');document.body.classList.remove('dock');document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true}));if(d)document.body.classList.add('dock')}
    if(P.dead)throw Error('dead')}
   m.x=m0[0];m.y=m0[1];const s=[P.x,P.y],h2=m.hp,b2=busy();let mv=0,shots=0,sw=0,last=[P.x,P.y],pr0=q('proj.length'),jump=0;
   const w0=P.swingT,seen=new Set(q('proj'));
   for(let i=0;i<100;i++){const sw0=P.swingT+P.shotT;tick();m.x=m0[0];m.y=m0[1];mv=Math.max(mv,Math.hypot(P.x-s[0],P.y-s[1]));for(const z of q('proj'))if(!seen.has(z)){seen.add(z);shots++}if(P.swingT+P.shotT>sw0+1e-6)sw++}
   rows.push({cls,sk,tgt:+tgt,k,mode,where,fired,busyRev:+b2,moved:+mv.toFixed(3),dmgAfter:h2-m.hp,shotsAfter:shots,poseAfter:sw,projAtRev:pr0,overlayAgain:mode=='alive'?0:+!document.getElementById('deadOv').hidden})};

  // 살아 있을 때: 자리, 방향, 피해, MP, 재사용 대기를 한 걸음씩 기록
  let sd=7;const reseed=()=>{sd=7;q("f=>{R=f}")(()=>{sd=(sd*16807)%2147483647;return sd/2147483647})};
  const live=(sk,tgt,wall)=>{reseed();let z=11;Math.random=()=>{z=(z*16807)%2147483647;return z/2147483647};tq=[];G.stop();QA.clear();P.dead=false;q("mobs.length=0;eproj.length=0;proj.length=0;TELE.length=0;drops.length=0;skfx.length=0;atkNext=null");
   for(let i=0;i<60;i++)tick();if(/^sk:[kem][ld]/.test(sk)){P.learn=P.learn.filter(z=>!z.startsWith('j2:'));P.learn.push('j2:'+sk.slice(3,5))}
   G.place(wall?313.5:334,wall?308.1:344);P.hp=G.maxHp();P.mp=q('maxMp()');P.rgH=P.rgM=0;P.cds={};P.atkCd=P.skCd=0;P.swingT=P.shotT=0;P.combo=0;P.lastAtk=-99;P.buffs.length=0;P.dot=null;P.fx=1;P.fy=.5;P.lean=0;P.last=0;
   const m=G.mk('orc',P.x+(sk=='sk:dash'||cls!='knight'?4:1.1),P.y);m.hp=1e7;m.t={...m.t,hp:1e7,spd:0,atk:[0,0]};m.cd=1e9;m.ph=0;const m0=[m.x,m.y];q('m=>{target=m}')(tgt?m:null);reseed();z=11;
   const a=[P.x,P.y];q('k=>SKL[k]().use()')(sk);let tr='';const n=v=>(+v).toFixed(6);
   for(let i=0;i<120;i++){tick();tr+=[P.x,P.y,P.fx,P.fy,P.mp,m.x,m.y,m.hp,P.atkCd,P.skCd,P.cds[sk]||0,P.swingT,P.shotT].map(n).join()+';'}
   return{cls,sk,tgt,wall,trace:tr,moved:+Math.hypot(P.x-a[0],P.y-a[1]).toFixed(4),dmg:1e7-m.hp,mp:+(q('maxMp()')-P.mp).toFixed(3),cd:+(P.cds[sk]||0).toFixed(3)}};
  for(const sk of S)for(const tgt of [1,0])for(const wall of [0,1])rows.push(live(sk,tgt,wall));
  // 부활 비용: 경험치, HP, MP, 돌격 재사용 대기, 귀환 중 사망
  for(const lv of [12,25,35]){tq=[];QA.clear();G.stop();G.place(334,344);P.lv=lv;P.xp=1000;P.hp=G.maxHp();P.mp=44;P.cds={'sk:dash':4.2};kill();for(let i=0;i<30;i++)tick();const dcd=P.cds['sk:dash'];document.getElementById('revBtn').click();rows.push({cls,sk:'비용'+lv,trace:[P.xp,P.hp,P.mp,dcd,P.x,P.y].join()})}
  P.lv=39;tq=[];G.place(334,344);P.hp=G.maxHp();q('(x,y)=>teleportTo(x,y,"#a070ff",0)')(360.5,344.5);for(let i=0;i<6;i++)tick();kill();for(let i=0;i<30;i++)tick();document.getElementById('revBtn').click();const w0=[P.x,P.y];let w=0;for(let i=0;i<150;i++){tick();w=Math.max(w,Math.hypot(P.x-w0[0],P.y-w0[1]))}rows.push({cls,sk:'귀환중사망',trace:'',jump:+w.toFixed(2)});
  return rows},cls);
 out.push(...rows.map(r=>({v:LABEL,...r})));if(err.length)console.error(cls,'ERR',[...new Set(err)]);await c.close()}));
await b.close();for(const r of out)console.log(JSON.stringify(r))})().catch(e=>{console.error(e);process.exit(1)});
