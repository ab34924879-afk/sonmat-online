/* 성장 시험판(?wmap3=1&grow5=1) 확인: 숫자가 승인받은 표와 같은지, 진짜 저장에 닿지 않는지, 껐을 때 그대로인지
   쓰는 법: NODE_PATH=$(npm root -g) node tools/growth5_trial.js */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const hook="requestAnimationFrame(loop);\n$('nameIn').value",page=fs.readFileSync(root+'/index.html','utf8').replace(hook,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(page)}
  const f=path.join(root,u);fs.readFile(f,(e,b)=>{if(e||!f.startsWith(root)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':f.endsWith('js')?'text/javascript':f.endsWith('css')?'text/css':'application/octet-stream'});r.end(b)})});
let bad=0,n=0;const T=(name,ok,d='')=>{n++;if(!ok)bad++;console.log(ok?'ok  ':'NG  ',name,d===''?'':JSON.stringify(d).slice(0,400))};
const near=(a,b,e=.005)=>Math.abs(a/b-1)<e;
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,br=await chromium.launch(),errs=[],out=[];
const KEY='ashen-frontier-proto-v1',REAL=JSON.stringify({v:2,slots:[{lv:30,xp:123456789,nm:'진짜',cls:'knight',clsLv:10,gold:777,bag:[],eq:{}},null,null]});
/* real: 진짜 저장 자리에 넣어 두는 값, g5: 시험 저장 자리에 넣는 값 */
async function boot(q,g5,code){const c=await br.newContext(),p=await c.newPage();
  await p.addInitScript(([K,R,G])=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;for(const[k,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','0'],['af-srv','1']])sessionStorage.setItem(k,v);
    localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}));localStorage.setItem('ashen-frontier-accounts:grow5',JSON.stringify({testacct:{}}));localStorage.setItem(K+':testacct',R);if(G)localStorage.setItem(K+':grow5:testacct',G)},[KEY,REAL,g5]);
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>{out.push([q,r.request().url()]);r.abort()});p.on('pageerror',e=>errs.push(q+' '+e.message));
  await p.goto(`http://localhost:${port}/index.html${q}`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});
  const v=await p.evaluate(c=>__EV(c),code);v.real=await p.evaluate(k=>localStorage.getItem(k),KEY+':testacct');await c.close();return v}
const G5=JSON.stringify({v:2,slots:[{lv:30,xp:1000,nm:'시험',cls:'knight',clsLv:10,gold:5,bag:[],eq:{}},null,null]});
const probe=`(()=>{const o={g:!!window.GROW5,lv:P.lv,xp:P.xp,key:SKEY,cloud:CLOUD.on,need:[1,10,20,38].map(xpNeed),loss:[1,9,10,19,20,29,30,38,39].map(L=>{P.lv=L;P.xp=1e6;return deathLoss()})};
  started=true;P.dead=false;setLayer(0);o.kill={};for(const[L,nm]of[[27,'돌이마 들소'],[20,'돌이마 들소'],[30,'돌이마 들소'],[29,'폐허 창지기'],[15,'협곡 파수장'],[39,'협곡 파수장'],[5,'회색 늑대']]){const m=mobs.find(m=>m.t.name==nm&&!m.dead);if(!m){o.kill[L+nm]=null;continue}P.lv=L;P.xp=0;kill(m);o.kill[L+nm]=P.xp}
  P.lv=20;P.xp=xpNeed(20)-1;{const m=mobs.find(m=>m.t.name=='돌이마 들소'&&!m.dead);if(m)kill(m)}o.up=[P.lv,P.xp];save();
  o.drop=[];if(window.GROW5)for(let L=1;L<=39;L++)for(let m=11;m<39;m++)if(GROW5.xp({lv:m+1},L)<GROW5.xp({lv:m},L))o.drop.push([L,m]);
  const HB=window.HUNTBOARD;o.note=HB?['desert','rough','tower1','dun','wa','wb'].map(k=>HB.A[k]?(HB.A[k].fix||HB.A[k]).note:null):null;o.fire=HB.B.find(b=>b.L.includes('nest')).L;{const n0=DAYNIGHT.night;const q=mobs.find(m=>m.t.name=='돌이마 들소'),u=mobs.find(m=>m.type=='gskel'&&!m.t.wt3)||{type:'gskel',t:MT.gskel};let f=null;try{Object.defineProperty(DAYNIGHT,'night',{value:true,configurable:true});f=1}catch(e){}o.ud=[f,!!DAYNIGHT.night,nightUD(q),nightUD(u)]}o.fnote=HB.A.fire.note;return o})()`;
