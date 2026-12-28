/* 강화 주문서: 상점에서 팔지 않고 몬스터가 떨어뜨리는지 확인 (B-275). 서버와 저장 데이터는 쓰지 않음.
   실행: NODE_PATH=$(npm root -g) node tools/scroll_drop_check.js [port|land|pc]   화면 저장: SHOT=폴더 */
const{chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(path.basename(f)=='index.html'&&path.dirname(f)==path.resolve(root)?html:b)})}).listen(0,async()=>{
  const port=s.address().port,b=await chromium.launch(),kind=process.argv[2]||'port',c=await b.newContext({serviceWorkers:'block',...(kind=='pc'?{viewport:{width:1366,height:768}}:devices[kind=='land'?'Pixel 7 landscape':'Pixel 7'])}),p=await c.newPage();let bad=0;const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
  const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'ok':'NG',t,x)},ev=x=>p.evaluate(x=>__EV(x),x),shot=n=>process.env.SHOT?p.screenshot({path:`${process.env.SHOT}/${kind}-${n}.png`}):0;
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());const go=async()=>{await p.goto(`http://localhost:${port}/index.html?scroll=1`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:60000,polling:200})};
  await go();await ev("$('nameIn').value='새싹';begin()");await p.waitForTimeout(3500);await p.evaluate(()=>document.querySelector('#tutCard .tX')?.click());await p.waitForTimeout(800);
  /* 드롭 확률: 표 전체를 모든 몬스터 종류와 대조. 확률이 아주 낮아서 배수를 키워(일반 2000배, 우두머리 40배) 한 종류마다 6만 번 뽑는다 */
  const T0={wraith:[.002,0],dknight2:[.005,0],mgolem:[.008,0],ghoul:[0,.005],scorp:[0,.01],igolem:[0,.02],kscorp:[.1,.3],dlord:[.3,.6],tgolem:[.5,1]};
  ok('확률표가 정한 값과 같음',await ev('JSON.stringify(SCROLLDROP.T)')==JSON.stringify(T0)&&await ev('SCROLLDROP.mul')==1);
  const rate=await ev(`(()=>{const o={},N=60000,at=k=>mobs.find(m=>m.type==k&&!ISLEDROP.row(m));let zero=0;
    for(const k in MT){const m=at(k)||{type:k,t:MT[k],x:-999,y:-999},boss=!!MT[k].boss,q=SCROLLDROP.T[k];SCROLLDROP.mul=q?(boss?40:2000):1e6;const c={enh:0,aenh:0};for(let i=0;i<(q?N:2000);i++){const r=SCROLLDROP.pick(m);if(r)c[r]++}
      if(q)o[k]=[c.enh/N*100/SCROLLDROP.mul,c.aenh/N*100/SCROLLDROP.mul,!!at(k)];else if(c.enh+c.aenh)zero++}
    /* 솔빛 던전은 그 층에 들어가 있을 때(DLAY 3) 처치하므로 그 상태로 확인 */
    let isle=0,isleN=0,isleT=0,tmp=0;const L0=DLAY;SCROLLDROP.mul=1e6;for(const m of mobs){DLAY=m.lay||0;if(ISLEDROP.row(m)){isleN++;if(SCROLLDROP.T[m.type])isleT++;if(SCROLLDROP.pick(m))isle++}}DLAY=L0;
    for(const k in SCROLLDROP.T){const m=at(k);if(m&&SCROLLDROP.pick(Object.assign(Object.create(m),{tmp:1})))tmp++}
    let like=0;for(const k in SCROLLDROP.T){const m=at(k);if(m&&SCROLLDROP.pick({...m,t:{...MT[k],name:'모습만 빌린 몬스터'}}))like++}
    SCROLLDROP.mul=1;return{o,zero,isle,isleN,isleT,tmp,like}})()`);
  for(const k in T0){const q=rate.o[k];ok('확률 '+k,T0[k].every((v,i)=>Math.abs(q[i]-v)<=v*.12),JSON.stringify(q))}
  ok('표에 없는 몬스터와 우두머리는 0%',!rate.zero);ok('초보 지역은 모두 0% (망령·구울 포함)',!rate.isle&&rate.isleN>0&&rate.isleT>0,`${rate.isleN}마리, 그 가운데 표에 있는 종류 ${rate.isleT}마리`);ok('우두머리가 부른 부하는 0%',!rate.tmp);ok('모습만 빌린 다른 몬스터는 0%',!rate.like);
  /* 한 마리에 합쳐서 한 장까지 */
  ok('한 마리에 한 장까지',await ev(`(()=>{const PUT=SCROLLDROP.book.put;SCROLLDROP.book.put=()=>Promise.resolve();SCROLLDROP.mul=60;const m=mobs.find(m=>m.type=='tgolem')||{type:'tgolem',t:MT.tgolem,x:-999,y:-999};let mx=0;for(let i=0;i<5000;i++){drops.length=0;SCROLLDROP.drop(m);mx=Math.max(mx,drops.length)}drops.length=0;P.sdrop=[];SCROLLDROP.book.put=PUT;SCROLLDROP.mul=1;return mx})()`)==1);
  /* 실제 처치 → 바닥 → 줍기 */
  await ev("window.__R0=SCROLLDROP.pick;SCROLLDROP.pick=()=>'enh';P.enh=0;P.aenh=0;P.sdrop=[];drops.length=0;SCROLLDROP.book.run(o=>o.clear());window.__m=mobs.find(m=>!m.dead&&m.type=='slime'&&!(m.lay>0));P.x=__m.x;P.y=__m.y+1.6;kill(__m)");await p.waitForTimeout(700);
  ok('처치하면 바닥에 나옴',await ev("drops.filter(d=>d.it=='enh').length")==1||await ev('P.enh')==1);await shot('drop');
  await ev("SCROLLDROP.pick=__R0;for(const d of drops)if(d.it=='enh'){P.x=d.x;P.y=d.y}");await p.waitForTimeout(900);
  ok('주우면 한 장',await ev('P.enh')==1,await ev('P.enh'));ok('대화창에 알림',(await p.evaluate(()=>document.querySelector('#log').textContent)).includes('무기 강화 주문서를 얻었습니다. (가진 것 1장)'));
  /* 상점: 네 가지가 목록에 없고, 어떤 길로도 살 수 없음 */
  await ev("P.gold=1e6;P.aenh=7;P.benh=2;P.baenh=1;drops.length=0;shopTab='buy';renderShop('potion');showUI('shopOv')");await p.waitForTimeout(500);
  const T=await p.evaluate(()=>document.querySelector('#shopL').textContent);ok('상점 목록에 강화 주문서 없음',!/강화 주문서 *보유|축복받은/.test(T));ok('물약과 귀환은 그대로',/마을귀환주문서/.test(T)&&/초급/.test(T));ok('안내 한 줄',T.includes('아주 드물게 몬스터에게서 나와요'));
  await shot('shop');
  const left=await ev("(()=>{const g=P.gold;for(const k of ['enh','aenh','benh','baenh'])buyN('c',k,3);return[g-P.gold,P.enh,P.aenh,P.benh,P.baenh]})()");ok('직접 사기도 막힘, 가진 것은 그대로',JSON.stringify(left)=='[0,1,7,2,1]',JSON.stringify(left));
  ok('다른 물건은 살 수 있음',await ev("(()=>{const n=P.ret;buyN('c','ret',1);return P.ret-n})()")==1);
  /* 강화에 쓰기 */
  await ev("closeUI();INV.bag.push('w_iron');openInv();startPick('w',0);doPick({b:INV.bag.lastIndexOf('w_iron')})");ok('주문서로 강화됨',await ev("P.enh===0&&INV.bag.includes('w_iron+1')"));
  await ev("startPick('w',0)");await p.waitForTimeout(150);ok('없을 때 안내',(await p.evaluate(()=>document.querySelector('#toast').textContent)).includes('아주 드물게 몬스터에게서 나와요'));
  /* 축복받은 주문서: 우두머리에게서 안 나오고, 한 장에 안 오름·+1·+2, 장비는 언제나 남음 */
  const bs=await ev(`(()=>{const R0=SCROLLDROP.T;SCROLLDROP.T={};const F=mobs.find(m=>m.type=='scorp');let n=0,o=0;for(const k of['tgolem','flord','gking'])for(let i=0;i<120;i++){drops.length=0;kill({type:k,t:{...MT[k],resp:1},x:F.x,y:F.y,hx:F.x,hy:F.y});for(const d of drops){if(d.it=='benh'||d.it=='baenh')n++;else if(d.k=='item')o++}}drops.length=0;SCROLLDROP.T=R0;return[n,o]})()`);
  ok('우두머리에게서 축복 주문서 안 나옴, 다른 드롭은 나옴',bs[0]===0&&bs[1]>0,JSON.stringify(bs));
  const bl=await ev(`(()=>{const c=[0,0,0,0],i=INV.bag.push('w_iron')-1,b0=P.benh;for(let n=0;n<400;n++){INV.bag[i]='w_iron';P.benh=5;EN.ref={b:i};EN.scroll=true;EN.safe=false;enhance(1);const k=INV.bag[i];c[k&&k.startsWith('w_iron')?+(k.split('+')[1]||0):3]++}INV.bag[i]='w_iron+2';for(let n=0;n<30;n++){if(INV.bag[i]=='w_iron+3')break;P.benh=5;EN.ref={b:i};EN.scroll=true;enhance(1)}const top=INV.bag[i];INV.bag.splice(i,1);EN.ref=null;P.benh=b0;return{c,top}})()`);
  ok('축복 한 장: 안 오름 30%, +1 50%, +2 20%',Math.abs(bl.c[0]-120)<40&&Math.abs(bl.c[1]-200)<42&&Math.abs(bl.c[2]-80)<35&&!bl.c[3],JSON.stringify(bl));ok('축복도 +3에서 멈춤',bl.top=='w_iron+3');
  /* 저장과 다시 접속 */
  await ev('P.sdrop=[];SCROLLDROP.book.run(o=>o.clear()).then(()=>1);save()');await go();ok('다시 접속해도 그대로',await ev("JSON.stringify([P.enh,P.aenh,P.benh,P.baenh])")=='[0,7,2,1]',await ev("JSON.stringify([P.enh,P.aenh,P.benh,P.baenh])"));
  ok('화면 오류 없음',!errs.length,errs.join(' | '));
  await b.close();s.close();process.exit(bad?1:0)});
