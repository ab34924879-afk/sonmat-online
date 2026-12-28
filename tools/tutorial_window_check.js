/* b685 (B-024): on an upright phone the bag and equipment windows open below the guide card, go back up when the guide ends,
   the ring points at 닫기 while a window hides the button to press, and a boss of the closed kingdom is not announced.
   run: NODE_PATH=$(npm root -g) node tools/tutorial_window_check.js */
const{chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(path.basename(f)=='index.html'&&path.dirname(f)==path.resolve(root)?html:b)})}).listen(0,async()=>{
  const port=s.address().port,b=await chromium.launch(),c=await b.newContext({serviceWorkers:'block',...devices['Pixel 7']}),p=await c.newPage();let bad=0;
  const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'ok':'NG',t,x)},ev=x=>p.evaluate(x=>__EV(x),x),box=q=>p.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return[r.top,r.bottom].map(Math.round)},q);
  const tap=async q=>{const r=await p.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},q);await p.touchscreen.tap(...r)};
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000,polling:200});
  await ev("$('nameIn').value='새싹';begin()");await p.waitForTimeout(5000);await tap('#tutCard button.go');await p.waitForTimeout(300);
  for(let i=0;i<9;i++){await ev('P.x+=.6*'+(i%2?1:-1));await p.waitForTimeout(120)}await p.waitForTimeout(1500);
  await tap('#bInv');await p.waitForTimeout(2200);let w=await box('#invOv .pnl'),t=await box('#tutCard'),d=await box('#dock');ok('bag is below the guide card and above the dock',w[0]>=t[1]&&w[1]<=d[0],JSON.stringify({t,w,d}));
  await tap('#bEq');await p.waitForTimeout(2200);w=await box('#eqOv .pnl');t=await box('#tutCard');ok('equipment window is below the guide card and above the dock',w[0]>=t[1]&&w[1]<=d[0],JSON.stringify({t,w,d}));
  const lab=()=>p.evaluate(()=>document.querySelector('#tutRing').dataset.l);ok('ring points at the close button',await lab()=='닫기',await lab());
  await tap('#eqOv .ph .x:last-child');await p.waitForTimeout(500);ok('closed, ring back on 타겟',await ev('uiOpen')==null&&await lab()=='타겟',await lab());
  await tap('#bInv');await p.waitForTimeout(400);await tap('#tutCard .tX');await p.waitForTimeout(500);w=await box('#invOv .pnl');ok('guide off: the open bag goes back up to its usual place',w[0]<30,JSON.stringify(w));
  await p.waitForTimeout(6000);const L=await p.evaluate(()=>document.querySelector('#log').textContent);ok('closed kingdom boss not announced',!/나와 있는 보스[^]*서리 여왕/.test(L),(L.match(/지금 나와 있는 보스[^\n]{0,60}/)||[''])[0]);
  ok('chat line of bosses was checked after it appeared',await ev('bossHi')===true);
  await b.close();s.close();process.exit(bad?1:0)});
