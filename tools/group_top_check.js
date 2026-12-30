/* 집단 전투에서 주인공이 보이는지 시험 (B-344): 궁수, 주술사, 골렘에게 둘러싸인 같은 장면을 예전 순서와 새 순서로 그려, 주인공 그림이 얼마나 그대로 보이는지 견줌.
   12마리보다 적으면 두 순서가 같아야 하고, 그리는 시간이 늘지 않아야 함.
   쓰는 법: NODE_PATH=$(npm root -g) node tools/group_top_check.js [그림을 넣을 폴더]
   로컬 파일만 쓰고 바깥 연결은 모두 막음 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),out=process.argv[2];let ng=0;const T=(n,ok,v)=>{if(!ok)ng++;console.log((ok?'통과 ':'실패 ')+n+' '+JSON.stringify(v===undefined?null:v))};
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},one=(s,a,b)=>{if(s.split(a).length!=2)throw Error('자리 없음: '+a);return s.replace(a,()=>b)};
let html=fs.readFileSync(root+'/index.html','utf8');
html=one(html,"requestAnimationFrame(loop);\n$('nameIn').value","requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
html=one(html,'const group=GROUPTOP&&','const group=window.__gt!==0&&GROUPTOP&&');
html=one(html,'drawPreview();update(dt);','drawPreview();window.__fz||update(dt);');
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(f==root+'/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html)}fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(b)})});
 await new Promise(r=>s.listen(0,r));const port=s.address().port,b=await chromium.launch(),errs=[];
 const run=async(name,o,n)=>{const c=await b.newContext({serviceWorkers:'block',...o}),p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.addInitScript(()=>{for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>u.hostname!='localhost',r=>r.abort());await p.goto(`http://localhost:${port}/index.html${o.hasTouch?'?phone&tod=day':'?tod=day'}`,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:120000});
  const ev=x=>p.evaluate(x=>__EV(x),x);await p.waitForTimeout(500);await ev(`started||begin();closeUI&&closeUI();1`);await p.waitForTimeout(500);
  await ev(`(()=>{P.x=334;P.y=344;mobs.length=0;const ty=['garch','gsham','cgolem'];for(let i=0;i<${n};i++){const type=ty[i%3],a=i/${n}*6.283,r=type=='cgolem'?1.1:3.4,x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;
   mobs.push({type,t:MT[type],x,y,hx:x,hy:y,hp:1e6,st:'chase',wt:0,tx:x,ty:y,cd:9,fl:0,dead:false,die:0,resp:0,face:1,ph:R()*6,aggro:true,lunge:0})}
   window.__keep=setInterval(()=>__EV(window.__fz?'1':'P.hp=1e5;P.dead=false;1'),30);return 1})()`);
  await p.waitForTimeout(5000);
  /* 게임 시계를 멈추고 60분의 1초씩 직접 넘기며, 같은 순간을 두 순서로 그림 */
  await ev('window.__fz=1;for(const m of mobs)m.cd=0;1');const rows=[];for(let i=0;i<26;i++){if(i==12)await ev('doAttack();1');await ev('for(let i=0;i<4;i++){P.hp=1e5;update(1/60)}P.hp=maxHp();shake=0;flashT=0;1');
   rows.push(await ev(`(()=>{const o={n:MVIS.length,shots:eproj.length,sw:+(P.swingT>0)};const see=()=>{const r=HREC;if(!r||r.g)return null;const w=cv.width,h=cv.height,t=document.createElement('canvas');t.width=w;t.height=h;const g=t.getContext('2d',{willReadFrequently:true});g.setTransform(r.M);g.imageSmoothingQuality='high';g.drawImage(r.c,r.sx,0,r.w,r.h,r.dx,r.dy,r.dw,r.dh);const u=document.createElement('canvas');u.width=w;u.height=h;const q=u.getContext('2d',{willReadFrequently:true});q.drawImage(cv,0,0);
     const e=g.getImageData(0,0,w,h).data,a=q.getImageData(0,0,w,h).data;let n=0,k=0;for(let i=0;i<e.length;i+=4)if(e[i+3]>=245){n++;if((Math.abs(e[i]-a[i])+Math.abs(e[i+1]-a[i+1])+Math.abs(e[i+2]-a[i+2]))/3<40)k++}return n?+(k/n).toFixed(3):null};
    for(const g of[0,1]){window.__gt=g;const t=performance.now();for(let i=0;i<4;i++)drawZ();o['ms'+g]=+((performance.now()-t)/4).toFixed(1);o['v'+g]=see();if(${out?1:0})o['p'+g]=cv.toDataURL('image/png')}window.__gt=1;return o})()`))}
  if(out)rows.forEach((r,i)=>{for(const g of[0,1]){fs.writeFileSync(`${out}/${name}-${i}-${g}.png`,Buffer.from(r['p'+g].split(',')[1],'base64'));delete r['p'+g]}});
  await c.close();return rows};
 const PH={viewport:{width:412,height:915},hasTouch:true,isMobile:true,deviceScaleFactor:2},PC={viewport:{width:1366,height:768}},avg=(r,k)=>{const a=r.map(x=>x[k]).filter(x=>x!=null);return a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(3):null};
 const[a,c,d]=await Promise.all([run('phone',PH,18),run('pc',PC,18),run('few',PH,8)]);
if(out)fs.writeFileSync(out+'/rows.json',JSON.stringify([a,c,d]));
 for(const[n,r]of[['폰 18마리',a],['PC 18마리',c]]){const o={전:avg(r,'v0'),후:avg(r,'v1'),최저전:Math.min(...r.map(x=>x.v0)),최저후:Math.min(...r.map(x=>x.v1)),ms:[avg(r,'ms0'),avg(r,'ms1')],n:r[0].n,shots:avg(r,'shots'),휘두름:avg(r,'sw')};const k=r.slice(1,9);o.마법전=avg(k,'v0');o.마법후=avg(k,'v1');T(n+': 마법이 쏟아지는 동안 주인공이 더 잘 보임',o.마법후>o.마법전+.1&&r.every(x=>x.v0==null||x.v1>=x.v0-.03),o);T(n+': 그리는 시간이 그대로',o.ms[1]<o.ms[0]*1.15+.5,o.ms)}
 T('8마리: 예전 순서와 같음',d.every(x=>x.v0==null||Math.abs(x.v0-x.v1)<.03),{전:avg(d,'v0'),후:avg(d,'v1'),n:d[0].n});
 T('페이지 오류 없음',!errs.length,errs.slice(0,2));await b.close();s.close();console.log(ng?`실패 ${ng}개`:'모두 통과');process.exit(ng?1:0)})().catch(e=>{console.error(e);process.exit(2)});
