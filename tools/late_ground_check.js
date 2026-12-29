/* 바닥 사진이 늦게 오거나 한 번 실패해도 바닥이 제 모습이 되는지 확인 (빌드 684, B-255). 실행: node tools/late_ground_check.js [desert] (서버와 저장 데이터는 쓰지 않음)
   ROOT=다른폴더 로 이전 빌드를 같은 방법으로 볼 수 있음. SHOT=폴더 면 화면을 저장 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=process.env.ROOT||path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),html=raw.replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
if(html==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
const LATE=/tex\/gd_(dirt|sand|dry|forest|snow|snow2|ice|ash|cobble|ruinst)\.jpg|art\/(look\/)?field\/rl_sand/;
/* 화염의 섬의 바닥은 tex/gd_ 사진, 사막은 art/field/rl_ 그림으로 그려짐 */
const AT=process.argv[2]=='desert'?'[DS.x+12,DS.y+4]':'[IVC.x+14,IVC.y-10]';
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];let n=0,ok=0;const T=(t,v,d)=>{n++;if(v)ok++;console.log(v?'ok  ':'NG  ',t,d===undefined?'':JSON.stringify(d))};
 const run=async mode=>{const c=await b.newContext({viewport:{width:960,height:540},serviceWorkers:'block'}),p=await c.newPage();let open=null;const gate=new Promise(r=>open=r),hit={};
  await p.addInitScript(()=>{sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','1');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());
  await p.route(u=>LATE.test(u.href),async r=>{const u=r.request().url().split('?')[0];hit[u]=(hit[u]||0)+1;if(mode=='late')await gate;if(mode=='fail'&&hit[u]==1)return r.abort();return r.continue().catch(()=>{})});
  p.on('pageerror',e=>errs.push(mode+': '+e.message));const ev=s=>p.evaluate(s=>__EV(s),s);
  await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});
  await ev(`$('nameIn').value='시험용';begin();{const f=freeNear(...${AT});P.x=f.x;P.y=f.y}P.hp=1e6;for(const m of mobs)m.dead=true;1`);
  /* the chunk under the hero, drawn small: a mean colour and how much it varies */
  const look=()=>ev(`(()=>{const[X,Y]=[(P.x-P.y)*HW+OX,(P.x+P.y)*HH],t=GCK.get(gKey(Math.floor(X/GCH),Math.floor(Y/GCH)));if(!t||!t.c.width)return null;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.drawImage(t.c,0,0,128,128);const d=g.getImageData(0,0,128,128).data;const m=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)m[k]+=d[i+k];return{m:m.map(v=>Math.round(v/16384*10)/10),px:Array.from(d).filter((v,i)=>i%4==0),n:GTX.n,j:!!GJOB}})()`);
  const settle=async ms=>{let a=null,q=0,t=Date.now();while(Date.now()-t<ms){await p.waitForTimeout(700);const l=await look();if(l&&!l.j&&a&&l.px.every((v,i)=>v==a.px[i])){if(++q>=3)return l}else q=0;a=l}return a};
  const first=await settle(30000);let last=first;if(mode=='late'){open();await p.waitForTimeout(1500);last=await settle(25000)}if(mode=='fail'){await p.waitForTimeout(1500);last=await settle(25000)}
  if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/${mode}.png`});await c.close();return{first,last}};
 const D=(a,b)=>a.px.reduce((s,v,i)=>s+Math.abs(v-b.px[i]),0)/a.px.length;
 const[ref,late,fail]=await Promise.all([run('ref'),run('late'),run('fail')]);
 T('시험 조건: 사진이 없을 때는 모습이 다름',D(late.first,ref.last)>1.5,[D(late.first,ref.last),late.first.m,ref.last.m]);
 T('사진이 늦게 와도 제 모습이 됨',D(late.last,ref.last)<.6,[D(late.last,ref.last),late.last.m]);
 T('첫 내려받기가 실패해도 제 모습이 됨',D(fail.last,ref.last)<.6,[D(fail.last,ref.last),fail.last.m]);
 T('페이지 오류 없음',!errs.length,errs);console.log(ok+'/'+n);await b.close();srv.close();process.exit(ok==n?0:1)})().catch(e=>{console.error(e);process.exit(1)});
