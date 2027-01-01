/* 떨어진 물건의 이름을 누르면 물건으로 가는지 (B-309). 싸우는 중이거나 이미 고른 몬스터면 예전처럼 공격.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/plate_click_check.js */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
let ng=0;const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});await new Promise(r=>s.listen(0,r));
 const b=await chromium.launch(),errs=[];
 await Promise.all([['PC',1366,768,''],['폰',915,412,''],['PC 끔',1366,768,'?lootname=0']].map(async([nm,w,h,qs])=>{const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+nm+': '+n+' '+JSON.stringify(v??null))},tch=nm=='폰';
  const c=await b.newContext({serviceWorkers:'block',viewport:{width:w,height:h},hasTouch:tch,isMobile:tch}),p=await c.newPage();p.on('pageerror',e=>errs.push(nm+' '+e.message));
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${s.address().port}/index.html${qs}`,{waitUntil:'domcontentloaded'});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000});
  const ev=x=>p.evaluate(x=>__EV(x),x);await p.waitForTimeout(1200);await ev('started||begin();closeUI&&closeUI();1');
  /* 사냥터 한 곳으로 옮겨, 한 마리만 곁에 두고 그 발치에 물건을 놓음 */
  const scene=(o={})=>ev(`(()=>{mobHold=null;mPress=null;mOnce=null;target=null;P.mv=null;P.pend=null;P.hp=maxHp();drops.length=0;
    const O=${JSON.stringify(o)};if(!window.__m){__m=mobs.find(m=>!m.dead&&!m.t.guard&&!m.t.boss&&!(m.lay||0)&&free(m.x,m.y,.3,false)&&free(m.x+3,m.y,.3,false)&&free(m.x+1.5,m.y,.3,false));__h=[__m.x,__m.y];for(const m of mobs)if(m!==__m&&Math.hypot(m.x-__m.x,m.y-__m.y)<25)m.dead=true;}
    const m=__m;m.dead=false;m.hp=1e6;m.x=__h[0];m.y=__h[1];m.aggro=!!O.aggro;m.st=O.aggro?'chase':'idle';P.x=m.x+3;P.y=m.y;if(O.target)target=m;
    drops.push({x:m.x+.15,y:m.y+.15,k:'item',it:O.it||'w_practice',n:1,t:3});__d=drops[0];return 1})()`);
  const spot=async()=>{for(let i=0;i<30;i++){const q=await spot1();if(q)return q;await p.waitForTimeout(60)}return null},spot1=()=>p.evaluate(()=>new Promise(d=>requestAnimationFrame(()=>requestAnimationFrame(()=>d(__EV("(()=>{const r=DLR.find(r=>r.d===__d||!('d' in r));if(!r)return null;const c=cv.getBoundingClientRect(),x=r.x*ZM,y=r.y*ZM,t=document.elementFromPoint(x+c.x,y+c.y);return{x:x+c.x,y:y+c.y,mob:mobAt(x,y)===__m,top:t===cv}})()"))))));
  const tap=async q=>{if(tch)await p.touchscreen.tap(q.x,q.y);else{await p.mouse.move(q.x,q.y);await p.mouse.down();await p.waitForTimeout(40);await p.mouse.up()}},st=()=>ev("({to:P.mv&&Math.hypot(P.mv.x-__d.x,P.mv.y-__d.y)<.05||!drops.includes(__d),mob:target===__m})");
  await scene();await p.waitForTimeout(1500);await scene();let q=await spot();T('이름표가 몬스터 몸과 겹친 자리',q&&q.mob&&q.top,q);if(!q)return;
  await tap(q);let r=await st();if(qs){T('끄면 예전처럼 몬스터',!r.to&&r.mob,r);await c.close();return}
  T('이름을 누르면 물건으로 감',r.to&&!r.mob,r);await p.waitForFunction("!__EV('drops.includes(__d)')",null,{timeout:8000}).catch(()=>{});T('걸어가서 주움',await ev("!drops.includes(__d)"));
  await scene({aggro:1});q=await spot();await tap(q);r=await st();T('싸우는 중이면 몬스터',!r.to&&r.mob,r);
  await scene({target:1});q=await spot();await tap(q);r=await st();T('이미 고른 몬스터면 몬스터',!r.to&&r.mob,r);
  /* 몬스터가 없을 때: 이름이 물건보다 위에 있어도 물건 자리로 */
  await scene();await ev("__m.dead=true;1");q=await spot();await tap(q);r=await st();T('몬스터가 없어도 물건 자리로 감',r.to,r);
  /* 이름표 바로 옆은 그대로 몬스터 */await scene();q=await spot();await tap({x:q.x,y:q.y-14*(await ev('ZM'))});r=await st();T('이름 바로 위쪽은 몬스터',!r.to&&r.mob,r);
  if(!tch){await scene();q=await spot();await p.mouse.move(q.x,q.y);await p.keyboard.down('Shift');await p.mouse.down();await p.mouse.up();await p.keyboard.up('Shift');r=await st();T('Shift를 누르면 몬스터',!r.to&&r.mob,r);
   await scene();q=await spot();await p.mouse.move(q.x+1,q.y);await p.waitForTimeout(80);T('손 모양도 줍기로 바뀜',await ev("cv.classList.contains('itm')"))}
  await c.close()}));
 console.log('페이지 오류',errs.slice(0,3));if(errs.length)ng++;console.log(ng?ng+'가지 실패':'모두 통과');await b.close();s.close();process.exit(ng?1:0)})();
