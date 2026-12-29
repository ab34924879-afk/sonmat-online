/* b702: with the buttons unlocked, a skill held for half a second and dropped away from the round buttons leaves its slot; near drops, swaps and the lock stay as they were.
   run: NODE_PATH=$(npm root -g) node tools/slot_out_check.js [land|port] */
const{chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const html=fs.readFileSync(root+'/index.html','utf8').replace("requestAnimationFrame(loop);\n$('nameIn').value",()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.resolve(root,'index.html')?html:b)})}).listen(0,async()=>{
  const port=s.address().port,b=await chromium.launch(),kind=process.argv[2]||'land',c=await b.newContext({serviceWorkers:'block',viewport:kind=='port'?{width:412,height:891}:{width:832,height:384},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:devices['Pixel 7'].userAgent}),p=await c.newPage();let bad=0;const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'ok':'NG',t,x)},ev=x=>p.evaluate(x=>__EV(x),x),J=async x=>JSON.parse(await ev(`JSON.stringify(${x})`));
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000,polling:200});
  await ev("$('nameIn').value='새싹';begin()");await p.waitForTimeout(3500);await p.evaluate(()=>document.querySelector('#tutCard .tX')?.click());
  const cdp=await c.newCDPSession(p),mid=id=>p.evaluate(id=>{const r=document.getElementById(id).getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}},id),T=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q.x,y:q.y,id:1}]:[]});
  const drag=async(id,to,hold=750,shot)=>{const a=await mid(id);await T('touchStart',a);await p.waitForTimeout(hold);for(let i=1;i<=6;i++){await T('touchMove',{x:a.x+(to.x-a.x)*i/6,y:a.y+(to.y-a.y)*i/6});await p.waitForTimeout(40)}if(shot)await p.screenshot({path:shot});await T('touchEnd');await p.waitForTimeout(250)};
  const set=l=>ev(`P.cls='knight';P.lv=30;P.hp=maxHp();P.tsk=['sk:main','hp',null,'sk:atk'];target=null;mobHold=null;SKLOCK=${l};hotSig='';renderHot()`),out=kind=='port'?{x:150,y:300}:{x:420,y:140};
  await set(false);ok('slots visible',(await mid('bSpin')).w>30);
  await drag('bSpin',out,750,process.env.SHOT);let t=await J('P.tsk');ok('dropped outside: slot 1 empty, others kept',t[0]===null&&t[1]=='hp'&&t[3]=='sk:atk',JSON.stringify(t));
  ok('says so',(await p.textContent('#toast')).includes('뺐어요'),await p.textContent('#toast'));ok('drawn empty',await p.evaluate(()=>document.querySelector('#bSpin').classList.contains('empty')));
  ok('saved',(await J('readBox().slots[SLOT].tsk'))[0]===null);ok('no drag left behind',await p.evaluate(()=>!document.querySelector('#dragGhost')&&!document.body.classList.contains('dragging')));
  if(process.env.SHOT2)await p.screenshot({path:process.env.SHOT2});
  await set(false);await drag('bTs1',out);ok('potion slot too',(await J('P.tsk'))[1]===null);
  await set(false);{const m={dead:false,x:0,y:0};await ev("P.skQ={v:'sk:main',m:{dead:false,x:P.x+9,y:P.y},t:9,rg:1};target=P.skQ.m");await ev("P.skQ.t=9");const a=await ev("(()=>{drag={val:'sk:main',ts:0,pad:1,on:true,id:77,g:document.createElement('i')};dragEnd({pointerId:77,clientX:"+out.x+",clientY:"+out.y+"});return P.skQ===null})()");ok('waiting cast dropped',a);await ev('target=null')}
  await set(false);{const a=await mid('bSpin'),q=await p.evaluate(()=>{const L=[...document.querySelectorAll('#tCtl>button')].map(b=>b.getBoundingClientRect()).filter(r=>r.width);const l=Math.min(...L.map(r=>r.left)),r=L.find(r=>r.left==l);return{x:l-10,y:r.top+r.height/2}});await drag('bSpin',q);ok('just beside the buttons: kept',(await J('P.tsk'))[0]=='sk:main')}
  await set(false);await drag('bSpin',await mid('bTs1'));t=await J('P.tsk');ok('swap still works',t[0]=='hp'&&t[1]=='sk:main',JSON.stringify(t));
  const c0=await J('PADC');await set(false);await drag('bTgt',out);ok('target button cannot be removed',JSON.stringify(await J('PADC'))==JSON.stringify(c0)&&(await J('P.tsk'))[0]=='sk:main');
  await set(false);{const a=await mid('bSpin');await T('touchStart',a);await T('touchMove',out);await T('touchEnd');await p.waitForTimeout(700)}ok('quick slide: kept',(await J('P.tsk'))[0]=='sk:main');
  await set(true);await drag('bSpin',out);ok('locked: kept',(await J('P.tsk'))[0]=='sk:main');
  await ev('openSk()');await p.waitForTimeout(400);if(kind=='land'){await drag('bSpin',{x:300,y:12},100);ok('skill window open: still empties',(await J('P.tsk'))[0]===null)}
  ok('no page errors',!errs.length,errs.join('|'));
  await b.close();s.close();process.exit(bad?1:0)});
