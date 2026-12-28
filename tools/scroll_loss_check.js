/* 강화 주문서 유실 시험 (B-275 시험판): save()를 따로 부르지 않고, 떨어진 직후와 주운 직후에 브라우저를 강제 종료(SIGKILL)하거나 새로고침, 저장 실패, 재접속을 한다.
   바닥에 있던 것은 다시 바닥에서 직접 줍고, 어떤 경우에도 한 장이 두 장이 되지 않아야 한다. 서버와 실제 저장 데이터는 쓰지 않음.
   실행: NODE_PATH=$(npm root -g) node tools/scroll_loss_check.js [게임 폴더] [결과.jsonl] [되풀이 수] */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),{execSync}=require('child_process'),root=path.resolve(process.argv[2]||path.join(__dirname,'..')),OUT=process.argv[3],REP=+process.argv[4]||3;
const html=fs.readFileSync(root+'/index.html','utf8').replace("requestAnimationFrame(loop);\n$('nameIn').value",()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},wait=t=>new Promise(r=>setTimeout(r,t));
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==root+'/index.html'?html:b)})}).listen(0,async()=>{
  const port=s.address().port;let bad=0;
  const open=async(dir,sw='?scroll=1')=>{const c=await chromium.launchPersistentContext(dir,{serviceWorkers:'block',viewport:{width:360,height:300}}),p=c.pages()[0]||await c.newPage();
    await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);if(!localStorage.getItem('ashen-frontier-accounts'))localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
    await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());const ev=x=>p.evaluate(x=>__EV(x),x);
    const go=async()=>{await p.goto(`http://localhost:${port}/index.html${sw}`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000,polling:100})};
    const enter=async()=>{await ev("$('nameIn').value='새싹';if(!started)begin()");await p.waitForTimeout(2500);await p.evaluate(()=>document.querySelector('#tutCard .tX')?.click())};
    await go();await enter();return{c,p,ev,go,enter}};
  const FELL="(()=>{const K=SCROLLDROP.pick;SCROLLDROP.pick=()=>'enh';const m=mobs.find(m=>!m.dead&&m.type=='slime'&&!(m.lay>0));P.x=m.x+3;P.y=m.y+3;kill(m);SCROLLDROP.pick=K})()",
    CNT="[P.enh,drops.filter(d=>d.it=='enh').length,drops.filter(d=>d.it=='enh'&&!d.wait).length]",WALK="(()=>{const d=drops.find(d=>d.it=='enh');if(d){P.x=d.x;P.y=d.y}})()";
  /* 거신 골렘이 이번 차례에 아직 잡히지 않았으면(BST) 세워서 잡는다. 확률만 100%로 */
  const BOSS="(()=>{if((BST.tgolem||{}).kw===bWin(bNow()))return false;const K=SCROLLDROP.pick;SCROLLDROP.pick=()=>'enh';const m=mobs.find(m=>m.type=='tgolem'&&!m.tmp);Object.assign(m,{dead:false,hp:m.t.hp,bossUp:true});kill(m);SCROLLDROP.pick=K;for(const d of drops)if(d.it=='enh'){d.x=P.x+3;d.y=P.y+3}return true})()";
  /* 그 폴더를 쓰는 크로미움만 한꺼번에 끈다 */
  const killAll=dir=>{for(const l of execSync('ps -eo pid,args').toString().split('\n'))if(l.includes('--user-data-dir='+dir))try{process.kill(+l.trim().split(' ')[0],9)}catch(e){}};
  const rec=(o)=>{if(!o.ok)bad++;console.log(o.ok?'ok':'NG',JSON.stringify(o));if(OUT)fs.appendFileSync(OUT,JSON.stringify(o)+'\n')};
  const fresh=()=>fs.mkdtempSync(path.join(os.tmpdir(),'sloss-'));
  /* step: 끄기 전에 할 일. how: kill, reload, close */
  const one=async(name,{step,how='kill',ms=0,rep=0,sw,want=1,after,old,again})=>{const dir=fresh();let r={시험:name,몇초뒤:ms/1000,회:rep+1};try{
      let A=await open(dir,old?'':sw);await A.p.waitForTimeout(400);await A.c.close();A=await open(dir,sw);/* 창을 닫아 캐릭터가 디스크에 있게 한 다음 시작. old: 주문서 번호가 없던 예전 저장 */await A.ev('P.enh=P.enh||0');const base=await A.ev('P.enh');
      if(step)await step(A);if(ms)await wait(ms);r.끄기전=await A.ev(CNT).catch(()=>null);r.처음=base;
      if(how=='kill'){killAll(dir);await A.c.close().catch(()=>{});await wait(300);A=await open(dir,sw)}else if(how=='reload'){await A.go();await A.enter()}else{await A.c.close();A=await open(dir,sw)}
      await A.p.waitForTimeout(700);if(again){r.같은차례에_또잡음=await A.ev(again);await A.p.waitForTimeout(400)}const a=await A.ev(CNT);r.다시접속=a;const tot=a[0]+a[1]-base;
      /* 바닥의 것은 직접 주워지는지, 또 새로고침해도 그대로인지 */
      if(a[1]){await A.ev(WALK);await A.p.waitForTimeout(600);r.주운뒤=await A.ev(CNT);await A.go();await A.enter();r.또접속=await A.ev(CNT)}
      const e=r.또접속||a;r.합계=e[0]+e[1]-base;r.ok=tot===want&&r.합계===want;if(after)r.ok=r.ok&&after(r);await A.c.close().catch(()=>{})}catch(e){r.ok=false;r.오류=String(e.message||e).slice(0,200)}killAll(dir);fs.rmSync(dir,{recursive:true,force:true});rec(r)};
  const seen=async A=>{await A.ev(FELL);await A.p.waitForFunction(()=>__EV("drops.some(d=>d.it=='enh'&&!d.wait)"),null,{polling:5})},take=async A=>{await seen(A);await A.ev(WALK);await A.p.waitForFunction(()=>__EV('P.enh>0'),null,{polling:5})};
  const LSBAD="(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage)throw new DOMException('시험','QuotaExceededError');return o.call(this,k,v)}})()",IDBAD="SCROLLDROP.book.run=()=>Promise.reject(new Error('시험'))";
  const J=[];for(let i=0;i<REP;i++){for(const ms of[0,500,1000,2000,5000,10000,30000]){J.push(['보인 직후 강제 종료',{step:seen,ms,rep:i}]);J.push(['주운 직후 강제 종료',{step:take,ms,rep:i}])}
    J.push(['보인 직후 새로고침',{step:seen,how:'reload',rep:i}],['주운 직후 새로고침',{step:take,how:'reload',rep:i}],['보인 직후 창 닫기',{step:seen,how:'close',rep:i}],
      ['저장(localStorage) 실패, 보인 직후 강제 종료',{step:async A=>{await A.ev(LSBAD);await seen(A)},rep:i}],['저장(localStorage) 실패, 주운 뒤 강제 종료',{step:async A=>{await A.ev(LSBAD);await take(A)},ms:1000,rep:i}],
      ['기록장(IndexedDB) 실패, 보인 직후 새로고침',{step:async A=>{await A.ev(IDBAD);await seen(A)},how:'reload',rep:i}],
      ['예전 저장으로 처음 들어온 날, 보인 직후 강제 종료',{step:seen,old:1,rep:i}],['예전 저장으로 처음 들어온 날, 주운 직후 강제 종료',{step:take,old:1,rep:i}],
      ['바닥에 두고 멀리 간 뒤 강제 종료',{step:async A=>{await seen(A);await A.ev('P.x+=60;P.y+=20');await A.p.waitForTimeout(400)},rep:i}],
      ['바닥에 두고 던전으로 간 뒤 강제 종료',{step:async A=>{await seen(A);await A.ev('setLayer(1)');await A.p.waitForTimeout(400)},rep:i}])}
  /* 통신이 끊긴 채, 다른 지역(마을)으로 순간이동한 뒤 */
  for(let i=0;i<REP;i++)J.push(['통신이 끊긴 채 보인 직후 강제 종료',{step:async A=>{await A.c.setOffline(true);await seen(A)},rep:i}],['통신이 끊긴 채 주운 직후 강제 종료',{step:async A=>{await A.c.setOffline(true);await take(A)},rep:i}],
    ['바닥에 두고 다른 지역으로 옮긴 뒤 강제 종료',{step:async A=>{await seen(A);await A.ev("(()=>{const f=freeNear(DW.x+1.2,DW.y+1.6);P.x=f.x;P.y=f.y})()");await A.p.waitForTimeout(400)},rep:i}],
    ['주문서를 준 우두머리를 잡자마자 강제 종료하고, 같은 차례에 다시 서 있으면 또 잡기',{step:async A=>{await A.ev(BOSS);await A.p.waitForFunction(()=>__EV("drops.some(d=>d.it=='enh'&&!d.wait)"),null,{polling:5})},rep:i,again:BOSS}]);
  if(process.env.ONLY){const re=new RegExp(process.env.ONLY);J.splice(0,J.length,...J.filter(q=>re.test(q[0])))}
  let n=0;const T0=Date.now();await Promise.all([0,1].map(async()=>{while(n<J.length){const[a,b]=J[n++];await one(a,b)}}));
  console.log(`${J.length}가지 가운데 실패 ${bad}, ${Math.round((Date.now()-T0)/1000)}초`);s.close();process.exit(bad?1:0)});