const a=await boot('?wmap3=1&grow5=1',G5,probe),b=await boot('?wmap3=1',null,probe),c=await boot('',null,probe),d=await boot('?grow5=1',null,`({g:!!window.GROW5,lv:P.lv,key:SKEY,cloud:CLOUD.on})`);
T('시험 저장 자리에서만 읽음',a.g&&a.lv===30&&a.xp===1000&&a.key.includes(':grow5'),[a.lv,a.xp]);T('서버 저장이 꺼짐',a.cloud===false&&b.cloud===true);
T('시험판에서 저장해도 진짜 저장은 한 글자도 같음',a.real===REAL);
T('필요 경험치가 승인표와 같음',''+a.need==='1300,820000,18000000,240000000',a.need);
T('사망 경험치 0, 10, 7, 5%, 39는 10%',''+a.loss==='0,0,100000,100000,70000,70000,50000,50000,100000',a.loss);
const B=L=>492*Math.pow(1.2,L-10),k=a.kill;
T('같은 레벨은 1.2배 표',near(k['27돌이마 들소'],B(27)),k);T('낮은 몬스터는 그 몬스터의 값',near(k['30돌이마 들소'],B(27)));
T('7레벨 높으면 내 레벨 값 × 1.13^7',near(k['20돌이마 들소'],B(20)*1.13**7));T('5레벨 높으면 내 레벨 값 × 1.13^5',near(k['29폐허 창지기'],B(29)*1.13**5));
T('24레벨 높아도 10레벨 차이까지만',near(k['15협곡 파수장'],B(15)*1.13**10));T('회색 늑대 120',k['5회색 늑대']===120,k['5회색 늑대']);
T('더 높은 몬스터가 경험치를 덜 주는 곳 없음 (유저 1~39, 몬스터 11~39)',!a.drop.length,a.drop.slice(0,5));
T('레벨이 오르고 남은 경험치가 이어짐',a.up[0]===21&&a.up[1]>0,a.up);
T('22~24, 28~29, 30, 34레벨 안내',/22~24/.test(a.note[0])&&/22~24/.test(a.note[1])&&/28~29/.test(a.note[2])&&/28~29/.test(a.note[3])&&/30부터/.test(a.note[4])&&/34부터/.test(a.note[5]),a.note);
T('밤에도 들소는 언데드가 아니고 거인 해골 전사는 그대로 언데드',a.ud[1]&&!a.ud[2]&&a.ud[3],a.ud);
T('화염의 섬은 레벨 16부터',/레벨 16부터/.test(a.fnote),a.fnote);
T('잿불 마을 게시판에 사막과 거친 땅',a.fire.includes('desert')&&a.fire.includes('rough'),a.fire);
T('성장 시험판을 끄면 필요 경험치와 10% 손실이 그대로',!b.g&&!c.g&&''+b.need===''+c.need&&c.loss[4]===100000&&c.loss[6]===100000,c.need);
T('?wmap3 없이 grow5만 붙이면 켜지지 않음',!d.g&&d.lv===30&&d.cloud===true&&!d.key.includes('grow5'),d);
T('성장 시험판은 로그인과 저장 서버를 부르지 않음',!out.some(([q,u])=>q.includes('wmap3=1&grow5')&&/googleapis|firestore/.test(u)&&!/fonts/.test(u)),out.filter(x=>x[0].includes('grow5')).length);
T('페이지 오류 없음',!errs.length,errs.slice(0,3));console.log(`${n-bad}/${n}`);await br.close();srv.close();process.exitCode=bad?1:0})();
