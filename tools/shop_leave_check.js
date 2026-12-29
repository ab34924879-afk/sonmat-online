/* b698 (B-308): 가게 안에서 바깥 땅을 누르면 문으로 나가 그곳까지 걸어가는지. 가게마다 설 수 있는 자리 네 곳에서 24방향으로 실제 update()로 걸어 본다.
   실행: NODE_PATH=$(npm root -g) node tools/shop_leave_check.js (서버와 실제 저장 데이터는 쓰지 않음) */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),html=raw.replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
if(html==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'},HOME=path.join(root,'index.html');
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==HOME?html:b)})});
const TEST=`(()=>{P.tut=0;mobs.length=0;const dt=1/30,R=[];
const put=(x,y)=>{SHOPW.tick(0);P.x=x;P.y=y;P.vx=P.vy=0;P.mv=P.pend=P.talk=P.warp=null;P._shopGo=null;groundHold=false;mobHold=target=null;P.hp=maxHp();keys.clear();SHOPW.tick(0)};
const S=NPCS.filter(n=>n.inside&&n.inside.F);for(const n of S){const b=n.inside,F=b.F,o={n:n.name,N:0,out:0,there:0,bad:[]};
 for(const[a,c]of[[F.aC+.35,F.bc],[F.aC+.35,F.b0+.6],[F.aC+.35,F.b1-.6],[(F.aC+F.a1)/2+.2,F.bc]]){const[x,y]=F.W(a,c);if(!free(x,y,.26,false))continue;
  for(let q=0;q<24;q++){const w=q/24*6.283,u=Math.cos(w)*260,v=Math.sin(w)*200,tx=x+u/64+v/32,ty=y+v/32-u/64;if(!free(tx,ty,.26,false)||SHOPW.here()&&0)continue;put(x,y);if(!SHOPW.leave(tx,ty))continue;o.N++;let t=0;for(;t<600&&P.mv;t++)update(dt);
   if(!SHOPW.isIn(b))o.out++;if(Math.hypot(P.x-tx,P.y-ty)<.5)o.there++;else o.bad.push([x,y,tx,ty,P.x,P.y].map(z=>+z.toFixed(1)))}}R.push(o)}
/* 방향키로 끼어들면 멈추고, 가게 안쪽 땅은 예전처럼 걷고, 다른 가게로 바로 들어가기 */
const A=S[0].inside,B=S.find(n=>n!=S[0]&&Math.hypot(n.x-S[0].x,n.y-S[0].y)<25).inside,[ax,ay]=A.F.W(A.F.aC+.35,A.F.bc);
put(ax,ay);SHOPW.leave(B.door.x,B.door.y,B);for(let t=0;t<1500&&!(SHOPW.isIn(B)&&!P.mv);t++)update(dt);const into=SHOPW.isIn(B);
put(ax,ay);SHOPW.leave(ax+9,ay+9);for(let t=0;t<6;t++)update(dt);keys.add('KeyA');update(dt);keys.clear();for(let t=0;t<30;t++)update(dt);const stop=!P.mv;
put(ax,ay);const inside=SHOPW.leave(...A.F.W(A.F.a1-.7,A.F.bc))===false;return{R,into,stop,inside}})()`;
s.listen(0,async()=>{const port=s.address().port,b=await chromium.launch(),p=await(await b.newContext({serviceWorkers:'block'})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;for(const[a,v]of[['af-acct','testacct'],['af-offline','1'],['af-slot','1'],['af-srv','1']])sessionStorage.setItem(a,v);localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
 await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});
 await p.evaluate(()=>__EV("$('nameIn').value='시험용';begin()"));const r=await p.evaluate(x=>__EV(x),TEST);let bad=errs.length+!r.into+!r.stop+!r.inside;
 for(const o of r.R){bad+=o.N-o.out;console.log(`${o.n}: ${o.N}번 중 나감 ${o.out}, 누른 곳까지 ${o.there}`,o.there<o.N?JSON.stringify(o.bad.slice(0,2)):'')}
 console.log('다른 가게로 들어가기',r.into,'· 방향키로 멈추기',r.stop,'· 가게 안은 그대로',r.inside,'· 페이지 오류',errs.length,errs.slice(0,2));await b.close();s.close();process.exit(bad?1:0)});
