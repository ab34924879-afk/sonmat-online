/* 사냥터 B 물리 방어 완화 시험판(?wmap3=1&bpd=0.6) 확인. 실행: node tools/world_bpd_trial.js */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
/* 같은 자리에서 500대를 때려 가장 작은 피해를 견줌 (방어 0일 때와의 차이가 방어가 깎은 양) */
const probe=`(()=>{started=true;P.dead=false;setLayer(0);P.lv=36;P.cls='knight';const o={};
 for(const n of['바람갈기 표범','돌어깨 거한','폐허 창지기','협곡 투석꾼','쇠사슬 감시견','무너진 성벽 기사','협곡 파수장']){const m=mobs.find(m=>m.t.name==n),d=m.t.def,f=(def,sp)=>{m.t.def=def;m.dead=false;m.x=m.hx;m.y=m.hy;P.x=m.hx;P.y=m.hy+.6;let b=1e9;for(let i=0;i<500;i++){m.hp=1e7;hit(m,20,sp);const g=1e7-m.hp;if(g>0)b=Math.min(b,g)}parts.length=0;m.t.def=d;return b};
  const z=f(0),a=f(d),s0=f(0,[22,44]),s1=f(d,[22,44]);m.hp=m.t.hp;m.dead=false;o[n]={def:d,pdr:m.t.pdr??null,cut:z-a,magic:s0-s1}}
 const g=mobs.find(m=>!m.t.wt3&&m.t.def>=20);o.old=g.t.pdr??null;return o})()`;
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];let n=0,ok=0;const T=(t,v,d)=>{n++;if(v)ok++;console.log(v?'ok  ':'NG  ',t,d===undefined?'':JSON.stringify(d))};
 const boot=async q=>{const c=await b.newContext(),p=await c.newPage();await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','1');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${port}/index.html${q}`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});const v=await p.evaluate(c=>__EV(c),probe);await c.close();return v};
 const x=await boot('?wmap3=1'),y=await boot('?wmap3=1&bpd=0.6'),B=['폐허 창지기','협곡 투석꾼','쇠사슬 감시견','무너진 성벽 기사','협곡 파수장'];
 T('기본은 꺼짐: 깎는 양이 방어 ÷ 5',B.every(k=>x[k].pdr===null&&x[k].cut===Math.round(x[k].def/5)),x);
 T('켜면 B 다섯 종만 깎는 양이 40% 줄어듦',B.every(k=>y[k].cut===Math.round(y[k].def/5*.6)),y);
 T('방어 숫자는 그대로',B.every(k=>x[k].def===y[k].def));
 T('A의 몬스터와 기존 몬스터는 그대로',['바람갈기 표범','돌어깨 거한'].every(k=>y[k].pdr===null&&y[k].cut===x[k].cut)&&y.old===null);
 T('마법 피해는 방어와 상관없이 그대로',B.every(k=>x[k].magic===0&&y[k].magic===0));
 T('페이지 오류 없음',!errs.length,errs);console.log(ok+'/'+n);await b.close();srv.close();process.exit(ok==n?0:1)})();
