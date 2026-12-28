/* 사냥터 역할 안내(?huntguide=1) 확인. 실행: node tools/huntguide_trial.js [화면을 저장할 폴더] */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",html=fs.readFileSync(root+'/index.html','utf8').replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
/* 게시판마다 창을 열어 내용을 모으고, 몬스터 능력치·자리·필요 경험치가 그대로인지 볼 지문을 만듦 */
const probe=`(()=>{started=true;P.dead=false;const o={};for(const n of NPCS)if(n.kind=='hunt'){HUNTBOARD.open(n);o[n.hb.t]=document.querySelector('#huntOv .hbL').innerHTML}
 return{o,num:JSON.stringify([MT,XPN,mobs.map(m=>[m.type,m.hx,m.hy])]),names:[...new Set(Object.values(MT).map(t=>t.name))]}})()`;
const strip=h=>h.replace(/<br><span class="hbG">.*?<\/span>/g,'');
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[],out=process.argv[2];let n=0,ok=0;const T=(t,v,d)=>{n++;if(v)ok++;console.log(v?'ok  ':'NG  ',t,d===undefined?'':JSON.stringify(d))};
 const boot=async(q,vp,shots)=>{const c=await b.newContext(vp||{}),p=await c.newPage();await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','1');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${port}/index.html${q}`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});const v=await p.evaluate(c=>__EV(c),probe);
  v.fit=await p.evaluate(()=>{const w=document.querySelector('#huntOv .hbW').getBoundingClientRect(),l=document.querySelector('#huntOv .hbL');return w.left>=0&&w.right<=innerWidth+1&&w.top>=-1&&w.bottom<=innerHeight+1&&l.scrollWidth<=l.clientWidth+1});
  for(const[t,lv,f]of shots||[]){await p.evaluate(([t,lv])=>__EV(`(()=>{P.lv=${lv};HUNTBOARD.open(NPCS.find(n=>n.kind=='hunt'&&n.hb.t=='${t}'))})()`),[t,lv]);await p.evaluate(()=>{const o=document.querySelector('#huntOv');document.documentElement.append(o);o.style.zIndex=2147483647});await p.locator('#huntOv .hbW').screenshot({path:path.join(out,f)})}
  await c.close();return v};
 const cnt=v=>Object.values(v.o).join('').split('class="hbG"').length-1;
 const phone={viewport:{width:915,height:412},hasTouch:true,isMobile:true,deviceScaleFactor:2},tall={viewport:{width:412,height:915},hasTouch:true,isMobile:true,deviceScaleFactor:2};
 const x=await boot(''),y=await boot('?huntguide=1');
 T('기본은 꺼짐: 역할 안내 없음',cnt(x)==0);T('켜면 역할 안내가 보임',cnt(y)>8,cnt(y));
 T('더한 줄을 빼면 원래 안내와 글자까지 같음',Object.keys(x.o).every(k=>strip(y.o[k])==x.o[k]));
 T('몬스터 능력치, 자리, 필요 경험치 그대로',x.num==y.num);
 const u=await boot('?wmap3=1&grow5=1',phone,out&&[['바람항',29,'가로폰-바람항-29레벨-지금.png']]),w=await boot('?wmap3=1&grow5=1&huntguide=1',phone,out&&[['바람항',29,'가로폰-바람항-29레벨.png'],['여명의 마을',16,'가로폰-여명의마을-16레벨.png']]),z=await boot('?wmap3=1&grow5=1&huntguide=1',tall,out&&[['여명의 마을',16,'세로폰-여명의마을-16레벨.png'],['잿불 마을',16,'세로폰-잿불마을-16레벨.png']]);
 T('세계지도 시험판과 함께 켜도 원래 안내 그대로',Object.keys(u.o).every(k=>strip(w.o[k])==u.o[k]),cnt(w));T('세계지도 시험판의 수치도 그대로',u.num==w.num);
 T('사냥터 열 곳이 모두 한 번은 보임',await (async()=>{const G=['빨리 크고 싶을','물약이 모자랄','여럿을 한꺼번에','본토에서 처음','화염의 섬 다음','짐승과 약탈자','금화는 표범','준비한 만큼','고대 거인왕을','거신 골렘이'],all=Object.values(w.o).join('');return G.every(g=>all.includes(g))})());
 T('폰 가로와 세로에서 화면을 벗어나지 않음',w.fit&&z.fit);T('페이지 오류 없음',!errs.length,errs);console.log(ok+'/'+n);await b.close();srv.close();process.exit(ok==n?0:1)})();
