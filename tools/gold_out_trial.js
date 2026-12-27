/* 섬 밖 일반 몬스터 금화 배율 시험판(?goldout=0.4) 확인. 실행: node tools/gold_out_trial.js */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
/* 종류마다 400마리를 쓰러뜨려 바닥에 떨어진 금화의 평균을, 능력치 표의 금화 평균으로 나눔 */
const probe=`(()=>{started=true;P.cls='knight';P.lv=30;P.dead=false;const o={},seen=new Set();for(const m of mobs){const iz=!!ISLEDROP.row(m),k=m.t.name+(iz?' (섬)':'');if(seen.has(k)||!(m.t.gold[1]>0))continue;seen.add(k);let n=0;for(let i=0;i<400;i++){drops.length=0;m.dead=false;const d=DLAY;kill(m);n+=drops.filter(d=>d.k=='gold').reduce((a,d)=>a+d.n,0)}m.dead=false;drops.length=0;o[k]={r:n/400/((m.t.gold[0]+m.t.gold[1])/2),boss:!!m.t.boss,guard:!!m.t.guard,iz,lv:m.t.lv}}return{o,g:Object.values(MT).filter(t=>t.guard).every(t=>!t.gold[1])}})()`;
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];let n=0,ok=0;const T=(t,v,d)=>{n++;if(v)ok++;console.log(v?'ok  ':'NG  ',t,d===undefined?'':JSON.stringify(d))};
 const boot=async q=>{const c=await b.newContext(),p=await c.newPage();await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','1');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${port}/index.html${q}`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});const v=await p.evaluate(c=>__EV(c),probe);await c.close();return v};
 const x=await boot(''),y=await boot('?goldout=0.4'),K=Object.keys(x.o),near=(k,f)=>Math.abs(y.o[k].r/x.o[k].r-f)<.06*Math.max(1,f)+.02;
 const N=K.filter(k=>!x.o[k].iz&&!x.o[k].boss&&!x.o[k].guard),I=K.filter(k=>x.o[k].iz),B=K.filter(k=>!x.o[k].iz&&x.o[k].boss);
 T('섬 밖 일반 몬스터는 모두 0.4배 ('+N.length+'종)',N.length>20&&N.every(k=>near(k,.4)),N.filter(k=>!near(k,.4)).map(k=>[k,x.o[k].r,y.o[k].r]));
 T('섬 밖 레벨 '+Math.min(...N.map(k=>x.o[k].lv))+'부터 적용',N.some(k=>x.o[k].lv<=8));
 T('솔빛 섬 몬스터는 그대로 ('+I.length+'종)',I.length>5&&I.every(k=>near(k,1)),I.filter(k=>!near(k,1)).map(k=>[k,x.o[k].r,y.o[k].r]));
 T('우두머리는 그대로',B.length>3&&B.every(k=>near(k,1)),B);T('경비병은 원래 금화가 없음',x.g&&y.g);
 T('기본은 꺼짐: 섬 밖 금화가 능력치 표 그대로',N.every(k=>Math.abs(x.o[k].r-1)<.06));
 T('페이지 오류 없음',!errs.length,errs);console.log(ok+'/'+n);await b.close();srv.close();process.exit(ok==n?0:1)})();
