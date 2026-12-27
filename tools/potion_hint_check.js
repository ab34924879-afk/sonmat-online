/* b686 (B-265): below level 10 the first time healing potions run low (8 left) one message says where to buy more: once, saved, over no button.
   run: NODE_PATH=$(npm root -g) node tools/potion_hint_check.js [port|land|pc] */
const{chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(path.basename(f)=='index.html'&&path.dirname(f)==path.resolve(root)?html:b)})}).listen(0,async()=>{
  const port=s.address().port,b=await chromium.launch(),kind=process.argv[2]||'port',c=await b.newContext({serviceWorkers:'block',...(kind=='pc'?{viewport:{width:1366,height:768}}:devices[kind=='land'?'Pixel 7 landscape':'Pixel 7'])}),p=await c.newPage();let bad=0;
  const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'ok':'NG',t,x)},ev=x=>p.evaluate(x=>__EV(x),x);
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000,polling:200});
  await ev("$('nameIn').value='새싹';begin()");await p.waitForTimeout(3500);
  const T="물약이 8병 남았어요 · 마을 약초상에서 살 수 있어요",say=()=>p.evaluate(()=>{const e=document.querySelector('#toast');return e.classList.contains('on')?e.textContent:''}),lines=()=>p.evaluate(()=>(document.querySelector('#log').textContent.match(/체력 물약이/g)||[]).length);
  const sip=n=>ev(`$('toast').classList.remove('on');P.potTip=${n.tip||0};P.lv=${n.lv||3};P.pot=0;P.pot0=${n.p};P.hp=1;drink(0)`);
  await sip({p:9});ok('quiet while the first steps guide is up',await say()==''&&!await ev('P.potTip'));
  await p.evaluate(()=>document.querySelector('#tutCard .tX').click());await p.waitForTimeout(2500);
  await sip({p:10});ok('quiet with 9 left',await say()=='',await say());
  await sip({p:9});ok('says it with 8 left',await say()==T,await say());ok('one chat line',await lines()==1);
  const R=await p.evaluate(()=>{const b=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(Math.round)},e=document.querySelector('#toast'),t=b(e),hit=['#bAtk','#bTgt','#bSpin','#pad','#hot','#bInv'].filter(q=>{const x=document.querySelector(q);if(!x)return 0;const r=b(x);return r[2]>r[0]&&r[0]<t[2]&&r[2]>t[0]&&r[1]<t[3]&&r[3]>t[1]});return{t,w:innerWidth,hit,pe:getComputedStyle(e).pointerEvents}});
  ok('on screen, takes no touches, over no button',R.t[0]>=0&&R.t[2]<=R.w&&!R.hit.length&&R.pe=='none',JSON.stringify(R));
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT,scale:'css'});
  await ev("$('toast').classList.remove('on');P.hp=1;drink(0)");ok('only once',await say()==''&&await lines()==1);
  await ev('save()');ok('remembered in the save',await ev('readBox().slots[SLOT].potTip')===1);
  await sip({p:9,lv:10});ok('quiet from level 10',await say()=='');
  await b.close();s.close();process.exit(bad?1:0)});
