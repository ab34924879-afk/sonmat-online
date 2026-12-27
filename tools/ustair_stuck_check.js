/* 던전 안 위층 계단(USTAIR) 끼임 확인. 실행: node tools/ustair_stuck_check.js (서버와 실제 저장 데이터는 쓰지 않음). 다른 버전은 ROOT=폴더, 한 던전만은 ONLY=솔빛, 실패 자리 보기는 V=개수
   계단 8곳마다 둘레 6칸의 설 수 있는 자리에서 실제 update()로 움직여 본다:
   방향키 8방향(다 막히면 끼임), 땅 클릭과 누르고 있기(계단 반대쪽 포함), 멀리 있는 몬스터 클릭.
   계단 둘레에서 멈추거나 맴돌거나, 누르지 않은 계단으로 나가면 실패. 멀리 있는 기둥이나 비석에 막혀 멈춘 것은 세지 않는다 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=process.env.ROOT||path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),html=raw.replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
if(html==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
const TEST=`(()=>{const ONLY=${JSON.stringify(process.env.ONLY||'')},ST=[['지하던전 1층',1,DUP1],['지하던전 2층',1,DUP2],['용기의 탑 2층',2,T1U],['솔빛 던전 1층',3,SUP1],['솔빛 던전 2층',3,SUP2],['서리 던전 1층',4,FU1],['서리 던전 2층',4,FU2],['서리 던전 3층',4,FU3]].filter(s=>s[2]&&(!ONLY||s[0].startsWith(ONLY)));
 const KEYS=[['KeyW'],['KeyW','KeyD'],['KeyD'],['KeyD','KeyS'],['KeyS'],['KeyS','KeyA'],['KeyA'],['KeyA','KeyW']],dt=1/30,out=[];
 let GX=0,GY=0;mobs.length=0;const fr=(x,y)=>free(x,y,.26,false);
 const put=(x,y)=>{P.x=x;P.y=y;P.vx=P.vy=0;P.mv=P.pend=P.warp=null;mobHold=null;target=null;groundHold=false;P.swingT=P.shotT=P.atkCd=0;P.hp=maxHp();keys.clear();dHold=0};
 /* 걸어서 갈 수 있는 자리만: 시작 자리에서 번져 나간 칸(0.2칸 간격) */
 const flood=(g)=>{const S=.2,R=6,m=new Map,qu=[],K=(i,j)=>i+','+j,at=(i,j)=>[g.x+.5+i*S,g.y+.5+j*S];for(const s of[[0,7]]){m.set(K(...s),1);qu.push(s)}while(qu.length){const[i,j]=qu.shift();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b;if(Math.abs(I*S)>R||Math.abs(J*S)>R||m.has(K(I,J))||!fr(...at(I,J)))continue;m.set(K(I,J),1);qu.push([I,J])}}return{L:[...m.keys()].map(s=>{const[i,j]=s.split(',').map(Number);return at(i,j)})}};
 for(const[nm,lay,g]of ST){setLayer(lay);mobs.length=0;const F=flood(g).L,rel=(x,y)=>[+(x-g.x-.5).toFixed(2),+(y-g.y-.5).toFixed(2)];
  const near=F.filter(([x,y])=>{const[a,b]=rel(x,y);return Math.abs(a)<2.3&&b>-2.2&&b<2.3&&!(Math.abs(a)<.5&&b<-.3&&b>-.7)});const r={nm,near:near.length,key:0,keyBad:[],click:0,clickBad:[],hold:0,holdBad:[],mob:0,mobBad:[]};
  for(const[x,y]of near){r.key++;let mx=0;for(const K of KEYS){put(x,y);for(const c of K)keys.add(c);for(let t=0;t<15;t++){update(dt);if(P.warp)break}mx=Math.max(mx,P.warp?9:Math.hypot(P.x-x,P.y-y))}if(mx<.5)r.keyBad.push(rel(x,y))}
  const ring=F.filter(([x,y])=>{const d=Math.hypot(x-g.x-.5,y-g.y-.5);return d>2.6&&d<4.6}),tg=[];for(let a=0;a<12;a++){const w=a/12*6.283,c=ring.map(p=>[Math.hypot(p[0]-g.x-.5-Math.cos(w)*3.4,p[1]-g.y-.5-Math.sin(w)*3.4),p]).sort((a,b)=>a[0]-b[0])[0];if(c&&c[0]<.6)tg.push(c[1])}
  const from=near.filter(([x,y],i)=>{const[a,b]=rel(x,y);return Math.abs(a)<.5&&b<1.6&&b>-.3||i%9==0});
  for(const[x,y]of from)for(const[tx,ty]of tg){
   r.click++;put(x,y);P.mv={x:tx,y:ty};let t=0;for(;t<300&&(P.mv);t++){update(dt);if(P.warp)break}const d=Math.hypot(P.x-tx,P.y-ty);const st=()=>{const[a,b]=rel(P.x,P.y);if(!(Math.abs(a)<1.35&&b<1.4&&b>-1.4))return false;/* 목표 쪽 바로 앞을 계단이 아닌 소품이나 벽이 막았으면 계단 문제가 아님 */const l=Math.hypot(GX-P.x,GY-P.y)||1;for(let k=1;k<=4;k++){const X=P.x+(GX-P.x)/l*k*.1,Y=P.y+(GY-P.y)/l*k*.1;if(USTAIR.hit(X,Y,.26))return true;if(!fr(X,Y)||!fr(P.x,Y)&&!USTAIR.hit(P.x,Y,.26)||!fr(X,P.y)&&!USTAIR.hit(X,P.y,.26))return false}return true};GX=tx;GY=ty;if(P.warp||t>=300||d>.5&&st())r.clickBad.push([rel(x,y),rel(tx,ty),rel(P.x,P.y),t>=300?'맴돎':P.warp?'나감':'멈춤']);
   /* 땅을 누르고 있기: 누른 화면 자리는 그대로이고 주인공이 화면 가운데에 남으므로 목표가 함께 움직인다. 2.5칸을 벗어나거나 계단으로 나가면 통과 */
   r.hold++;put(x,y);{const ox=tx-x,oy=ty-y;let far=0;USTAIR.press?.(tx,ty,0,0);for(t=0;t<240&&!far;t++){groundHold=true;const X=(P.x+ox-P.y-oy)*HW,Y=(P.x+ox+P.y+oy)*HH;holdPos={x:0,y:0};camX=X;camY=Y;const ax=P.x,ay=P.y;update(dt);if(P.warp)far=oy<-2.9*Math.abs(ox)||USTAIR.press?1:2;const[a,b]=rel(P.x,P.y);if(Math.hypot(a,b)>2.2)far=1}groundHold=false;GX=P.x+ox;GY=P.y+oy;if(far==2||!far&&st())r.holdBad.push([rel(x,y),rel(tx,ty),rel(P.x,P.y),far?'나감':'제자리'])}
   r.mob++;put(x,y);const m={x:tx,y:ty,hx:tx,hy:ty,dead:false,t:{name:'시험',hp:9e9,spd:0,r:.3,h:40,atk:0,def:0,cd:9,xp:0,lv:1},hp:9e9,st:'idle',lay,ph:0,cd:9,fl:0,wt:9,lunge:0,ak:0};P.mv={x:tx,y:ty};P.pend=m;t=0;for(;t<300&&P.pend;t++){update(dt);if(P.warp)break}if(P.warp||P.pend&&st())r.mobBad.push([rel(x,y),rel(tx,ty),rel(P.x,P.y),P.warp?'나감':'막힘'])}
  put(g.x+.5,g.y+3);out.push(r)}
 return out})()`;
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[],c=await b.newContext(),p=await c.newPage();
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','1');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
 await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
 await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});
 await p.evaluate(s=>__EV(s),`$('nameIn').value='시험용';begin();P.grad=1;P.lv=20`);
 const R=await p.evaluate(s=>__EV(s),TEST);let bad=0;for(const r of R){bad+=r.keyBad.length+r.clickBad.length+r.holdBad.length+r.mobBad.length;console.log(`${r.nm}: 방향키 끼임 ${r.keyBad.length}/${r.key}, 클릭 이동 실패 ${r.clickBad.length}/${r.click}, 누르고 있기 실패 ${r.holdBad.length}/${r.hold}, 몬스터 클릭 실패 ${r.mobBad.length}/${r.mob}`);if(process.env.V)for(const k of['keyBad','clickBad','holdBad','mobBad'])console.log('  ',k,r[k].slice(0,+process.env.V).map(v=>JSON.stringify(v)).join(' '))}
 console.log('페이지 오류',errs.length,errs.slice(0,3));await b.close();srv.close();process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
