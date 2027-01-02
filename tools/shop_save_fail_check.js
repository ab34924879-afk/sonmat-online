/* 저장이 거절된 순간의 거래 시험: 사기, 팔기, 맡기기가 저장에 실패하면 금화와 물건이 그대로이고, 다시 하면 한 번만 되는지.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/shop_save_fail_check.js [게임 폴더]. 로컬 파일만 쓰고 바깥 연결은 막음 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v))};
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value";
const html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const b=await chromium.launch(),errs=[],c=await b.newContext({serviceWorkers:'block',viewport:{width:1366,height:768}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
 await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${s.address().port}/index.html`,{waitUntil:'domcontentloaded'});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:120000});await p.waitForTimeout(1000);const ev=x=>p.evaluate(x=>__EV(x),x);
 await ev(`started||begin();closeUI&&closeUI();P.gold=30000;P.bank=30000;1`);
 await p.evaluate(()=>{const o=Storage.prototype.setItem;window.__deny=0;Storage.prototype.setItem=function(k,v){if(window.__deny&&this===localStorage&&k==__EV('SKEY')){throw new DOMException('full','QuotaExceededError')}return o.call(this,k,v)}});
 const st=()=>ev(`JSON.stringify([P.gold,P.bank,P.pot0,P.sc.hp0||0,INV.bag.slice().sort(),P.store.slice().sort(),(P.lost||[]).length])`),
  disk=()=>ev(`(()=>{const h=readBox().slots[SLOT];return JSON.stringify([h.gold,h.pot0,h.inv.bag.slice().sort(),(h.lost||[]).length])})()`);
 const pick=q=>`shopTab=${q[0]=='o'?"'sell'":"'buy'"};`;
 await ev(`P.gold=5000;P.bank=0;P.pot0=10;P.sc={};P.store=[];P.lost=[];INV.bag.length=0;INV.bag.push('ringk'in ITEMS?'ringk':Object.keys(ITEMS)[0]);save();1`);
 const it=await ev(`Object.keys(ITEMS).find(k=>ITEMS[k].price>0&&ITEMS[k].price<1500&&['weapon','armor'].some(z=>shopCanBuy(k,z)))`),kind=await ev(`['weapon','armor'].find(z=>shopCanBuy('${it}',z))`);
 const acts=[['물약 사기','potion',`buyN('c','hp0',2)`],['장비 사기',kind,`buyN('i','${it}',1)`],['장비 팔기',kind,`(()=>{const b=document.createElement('button');b.dataset.sell='${it}';sellArm='${it}';$('shopL').appendChild(b);b.click()})()`],['창고 맡기기','store',`(()=>{shopTab='buy';PK={gold:100,'c:hp0':3};bankGo()})()`],['창고 꺼내기','store',`(()=>{shopTab='sell';PK={gold:40,'c:hp0':1};bankGo()})()`]];
 for(const[n,k,x]of acts){await ev(`openShop0?(openShop0('${k}'),1):1`).catch(()=>{});await ev(`$('shopOv').dataset.kind='${k}';uiOpen='shopOv';1`);
  const a=await st(),d=await disk();await p.evaluate(()=>{__deny=1});await ev(x+';1');await p.evaluate(()=>{__deny=0});const b1=await st(),d1=await disk();T(n+': 저장이 거절되면 그대로',a==b1&&d==d1,a==b1?1:[a,b1]);
  await ev(x+';1');const c1=await st();await ev('save();1');const d2=await disk(),h=await ev('JSON.stringify([P.gold,P.pot0,INV.bag.slice().sort(),(P.lost||[]).length])');T(n+': 다시 하면 되고 저장도 같음',c1!=a&&d2==h,c1)}
 T('페이지 오류 없음',!errs.length,errs.slice(0,3));console.log(ng?ng+'가지 실패':'모두 통과');await b.close();s.close();process.exit(ng?1:0)})();
