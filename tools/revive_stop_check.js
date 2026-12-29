/* 쓰러질 때 하던 이동과 공격이 부활한 뒤 저절로 이어지지 않는지 (B-314). 실행: node tools/revive_stop_check.js [e12]
   세 직업의 기술 26가지를 쓴 직후부터 12걸음 뒤까지 다섯 시점에 쓰러뜨리고, 1초 뒤 부활 버튼(wait)과 곧바로 부활(enter)을 봄.
   near는 끊긴 타격이 살아 있으면 맞도록 몬스터를 부활 자리 옆에 일부러 세운 것. 가짜 서버만 쓰고 바깥 연결은 막음.
   INDEX=다른 index.html 로 고치기 전 파일을, ASSET=폴더 로 다른 판의 부속 파일을 볼 수 있음. ROWS=파일 이면 한 줄씩 남김 */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),IDX=process.env.INDEX||path.join(ROOT,'index.html'),ASSET=process.env.ASSET||ROOT,E12=process.argv[2]=='e12',base='http://localhost:34998';
const rng=s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
(async()=>{const b=await chromium.launch({args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const out=[],errs=[];
await Promise.all(['knight','elf','mage'].map(async cls=>{
 const c=await b.newContext({viewport:{width:1000,height:700},serviceWorkers:'block'});await c.addInitScript(rng,1);
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();const f=decodeURIComponent(u.pathname).slice(1);
  const file=f==='index.html'?IDX:[ASSET,ROOT].map(d=>path.join(d,f)).find(x=>fs.existsSync(x)&&fs.statSync(x).isFile());return file?r.fulfill({path:file}):r.fulfill({status:404,body:''})});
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
  for(const sk of S)for(const mode of ['wait','enter'])for(const k of [0,1,3,6,12])for(const where of ['far','near'])for(const tgt of sk=='sk:dash'?[0,1]:[1])run(sk,tgt,k,mode,where);
  return rows},cls);
 out.push(...rows);errs.push(...err);await c.close()}));
await b.close();if(process.env.ROWS)fs.writeFileSync(process.env.ROWS,out.map(r=>JSON.stringify(r)).join('\n')+'\n');
const T=[['기술 진행이 남음',r=>r.busyRev],['저절로 움직임',r=>r.moved>1e-6],['저절로 피해를 줌',r=>r.dmgAfter>0],['화살이나 마법이 새로 나감',r=>r.shotsAfter],['공격 자세가 새로 나옴',r=>r.poseAfter]];let ng=0;
for(const[t,f]of T){const L=out.filter(f);if(L.length)ng++;console.log(L.length?'NG  ':'ok  ',t,L.length+'/'+out.length,[...new Set(L.map(r=>r.cls+' '+r.sk))].join(', '))}
if(errs.length)ng++;console.log(errs.length?'NG  ':'ok  ','페이지 오류',errs.length,[...new Set(errs)].slice(0,3).join(' | '));process.exit(ng||!out.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
