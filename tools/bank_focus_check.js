/* 수량 창 초점 시험 (B-351, B-352, B-354): 창고와 구매 수량 창이 떠 있을 때 Tab과 Shift+Tab이 뒤쪽 화면으로 새지 않고, Enter가 뒤쪽 단추를 눌러 다른 금액을 옮기지 않는지.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/bank_focus_check.js [게임 폴더]. 로컬 파일만 쓰고 바깥 연결은 막음 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v))};
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},K="requestAnimationFrame(loop);\n$('nameIn').value";
const html=fs.readFileSync(root+'/index.html','utf8').replace(K,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const b=await chromium.launch(),errs=[],c=await b.newContext({serviceWorkers:'block',viewport:{width:1366,height:768}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
 await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${s.address().port}/index.html`,{waitUntil:'domcontentloaded'});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:120000});await p.waitForTimeout(1000);const ev=x=>p.evaluate(x=>__EV(x),x);
 await ev(`started||begin();closeUI&&closeUI();P.gold=30000;P.bank=30000;1`);
 const inside=id=>p.evaluate(id=>document.getElementById(id).contains(document.activeElement),id),gold=()=>ev('[P.gold,P.bank]');
 await ev(`openShop(NPCS.find(n=>n.kind=='store'));1`);for(const[m,nm,sg]of[['in','맡기기',-1],['out','꺼내기',1]]){
  await p.click(m=='in'?'#tabBuy':'#tabSell');
  const go=async(keys)=>{await ev(`P.gold=P.bank=30000;openBank('${m}');1`);await p.waitForTimeout(300);await p.locator('#bankV').focus();await p.locator('#bankV').fill('200',{timeout:3000}).catch(()=>{});let ok=true;for(const k of keys){await p.keyboard.press(k);ok=ok&&await inside('bankBox')}return ok};
  /* 골라 둔 100을 200으로 고치다가 Shift+Tab, Enter: 725까지는 뒤쪽 단추가 눌려 100이 옮겨짐 */
  await go([]);await p.locator('#bankV').fill('100',{timeout:3000}).catch(()=>{});await p.keyboard.press('Enter');await p.waitForTimeout(200);await ev(`openBank('${m}');1`);await p.waitForTimeout(200);await p.locator('#bankV').focus();await p.locator('#bankV').fill('200',{timeout:3000}).catch(()=>{});
  const seen=[];for(let i=0;i<6;i++){await p.keyboard.press('Shift+Tab');await p.waitForTimeout(50);const id=await p.evaluate(()=>document.activeElement.id||document.activeElement.tagName);seen.push(id);if(id=='bankGo')break}await p.keyboard.press('Enter');await p.waitForTimeout(200);const z=await gold();T(nm+' 고치는 중 Shift+Tab, Enter로 예전 금액이 옮겨지지 않음',z.join()=='30000,30000',[...z,seen.join(' ')]);
  await ev(`closeBank();1`);
  T(nm+' Tab 12번이 창 안에 머묾',await go(Array(12).fill('Tab')),await gold());T(nm+' Shift+Tab 12번이 창 안에 머묾',await go(Array(12).fill('Shift+Tab')),await gold());
  await ev(`closeBank();1`);
  /* 뒤쪽 단추에 초점이 남은 채 Enter */
  await go([]);await p.evaluate(()=>{const e=[...document.querySelectorAll('#shopOv button')].find(e=>!e.closest('#bankBox')&&!e.closest('#qtyBox')&&e.getClientRects().length);e&&e.focus()});const out=!await inside('bankBox');await p.keyboard.press('Enter');await p.waitForTimeout(200);
  T(nm+' 뒤쪽에 초점이 있을 때 Enter는 돈을 옮기지 않고 칸으로 돌아옴',out&&await inside('bankBox')&&(await gold()).join()=='30000,30000',await gold());
  await go([]);await p.keyboard.press('Enter');await p.waitForTimeout(200);await p.locator('#bankGo').click();await p.waitForTimeout(300);const g=await gold();T(nm+' 200을 고르고 옮기면 정확히 200만',g[0]==30000+sg*200&&g[1]==30000-sg*200,g);await ev(`closeBank();1`)}
 /* 한글 조합 중의 Enter와 Esc는 글자를 끝내는 키라 거래나 닫기로 이어지면 안 됨 (B-352) */
 const comp=(id,key)=>p.evaluate(([id,key])=>{const e=document.getElementById(id);e.focus();e.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,isComposing:true}))},[id,key]),shown=id=>p.evaluate(id=>!document.getElementById(id).hidden,id);
 await ev(`P.gold=P.bank=30000;openBank('in');1`);await p.locator('#bankV').fill('2');await comp('bankV','Enter');await comp('bankV','Escape');T('창고 창: 조합 중 Enter, Esc로 고르거나 닫히지 않음',await shown('bankBox'),await gold());await ev('closeBank();1');
 await ev(`closeUI();openShop0(NPCS.find(n=>n.kind=='potion'));openQty('c',Object.keys(CONS).find(k=>CONS[k].price>0&&!CONS_HOLD.has(k)),2);1`);const q0=await shown('qtyBox'),g0=await ev('P.gold');await comp('qtyV','Enter');await comp('qtyV','Escape');T('구매 창: 조합 중 Enter, Esc로 사거나 닫히지 않음',q0&&await shown('qtyBox')&&g0==await ev('P.gold'),[g0,await ev('P.gold')]);
 await p.locator('#qtyV').focus();await p.keyboard.press('Enter');await p.waitForTimeout(200);T('구매 창: 보통 Enter는 그대로 삼',await ev('P.gold')<g0,[g0,await ev('P.gold')]);
 /* 빈칸과 잘못된 수량은 사지지 않음 (B-354) */
 for(const[v,want]of[['',0],['0',0],['1.5',0],['1000',0],['3',24]]){await ev(`P.gold=30000;openQty('c','hp0',3);1`);await p.locator('#qtyV').fill(v);await p.keyboard.press('Enter');await p.waitForTimeout(100);await ev(`$('qtyBox').hidden||$('qtyOk').click();1`);await p.waitForTimeout(100);const d=30000-await ev('P.gold');T('구매 창: "'+v+'"를 적으면 '+want+'금화',d==want,d);await ev('closeQty();1')}
 T('페이지 오류 없음',!errs.length,errs.slice(0,3));console.log(ng?ng+'가지 실패':'모두 통과');await b.close();s.close();process.exit(ng?1:0)})();
