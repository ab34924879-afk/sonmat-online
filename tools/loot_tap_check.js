/* 여럿과 싸우며 공격을 이어 가는 중에 바닥 물건 이름을 눌러도 공격이 풀리지 않는지 (B-363). 적이 하나이거나 빈 땅을 누르면 전처럼 공격을 멈추고, 싸우지 않을 때는 주우러 감.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/loot_tap_check.js [게임 폴더]. 로컬 파일만 쓰고 바깥 연결은 막음 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v))};
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value";
const html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const b=await chromium.launch(),errs=[];
 const run=async(tag,o)=>{const c=await b.newContext(Object.assign({serviceWorkers:'block'},o)),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${s.address().port}/index.html`,{waitUntil:'domcontentloaded'});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000});await p.waitForTimeout(1500);const ev=x=>p.evaluate(x=>__EV(x),x);
  await ev(`started||begin();closeUI&&closeUI();1`);await p.waitForTimeout(1500);
  const tap=(foes,lock,name,type)=>ev(`(()=>{const M=mobs.filter(m=>!m.dead&&!m.t.boss&&!m.t.guard).slice(0,2);MVIS.length=0;const old=M.map(m=>[m.x,m.y,m.aggro]);M.forEach((m,i)=>{m.x=P.x+40+i;m.y=P.y+40;m.aggro=i<${foes};MVIS.push(m)});mobHold=null;P.mv=null;P.pend=null;if(${lock})atkLock(M[0],1);
   const d={x:P.x+2,y:P.y-1.5,k:'item',it:'s_cotton',n:1,t:5,lay:P.lay};drops.push(d);const X=cv.clientWidth*.5,Y=cv.clientHeight*.3;DLR.length=0;DLR.push({d,x:X/ZM,y:Y/ZM,w:60});
   const e=new PointerEvent('pointerdown',{pointerType:'${type}',button:0,pointerId:1,bubbles:true,clientX:X+cv.getBoundingClientRect().left,clientY:Y+cv.getBoundingClientRect().top+(${name}?0:40)});const hit=!!plateAt(e.offsetX,e.offsetY);cv.dispatchEvent(e);
   const r={hit,held:mobHold===M[0]&&!!M[0].lockT,walk:!!P.mv,toItem:!!P.mv&&Math.abs(P.mv.x-d.x)<.01};atkStop();P.mv=null;groundHold=false;drops.splice(drops.indexOf(d),1);DLR.length=0;M.forEach((m,i)=>[m.x,m.y,m.aggro]=old[i]);return r})()`);
  let r=await tap(2,1,1,'touch');T(tag+' 적 둘, 이름표: 공격이 이어짐',r.hit&&r.held&&!r.walk,r);
  r=await tap(1,1,1,'touch');T(tag+' 적 하나, 이름표: 전처럼 멈춤',r.hit&&!r.held&&!r.walk,r);
  r=await tap(2,1,0,'touch');T(tag+' 적 둘, 빈 땅: 전처럼 멈춤',!r.hit&&!r.held&&!r.walk,r);
  r=await tap(0,0,1,'touch');T(tag+' 싸우지 않을 때 이름표: 주우러 감',r.hit&&r.toItem,r);
  r=await tap(2,1,1,'mouse');T(tag+' 마우스: 전처럼 멈춤',r.hit&&!r.held,r);await c.close()};
 await run('폰 가로',{viewport:{width:832,height:274},hasTouch:true,isMobile:true});
 T('페이지 오류 없음',!errs.length,errs.slice(0,3));await b.close();s.close();console.log(ng?'실패 '+ng:'모두 통과');process.exit(ng?1:0)})();
