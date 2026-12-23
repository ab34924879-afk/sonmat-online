// 실제 게임을 멈춘 시계로 돌려 스킬 장면을 찍음. 사용: SK=main,dash BOW=bw_gale STAFF=st_aurora node shoot.js <게임폴더> <포트> <knight|kl|kd|elf|el|ed|mage|ml|md> <저장폴더>
// 가짜 서버 mock.js는 프로젝트 파일의 stability-test에 있음 (MOCK으로 경로 변경). 진짜 서버에는 접속하지 않음
// ROOT PORT CFG OUT [night]
const [,,ROOT,PORT,CFG,OUT]=process.argv,fs=require('fs');
const M=require(process.env.MOCK||'/mnt/project-files/stability-test/mock.js');const {chromium}=require('playwright');
const base=['sk:rain','sk:gale','sk:sight','sk:edge','sk:thunder','sk:brain','sk:farrow','sk:heal','sk:heal2','sk:dawn','sk:whirl','sk:star'];
const eqs={knight:{w:'w_rune+3',a:'a_valor',h:'h_valor',g:'g_valor',b:'b_valor',sh:'sh_kite'},elf:{w:'BOW',a:'a_gale',h:'h_gale',g:'g_gale',b:'b_gale'},mage:{w:'STAFF',a:'a_aurora',h:'h_aurora',g:'g_aurora',b:'b_aurora'}};
const C={knight:['knight','m','',['main','dash','whirl','dawn']],kl:['knight','m','kl',['kl1','kl2']],kd:['knight','f','kd',['kd1','kd2']],
elf:['elf','f','',['main','gale','sight','rain','edge']],el:['elf','m','el',['el1','el2']],ed:['elf','f','ed',['ed1','ed2']],
mage:['mage','f','',['main','farrow','heal','thunder','star','heal2','brain']],ml:['mage','f','ml',['ml1','ml2']],md:['mage','m','md',['md1','md2']]}[CFG];
const [cls,gender,j2,SK0]=C;const SK=process.env.SK?process.env.SK.split(','):SK0;const W={BOW:process.env.BOW,STAFF:process.env.STAFF};
(async()=>{M(ROOT,+PORT);fs.mkdirSync(OUT,{recursive:true});
const b=await chromium.launch();const c=await b.newContext({viewport:{width:900,height:620},deviceScaleFactor:2,serviceWorkers:'block'});
await c.route(u=>u.hostname!='localhost',r=>r.abort());
const eq={...eqs[cls]};if(W[eq.w])eq.w=W[eq.w]+'+3';
const slot={lv:32,xp:0,cls,gender,nm:'손맛',gold:1000,pot:50,mpot:50,clsLv:1,learn:[...base,...(j2?['j2:'+j2]:[])],inv:{bag:[],eq},wv:4};
await c.addInitScript(({slot})=>{const S=sessionStorage,L=localStorage;L.setItem('ashen-frontier-sound','{"bgm":false,"sfx":false}');L.setItem('ashen-frontier-accounts','{"qa":{"h":"x"}}');L.setItem('sonmat-policy-agree',JSON.stringify({qa:{v:'2026-12-20-r2',t:1}}));
L.setItem('ashen-frontier-proto-v1:qa',JSON.stringify({v:2,slots:[slot,null,null]}));S.setItem('af-acct','qa');S.setItem('af-slot','0');S.setItem('af-srv','s1');S.setItem('af-offline','1');window.__E=[];addEventListener('error',e=>__E.push(e.message))},{slot});
const p=await c.newPage();await p.goto(`http://localhost:${PORT}/index.html?gfx=0&skart=2`,{waitUntil:'load'});await p.waitForFunction(()=>window.__ev&&__ev('started'),null,{timeout:60000,polling:300});
const G=(f,a)=>p.evaluate(([s,a])=>__ev('('+s+')')(a),[f.toString(),a]);
await p.waitForTimeout(3500);
console.log(CFG,'info',JSON.stringify(await G(()=>({cls:P.cls,kind:wKind(),br:P.learn.filter(x=>x[1]=='2'),cw:cv.width,eq:INV.eq,lv:P.lv}))));
const info=await G(ks=>ks.map(k=>{const o=SKL[k]();return[k,o.name,o.cost,o.desc,o.ic]}),SK.map(k=>'sk:'+k));fs.writeFileSync(`${OUT}/${CFG}.json`,JSON.stringify(info));
await G(()=>{if(uiOpen)closeUI();P.tut=0;bossTick=()=>{};DAYNIGHT.set(1500);UZ=2;resize();
 const s=freeNear(C+15,C+23);window.__s=s;P.x=s.x;P.y=s.y;
 window.__mob=(dx,dy,ty,hp=99999)=>{const m={type:ty,t:Object.assign({},MT[ty],{hp,xp:0,dmg:[0,0]}),x:P.x+dx,y:P.y+dy,hp,st:'chase',wt:0,cd:99,fl:0,dead:false,die:0,resp:999,face:1,ph:1,aggro:true,lunge:0,lay:DLAY};m.hx=m.tx=m.x;m.hy=m.ty=m.y;mobs.push(m);return m}});
await p.waitForTimeout(7000);
await G(()=>{const lb=loopBody;loopBody=()=>{};let vt=performance.now();const q=[];let id=1e6;performance.now=()=>vt;window.requestAnimationFrame=()=>0;
 window.setTimeout=(f,ms=0,...a)=>{q.push({at:vt+ms,f,a,id:++id});return id};window.clearTimeout=i=>{const k=q.findIndex(x=>x.id==i);if(k>=0)q.splice(k,1)};
 window.__step=ms=>{vt+=ms;q.sort((a,b)=>a.at-b.at);while(q.length&&q[0].at<=vt){const x=q.shift();x.f(...x.a)}P.mp=maxMp();for(const m of mobs){m.cd=99;if(m.__fix){m.x=m.hx;m.y=m.hy}}lb(vt)}});
// scene: self (alone), one, group; [dx,dy] target
const SC={main:cls=='knight'?['one',-.45,.85]:['one',-1.5,2.9],dash:['one',-1.9,3.4],whirl:['ring'],dawn:['self'],kl1:['self'],kl2:['ring'],kd1:['front',-.6,1.2],kd2:['self'],gale:['self'],sight:['self'],edge:['self'],rain:['group',-1.4,2.9],el1:['line',-1.8,3.4],el2:['self'],ed1:['group',-1.4,2.7],ed2:['self'],farrow:['one',-1.5,2.9,150],thunder:['one',-1.4,2.6],brain:['group',-1.2,2.6],heal:['self',1],heal2:['self',1],star:['self'],ml1:['self',1],ml2:['one',-1.4,2.6],md1:['group',-1.4,2.7],md2:['self']};
const T={dash:[250,290],kd1:[200,240],main:cls=='elf'?[180,330]:[200,260],rain:[600,850],el1:[150,200],ed1:[260,340],farrow:[400,480,540,600],thunder:[230,260],brain:[300,400,520,640],heal2:[320,480],ml2:[245,275],md1:[700,850,900]};
for(const k of SK){const sc=SC[k];const types={knight:['orc','gwolf'],elf:['gwolf','orc'],mage:['orc','gwolf']}[cls];
 await G(({k,sc,types})=>{mobs.length=eproj.length=drops.length=0;parts.length=skfx.length=0;P.buffs=[];P.cds={};P.x=__s.x;P.y=__s.y;P.mv=null;P.fx=sc[0]=='self'||sc[0]=='ring'?1:-1;P.fy=.2;target=null;mobHold=null;P.atkCd=P.skCd=P.swingT=P.shotT=0;P.hp=Math.round(maxHp()*(sc[1]===1&&sc[0]=='self'?.45:1));
  const add=(x,y,t)=>{const m=__mob(x,y,t);m.__fix=1;return m};let m=null;const[a,b]=types,[s,dx,dy]=sc;
  if(s=='one')m=add(dx,dy,a);if(s=='ring')for(const[x,y,t]of[[1.2,.2,a],[-.9,.9,b],[.3,-1.25,a],[-1.1,-.6,b]])add(x,y,t);
  if(s=='front'){m=add(dx,dy,a);add(.5,1.7,b);add(-1.5,.2,b)}
  if(s=='group'){m=add(dx,dy,a);for(const[x,y,t]of[[-.6,1.3,b],[1.4,-.3,a],[1.1,.9,b],[-1.5,.2,a]])add(dx+x,dy+y,t)}
  if(s=='line'){m=add(dx*.55,dy*.55,a);add(dx,dy,b);add(dx*1.45,dy*1.45,a)}
  if(m)target=m;const nz=['self','ring','front'].includes(s)?2:s=='one'&&dx<1?2.2:s=='one'?(k=='farrow'?1.4:1.6):s=='line'?1.4:k=='brain'?1.25:1.4;if(UZ!=nz){UZ=nz;resize()}},{k,sc,types});
 const st=await G(async()=>{let n=0,q=0;while(n<(window.__first?120:300)&&q<3){__step(33);n++;const ok=n>24&&!GJOB&&[...GCK.values()].every(t=>t.art===undefined||t.art===GART());q=ok?q+1:0;await new Promise(r=>{const m=new MessageChannel();m.port1.onmessage=r;m.port2.postMessage(0)})}for(const m of mobs)if(m.__sel)target=m;parts.length=0;return n});await G(()=>{window.__first=1});
 for(let i=0;i<8;i++)await G(ms=>__step(ms),33);
 if(sc[0]!='self'&&sc[0]!='ring')await G(()=>{const m=mobs[0];target=m});
 await G(k=>{P.hp=Math.round(P.hp);SKL['sk:'+k]().use()},k);
 let t=0;const times=T&&T[k]?T[k]:[100,170,240,320,400,520,650,850];
 for(const tt of times){while(t<tt){const d=Math.min(1000/30,tt-t);await G(ms=>__step(ms),d);t+=d}
  const u=await G(({sc})=>{const c=window.__cc||(window.__cc=document.createElement('canvas'));const w=c.width=1200,h=c.height=800,g=c.getContext('2d'),R=cv.width/900;const o=HREC?[HREC.M.e,HREC.M.f]:[cv.width/2,cv.height/2];window.__o=o;
   const m=mobs[0],far=sc[0]!='self'&&sc[0]!='ring'&&m;const sw=Math.min(cv.width,1200),sh=sw/1.5;let cx=o[0],cy=o[1]-(sc[0]=='self'||sc[0]=='ring'?90:sc[3]||95);if(far){const A=iso(P.x,P.y),B=iso(m.x,m.y),k=ctx.getTransform?1:1;cx+=(B[0]-A[0])*.6*(HREC?HREC.M.a:R);cy+=(B[1]-A[1])*.5*(HREC?HREC.M.a:R)}
   cx=Math.max(sw/2,Math.min(cv.width-sw/2,cx));cy=Math.max(sh/2,Math.min(cv.height-sh/2,cy));g.imageSmoothingQuality='high';g.drawImage(cv,cx-sw/2,cy-sh/2,sw,sh,0,0,w,h);return c.toDataURL('image/webp',.95)},{sc});
  fs.writeFileSync(`${OUT}/${CFG}-${k}-${String(tt).padStart(4,'0')}.webp`,Buffer.from(u.split(',')[1],'base64'))}
 await G(()=>{window.__fk=null})}
console.log(CFG,'err',JSON.stringify(await G(()=>__E)));process.exit(0)})().catch(e=>{console.log('FAIL',CFG,String(e).slice(0,900));process.exit(1)});
