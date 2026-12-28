/* 성장표 확인: 필요 경험치와 몬스터 경험치가 승인표와 같은지, 기존 캐릭터의 레벨과 채운 비율과 재산이 그대로인지,
   서버 저장 검사에 걸리지 않는지. 실행: NODE_PATH=$(npm root -g) node tools/growth_check.js (서버와 실제 저장은 쓰지 않음) */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),{checkSave,xpNeed:OLD}=require('../functions/check');
const hook="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),page=raw.replace(hook,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
if(page==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u=='/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(page)}fs.readFile(path.join(root,u),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TY[path.extname(u)]||'application/octet-stream'});r.end(e?'':b)})});
const KEY='ashen-frontier-proto-v1:testacct';let n=0,bad=0;const T=(t,v,d)=>{n++;if(!v)bad++;console.log(v?'ok  ':'NG  ',t,d===undefined?'':JSON.stringify(d).slice(0,300))},near=(a,b,e=.005)=>Math.abs(a/b-1)<e;
/* 불러온 뒤 저장했을 때 같아야 하는 것 */
const KEEP=['nm','lv','cls','clsLv','gold','pot','pot2','enh','aenh','learn','hpA','hpF','store'];
const read=`(()=>{started=true;const o={lv:P.lv,xp:P.xp,need:xpNeed(P.lv),bar:P.xp/xpNext(),atk:atkTxt(),mhp:maxHp(),mmp:maxMp()};save();o.raw=localStorage.getItem(SKEY);save();o.same=o.raw===localStorage.getItem(SKEY);return o})()`;
const nums=`(()=>{started=true;P.dead=false;P.cls='knight';setLayer(0);const o={need:[1,10,20,38,39,40,49].map(xpNeed),loss:[1,9,10,19,20,29,30,38,39,45].map(L=>{P.lv=L;P.xp=1e6;return deathLoss()}),drop:[],kill:[]};
 for(let L=1;L<=39;L++)for(let m=11;m<39;m++)if(GROW.xp({lv:m+1},L)<GROW.xp({lv:m},L))o.drop.push([L,m]);
 for(let[L,d]of[[12,0],[20,0],[20,5],[30,-6],[15,18],[38,-2]]){const m=mobs.find(m=>!m.t.boss&&!m.dead&&m.t.lv==L+d)||mobs.find(m=>L==38&&!m.t.boss&&!m.dead&&m.t.lv>=33&&(d=m.t.lv-L));if(!m){o.kill.push([L,d]);continue}P.lv=L;P.xp=0;drops.length=0;kill(m);o.kill.push([L,d,P.xp])}
 {const b=mobs.find(m=>m.t.boss&&!m.dead&&m.t.lv<=30);P.lv=39;P.xp=0;kill(b);o.boss=[b.t.lv,P.xp]}
 {const m=mobs.find(m=>!m.t.boss&&!m.dead&&m.t.lv==20);P.lv=20;P.xp=xpNeed(20)-1;kill(m);o.up=[P.lv,P.xp]}
 /* 기사 보완: 방패를 든 기사만 막고, 세 번째 평타만 2배. 다른 직업은 그대로 */
 const e=kn5E();o.kn={};for(const c of['knight','elf','mage']){P.cls=c;let b=0,s=0;for(let i=0;i<3000;i++)if(!KN5.block(100,{...kn5E(),shield:true}))b++;for(let i=0;i<300;i++)s+=KN5.third(1,mobs[0],e);o.kn[c]=[b/3000,s/300]}P.cls='knight';o.bare=KN5.block(100,{...kn5E(),shield:false});o.skill=KN5.third(1.5,mobs[0],e);
 return o})()`;
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];
 const boot=async(s,code)=>{const c=await b.newContext(),p=await c.newPage();await p.addInitScript(([K,S])=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;for(const[k,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','0']])sessionStorage.setItem(k,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}));localStorage.setItem(K,S)},[KEY,s]);
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});const v=await p.evaluate(c=>__EV(c),code);await c.close();return v};
 const ch=(lv,part,o)=>({nm:'시험'+lv,lv,xp:Math.floor(OLD(lv)*part),cls:lv<10?'squire':'knight',clsLv:lv<10?0:10,gold:1234567,pot:33,pot2:7,enh:3,aenh:4,learn:[],hpA:Array(lv-1).fill(12),hpF:lv,store:['a_plate+2','gold:5000'],inv:{bag:['w_iron+3'],eq:{w:'w_knight+3',a:'a_plate+3'}},...o});
 const C=[ch(3,.5),ch(9,.37),ch(10,.999),ch(14,.25),ch(20,.8),ch(30,.9),ch(38,.9999),ch(39,.5),ch(39,.99999),ch(45,.3),ch(49,.7),ch(50,.1)],R=[];
 for(let i=0;i<C.length;i+=4)R.push(...await Promise.all(C.slice(i,i+4).map(s=>boot(JSON.stringify({v:2,slots:[s,null,null]}),read))));
 const L=C.map((s,i)=>({s,o:R[i],a:JSON.parse(R[i].raw).slots[0]}));
 T('레벨이 그대로',L.every(x=>x.o.lv==x.s.lv&&x.a.lv==x.s.lv),L.map(x=>x.o.lv));
 T('39까지 채운 비율이 그대로 (0.1% 안)',L.filter(x=>x.s.lv<=39).every(x=>Math.abs(x.o.bar-x.s.xp/OLD(x.s.lv))<.001),L.map(x=>+x.o.bar.toFixed(4)));
 T('불러온 것만으로 레벨이 오를 만큼 넘치지 않음',L.filter(x=>x.s.lv<=39).every(x=>x.o.xp<x.o.need));
 T('40을 넘은 캐릭터는 경험치 숫자까지 그대로',L.filter(x=>x.s.lv>39).every(x=>x.a.xp===x.s.xp));
 T('저장에 적히는 경험치는 예전 단위 (예전 빌드와 서버가 같은 비율로 읽음)',L.every(x=>Math.abs(x.a.xp-x.s.xp)<=OLD(x.s.lv)*.0005+1e-6));
 T('두 번 저장해도 한 글자도 바뀌지 않음',R.every(o=>o.same));
 T('이름, 직업, 금화, 물약, 주문서, HP 성장, 창고가 그대로',L.every(x=>KEEP.every(k=>x.a[k]===undefined||JSON.stringify(x.a[k])===JSON.stringify(x.s[k]))),L.flatMap(x=>KEEP.filter(k=>x.a[k]!==undefined&&JSON.stringify(x.a[k])!==JSON.stringify(x.s[k])).map(k=>[x.s.lv,k,x.a[k]])));
 T('장비와 강화 수치가 그대로',L.every(x=>JSON.stringify(x.a.inv.bag)==JSON.stringify(x.s.inv.bag)&&x.a.inv.eq.w=='w_knight+3'&&x.a.inv.eq.a=='a_plate+3'));
 const hit=L.map(x=>checkSave(JSON.stringify({v:2,slots:[x.s,null,null]}),x.o.raw,.1).flatMap(h=>h.reasons));T('서버 저장 검사에 하나도 걸리지 않음',!hit.flat().length,hit.flat());
 {const again=await boot(L[5].o.raw,read);T('다시 불러와도 경험치가 같음',again.xp===L[5].o.xp&&again.raw===L[5].o.raw,[again.xp,L[5].o.xp])}
 const o=await boot(JSON.stringify({v:2,slots:[ch(20,0),null,null]}),nums),B=l=>492*1.2**(l-10);
 T('필요 경험치: 1~9는 예전 그대로, 10~39는 승인표',''+o.need.slice(0,5)=='40,820000,18000000,240000000,270000000'&&o.need[5]==OLD(40)&&o.need[6]==OLD(49),o.need);
 T('몬스터 경험치: 같은 레벨과 낮은 몬스터 1.2배, 높은 몬스터 13%씩 10레벨까지',o.kill.every(([l,d,x])=>x&&near(x,d>0?B(l)*1.13**Math.min(10,d):B(l+d))),o.kill);
 T('보스는 같은 레벨의 10배',near(o.boss[1],B(o.boss[0])*10),o.boss);T('더 높은 몬스터가 덜 주는 곳 없음',!o.drop.length);T('레벨이 한 번만 오르고 남은 경험치가 이어짐',o.up[0]==21&&near(o.up[1],B(20)-1),o.up);
 T('쓰러졌을 때 0, 10, 7, 5%, 39는 10%, 40 이상은 0',''+o.loss=='0,0,100000,100000,70000,70000,50000,50000,100000,0',o.loss);
 T('기사: 20% 막기, 세 번째 평타 2배(평균 1.33배), 요정과 법사는 그대로',near(o.kn.knight[0],.2,.15)&&near(o.kn.knight[1],4/3)&&''+o.kn.elf=='0,1'&&''+o.kn.mage=='0,1',o.kn);T('방패가 없으면 막지 않고, 스킬 배수는 그대로',o.bare===100&&o.skill===1.5);
 T('페이지 오류 없음',!errs.length,errs.slice(0,3));console.log(`${n-bad}/${n}`);await b.close();srv.close();process.exit(bad?1:0)})();
