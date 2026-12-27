/* 강화 주문서: 상점에서 팔지 않고 몬스터가 떨어뜨리는지 확인 (B-270). 서버와 저장 데이터는 쓰지 않음.
   실행: NODE_PATH=$(npm root -g) node tools/scroll_drop_check.js [port|land|pc]   화면 저장: SHOT=폴더 */
const{chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(path.basename(f)=='index.html'&&path.dirname(f)==path.resolve(root)?html:b)})}).listen(0,async()=>{
  const port=s.address().port,b=await chromium.launch(),kind=process.argv[2]||'port',c=await b.newContext({serviceWorkers:'block',...(kind=='pc'?{viewport:{width:1366,height:768}}:devices[kind=='land'?'Pixel 7 landscape':'Pixel 7'])}),p=await c.newPage();let bad=0;const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
  const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'ok':'NG',t,x)},ev=x=>p.evaluate(x=>__EV(x),x),shot=n=>process.env.SHOT?p.screenshot({path:`${process.env.SHOT}/${kind}-${n}.png`}):0;
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());const go=async()=>{await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000,polling:200})};
  await go();await ev("$('nameIn').value='새싹';begin()");await p.waitForTimeout(3500);await p.evaluate(()=>document.querySelector('#tutCard .tX')?.click());await p.waitForTimeout(800);
  /* 드롭 확률: 한 종류마다 6만 번 */
  const rate=await ev(`(()=>{const L0=P.lv,o={},N=60000,t=(n,lv,m)=>{P.lv=lv;const c={enh:0,aenh:0,none:0};for(let i=0;i<N;i++)c[SCROLLDROP.pick(m)||'none']++;o[n]=[c.enh/N*100,c.aenh/N*100]};
    t('low',5,{t:MT.slime});t('high',10,{t:MT.slime});t('high39',39,{t:MT.gskel});t('boss',20,{t:MT.orcl});t('guard',20,{t:{guard:1,lv:20}});t('minion',20,{t:MT.orc,tmp:1});P.lv=L0;return o})()`);
  const S=await ev('({w:SCROLLDROP.w,a:SCROLLDROP.a,low:SCROLLDROP.low})'),near=(q,w,a)=>Math.abs(q[0]-w)<.35&&Math.abs(q[1]-a)<.5;
  ok('레벨 10 전에는 배수만큼',near(rate.low,S.w*S.low,S.a*S.low),JSON.stringify(rate.low));ok('레벨 10부터 기본',near(rate.high,S.w,S.a)&&near(rate.high39,S.w,S.a),JSON.stringify([rate.high,rate.high39]));
  ok('우두머리는 꼭 한 장',Math.abs(rate.boss[0]+rate.boss[1]-100)<1e-6&&Math.abs(rate.boss[0]-33.3)<1,JSON.stringify(rate.boss));ok('경비와 부른 부하는 없음',!(rate.guard[0]+rate.guard[1]+rate.minion[0]+rate.minion[1]));
  /* 실제 처치 → 바닥 → 줍기 */
  await ev("window.__R0=SCROLLDROP.pick;SCROLLDROP.pick=()=>'enh';P.enh=0;P.aenh=0;drops.length=0;window.__m=mobs.find(m=>!m.dead&&m.type=='slime'&&!(m.lay>0));P.x=__m.x;P.y=__m.y+1.6;kill(__m)");await p.waitForTimeout(700);
  ok('처치하면 바닥에 나옴',await ev("drops.filter(d=>d.it=='enh').length")==1||await ev('P.enh')==1);await shot('drop');
  await ev("SCROLLDROP.pick=__R0;for(const d of drops)if(d.it=='enh'){P.x=d.x;P.y=d.y}");await p.waitForTimeout(900);
  ok('주우면 한 장',await ev('P.enh')==1,await ev('P.enh'));ok('대화창에 알림',(await p.evaluate(()=>document.querySelector('#log').textContent)).includes('무기 강화 주문서를 얻었습니다. (가진 것 1장)'));
  /* 상점: 네 가지가 목록에 없고, 어떤 길로도 살 수 없음 */
  await ev("P.gold=1e6;P.aenh=7;P.benh=2;P.baenh=1;drops.length=0;shopTab='buy';renderShop('potion');showUI('shopOv')");await p.waitForTimeout(500);
  const T=await p.evaluate(()=>document.querySelector('#shopL').textContent);ok('상점 목록에 강화 주문서 없음',!/강화 주문서 *보유|축복받은/.test(T));ok('물약과 귀환은 그대로',/마을귀환주문서/.test(T)&&/초급/.test(T));ok('안내 한 줄',T.includes('몬스터를 사냥하면 나와요'));
  await shot('shop');
  const left=await ev("(()=>{const g=P.gold;for(const k of ['enh','aenh','benh','baenh'])buyN('c',k,3);return[g-P.gold,P.enh,P.aenh,P.benh,P.baenh]})()");ok('직접 사기도 막힘, 가진 것은 그대로',JSON.stringify(left)=='[0,1,7,2,1]',JSON.stringify(left));
  ok('다른 물건은 살 수 있음',await ev("(()=>{const n=P.ret;buyN('c','ret',1);return P.ret-n})()")==1);
  /* 강화에 쓰기 */
  await ev("closeUI();INV.bag.push('w_iron');openInv();startPick('w',0);doPick({b:INV.bag.lastIndexOf('w_iron')})");ok('주문서로 강화됨',await ev("P.enh===0&&INV.bag.includes('w_iron+1')"));
  await ev("startPick('w',0)");await p.waitForTimeout(150);ok('없을 때 안내',(await p.evaluate(()=>document.querySelector('#toast').textContent)).includes('몬스터를 사냥하면 나와요'));
  /* 저장과 다시 접속 */
  await ev('save()');await go();ok('다시 접속해도 그대로',await ev("JSON.stringify([P.enh,P.aenh,P.benh,P.baenh])")=='[0,7,2,1]',await ev("JSON.stringify([P.enh,P.aenh,P.benh,P.baenh])"));
  ok('화면 오류 없음',!errs.length,errs.join(' | '));
  await b.close();s.close();process.exit(bad?1:0)});
