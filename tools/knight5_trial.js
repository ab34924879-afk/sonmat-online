/* 기사 보완 시험판(?wmap3=1&grow5=1&kn5=1) 확인: 세 가지가 정한 대로 도는지, 결투와 다른 직업에는 없는지, 껐을 때 그대로인지
   쓰는 법: NODE_PATH=$(npm root -g) node tools/knight5_trial.js */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const hook="requestAnimationFrame(loop);\n$('nameIn').value",page=fs.readFileSync(root+'/index.html','utf8').replace(hook,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u==='/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(page)}
  const f=path.join(root,u);fs.readFile(f,(e,b)=>{if(e||!f.startsWith(root)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':f.endsWith('js')?'text/javascript':f.endsWith('css')?'text/css':'application/octet-stream'});r.end(b)})});
let bad=0,n=0;const T=(name,ok,d='')=>{n++;if(!ok)bad++;console.log(ok?'ok  ':'NG  ',name,d===''?'':JSON.stringify(d).slice(0,400))},near=(a,b,e)=>Math.abs(a/b-1)<e;
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,br=await chromium.launch(),errs=[];
const slot=JSON.stringify({v:2,slots:[{lv:30,xp:1000,nm:'시험',cls:'knight',clsLv:10,gold:5,bag:[],eq:{}},null,null]}),KEY='ashen-frontier-proto-v1';
async function boot(q,code){const c=await br.newContext(),p=await c.newPage();
  await p.addInitScript(([K,S])=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;for(const[k,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','0'],['af-srv','1']])sessionStorage.setItem(k,v);
    for(const g of['',':grow5']){localStorage.setItem('ashen-frontier-accounts'+g,JSON.stringify({testacct:{}}));localStorage.setItem(K+g+':testacct',S)}},[KEY,slot]);
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(q+' '+e.message));
  await p.goto(`http://localhost:${port}/index.html${q}`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});
  const v=await p.evaluate(c=>__EV(c),code);await c.close();return v}
/* 4,000번 맞고, 평타와 기술을 때리고, 다가가는 속도를 잰다 */
const probe=`(()=>{const o={k:!!window.KN5};started=true;P.dead=false;setLayer(0);
  const mk=x=>{const m=mobs.find(m=>!m.dead&&!m.t.boss&&!m.lay);m.x=P.x+x;m.y=P.y;m.hp=1e9;return m};
  const take=(cls,sh)=>{P.cls=cls;INV.eq.sh=sh;const m=mk(1);let n0=0,sum=0;const M=maxHp();for(let i=0;i<4000;i++){P.hp=M*.5;hurt(m,.05);const d=M*.5-P.hp;if(d<0){n0++;o.heal=-d/M}sum+=d}return[n0/4000,sum]};
  o.kn=take('knight','sh_kite');o.no=take('knight',null);o.elf=take('elf',null);
  const swing=(cls,mult)=>{P.cls=cls;INV.eq.sh=null;INV.eq.w=null;const m=mk(1),a=[0,0,0];for(let i=0;i<3000;i++){m.hp=1e9;m.dead=false;hit(m,mult);a[i%3]+=1e9-m.hp}return a.map(v=>+(v/a[0]).toFixed(2))};
  o.sw=swing('knight',1);o.sk=swing('knight',1.6);o.se=swing('elf',1);
  const run=(cls,duel)=>{P.cls=cls;P.hp=maxHp();const m=mk(6);if(duel)m.duel=1;target=m;P.pend=m;P.mv={x:m.x,y:m.y};const v=[];if(window.KN5){for(let i=0;i<40;i++){KN5.tick(.1,kn5E());v.push(KN5.mv())}}delete m.duel;target=null;P.pend=null;P.mv=null;return v};
  o.runE=run('elf');o.runD=run('knight',1);o.run=run('knight');
  if(window.KN5){const D=window.DUEL;window.DUEL={on:true,busy:()=>true};P.cls='knight';o.duel=[0,1,2,3,4,5].map(()=>KN5.third(1,{x:0,y:0},kn5E()));let b=0;for(let i=0;i<500;i++)if(KN5.block(10,{...kn5E(),shield:true})!==10)b++;o.duelB=b;window.DUEL=D}
  return o})()`;
const on=await boot('?wmap3=1&grow5=1&kn5=1',probe),off=await boot('?wmap3=1&grow5=1',probe),alone=await boot('?kn5=1','({k:!!window.KN5})'),half=await boot('?wmap3=1&kn5=1','({k:!!window.KN5})');
T('켜짐과 꺼짐',on.k&&!off.k&&!alone.k&&!half.k);
T('방패를 들면 20% 안팎으로 막음',Math.abs(on.kn[0]-.2)<.02,on.kn[0]);T('막으면 최대 HP의 2% 회복',near(on.heal,.02,.05),on.heal);
T('방패가 없는 기사와 요정은 막지 않음',on.no[0]===0&&on.elf[0]===0);T('끄면 막기 없음',off.kn[0]===0);
T('평타는 세 번에 한 번 2배',on.sw.some(v=>v>1.5||v<.7),on.sw);T('기술과 요정의 화살은 그대로',on.sk.every(v=>near(v,1,.1))&&on.se.every(v=>near(v,1,.1)),[on.sk,on.se]);T('끄면 평타도 그대로',off.sw.every(v=>near(v,1,.1)),off.sw);
T('돌진은 0.5초쯤, 3초에 한 번',on.run.filter(v=>v>1).length>=9&&on.run.filter(v=>v>1).length<=12,on.run.join());T('요정과 결투 상대에게는 돌진 없음',on.runE.every(v=>v===1)&&on.runD.every(v=>v===1));
T('결투 중에는 막기와 강한 타격 없음',on.duel.every(v=>v===1)&&on.duelB===0);
T('요정이 받는 피해는 켜도 꺼도 같음',on.elf[1]>0&&near(on.elf[1],off.elf[1],.02),[on.elf[1],off.elf[1]]);
T('페이지 오류 없음',!errs.length,errs.slice(0,3));console.log(`${n-bad}/${n}`);await br.close();srv.close();process.exitCode=bad?1:0})();
