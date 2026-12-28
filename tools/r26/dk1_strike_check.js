/* 지하던전 1층 가장자리 확인. 실행: node tools/dk1_edge_check.js (서버와 실제 저장 데이터는 쓰지 않음). 다른 버전은 ROOT=폴더, 한 부분만은 ONLY=선|이동|돌기|몬스터|길, 실패 자리 보기는 V=개수
   그려진 난간과 벽의 선(world/dk1.js) 전체를 따라가며 실제 update()로 움직여 본다:
   선: 선의 모든 자리에서 주인공이 설 수 있는 가장 가까운 곳까지의 거리. 반 칸을 넘으면 실패 (바위, 기둥이 바로 옆에 있는 자리는 따로 셈)
   이동: 안쪽 2칸에서 난간을 클릭하거나 방향키 8방향으로 밀기. 난간에 못 미쳐 멈추거나, 선 밖으로 나가거나, 어느 쪽으로도 못 움직이면 실패
   돌기: 난간 옆에서 둘레의 먼 곳(난간 밖 포함)을 클릭하거나 누르고 있기. 모서리에 걸려 덜 가면 실패
   몬스터: 난간에 붙은 주인공을 4칸 밖에서 쫓아오기. 선 밖으로 나가거나 닿지 못하면 실패
   길: 설 수 있는 자리가 모두 한 덩어리로 이어지는지 */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=process.env.ROOT||path.join(__dirname,'../..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),html=raw.replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
if(html==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
const PART=(ONLY,k,n)=>`(()=>{setLayer(1);mobs.length=0;const end=176*WSC,dt=1/30,out={},E={T,DUN,N,CAVE,end},IN=(x,y)=>DK1.open(x,y,E),LN=(x,y)=>(DK1.line||DK1.open)(x,y,E),fr=(x,y)=>free(x,y,.26,false);
 const fl=(i,j)=>i>=0&&j>=0&&i<N&&j<end&&DUN[j*N+i]&&T[j*N+i]!==CAVE,pts=[];
 for(let j=380;j<end;j++)for(let i=0;i<N;i++){let e=0,w=0;for(let q=-2;q<=2;q++)for(let p=-2;p<=2;p++)fl(i+p,j+q)?w=1:e=1;if(!e||!w)continue;
  for(let b=0;b<4;b++)for(let a=0;a<4;a++){const u=i+a/4,v=j+b/4,g=LN(u,v);for(const[p,q]of[[.25,0],[0,.25]])if(LN(u+p,v+q)!==g){let lo=0,hi=1;for(let n=0;n<8;n++){const m=(lo+hi)/2;LN(u+p*m,v+q*m)===g?lo=m:hi=m}pts.push([u+p*lo,v+q*lo])}}}
 /* 안쪽 방향, 가장 가까운 설 자리, 옆의 바위나 기둥 */
 const near=(u,v)=>{for(let r=0;r<=2.5;r+=.05)for(let a=0;a<48;a++){const x=u+Math.cos(a*.1309)*r,y=v+Math.sin(a*.1309)*r;if(fr(x,y))return[x,y,r]}return[u,v,9]};
 const prop=(u,v,R)=>{for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const i=(u|0)+a,j=(v|0)+b,q=id(i,j);if(O[q]&&(SOL[O[q]]||roundObjectRadius(O[q]))&&Math.hypot(i+.5-u,j+.5-v)<R)return true}return[DUP1,DDN1].some(s=>Math.hypot(s.x+.5-u,s.y+.5-v)<2)};
 const inward=(u,v)=>{let X=0,Y=0;for(let a=0;a<24;a++){const c=Math.cos(a*.2618),s=Math.sin(a*.2618);if(IN(u+c*.5,v+s*.5)){X+=c;Y+=s}}const l=Math.hypot(X,Y)||1;return[X/l,Y/l]};
 const put=(x,y)=>{P.x=x;P.y=y;P.vx=P.vy=0;P.mv=P.pend=P.warp=null;mobHold=null;target=null;groundHold=false;P.swingT=P.shotT=P.atkCd=0;P.hp=maxHp();P.dead=false;keys.clear();dHold=0};
 const R1=v=>+v.toFixed(2),ONLY=${JSON.stringify(ONLY)},mine=pts.filter((p,i)=>i%${n}===${k});
  /* 걸어서 갈 수 있는 자리만 */
  const S=.1,W=2120,Y0=395,go=new Uint8Array(W*1330);if(ONLY==='몬스터'||ONLY==='돌기'){const s0=freeNear(DUP1.x+.5,DUP1.y+4.5),st=[[Math.round((s0.x-.01)/S),Math.round((s0.y-Y0-.01)/S)]];const at=(i,j)=>{const x=i*S+.01,y=Y0+j*S+.01;return i>=0&&j>=0&&i<W&&j<1330&&!go[j*W+i]&&fr(x,y)};while(st.length){const[i,j]=st.pop();if(go[j*W+i])continue;go[j*W+i]=1;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(at(i+a,j+b))st.push([i+a,j+b])}}
  const reach=(x,y)=>{const i=Math.round((x-.01)/S),j=Math.round((y-Y0-.01)/S);for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(go[(j+b)*W+i+a])return true;return false};
 if(ONLY==='선'){const d=[];out.bad=[];out.prop=0;for(const[u,v]of mine){const m=near(u,v)[2];d.push(m);if(m>.5)prop(u,v,1.35)?out.prop++:out.bad.push([R1(u),R1(v),R1(m)])}out.d=d}
 if(ONLY==='이동'){out.n=out.keys=out.prop=0;out.bad=[];const K=[['KeyW'],['KeyW','KeyD'],['KeyD'],['KeyD','KeyS'],['KeyS'],['KeyS','KeyA'],['KeyA'],['KeyA','KeyW']];
  for(const[u,v]of mine){const[a,b]=inward(u,v);let x=u+a*2,y=v+b*2;if(!fr(x,y)){const m=near(x,y);x=m[0];y=m[1]}let clear=true;for(let t=0;t<=1;t+=.1)if(prop(x+(u-x)*t,y+(v-y)*t,1.35))clear=false;
   put(x,y);P.mv={x:u,y:v};for(let t=0;t<90&&P.mv&&!P.warp;t++){update(dt);if(!IN(P.x,P.y)){out.bad.push(['밖',R1(P.x),R1(P.y)]);break}}
   out.n++;const g=Math.hypot(P.x-u,P.y-v);if(!P.warp&&g>.62&&!clear)out.prop++;else if(!P.warp&&g>.62)out.bad.push(['못 미침',R1(u),R1(v),R1(g)]);if(P.warp){P.warp=null;continue}
   const ex=P.x,ey=P.y;let mx=0;for(const k of K){put(ex,ey);for(const c of k)keys.add(c);for(let t=0;t<15;t++){update(dt);if(P.warp)break;if(!IN(P.x,P.y)){out.bad.push(['밖',R1(P.x),R1(P.y)]);break}}mx=Math.max(mx,P.warp?9:Math.hypot(P.x-ex,P.y-ey));out.keys++}
   if(mx<.5)out.bad.push(['끼임',R1(ex),R1(ey)])}keys.clear()}
 if(ONLY==='돌기'){/* 안쪽에 서서 둘레 12방향, 3칸과 7칸 떨어진 곳(난간 밖 포함)을 누르거나 누르고 있기. 멈춘 자리 둘레 1.5칸에 누른 곳으로 더 가까운 자리가 이어져 있으면 실패 */
  out.n=out.prop=0;out.bad=[];const gain=(tx,ty)=>{/* 멈춘 자리에서 걸어 닿는 둘레 */const S=.15,seen=new Set(),q=[[0,0]],X0=P.x,Y0=P.y;let best=Math.hypot(tx-X0,ty-Y0),b0=best;seen.add('0,0');while(q.length){const[i,j]=q.pop();best=Math.min(best,Math.hypot(tx-X0-i*S,ty-Y0-j*S));for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b,k=I+','+J;if(seen.has(k)||Math.hypot(I*S,J*S)>1.5||!fr(X0+I*S,Y0+J*S)||USTAIR.ok(X0+I*S,Y0+J*S)||Math.hypot(X0+I*S-DDN1.x-.5,Y0+J*S-DDN1.y-.5)<1.2)continue;seen.add(k);q.push([I,J])}}return b0-best};
  for(const[u,v]of mine){const m=near(u,v);if(m[2]>1||!reach(m[0],m[1])||[DUP1,DDN1].some(s=>Math.hypot(s.x+.5-u,s.y+.5-v)<6))continue;for(let w=0;w<12;w++)for(const d of[3,7]){const tx=u+Math.cos(w*.5236)*d,ty=v+Math.sin(w*.5236)*d;if([DUP1,DDN1].some(s=>Math.hypot(s.x+.5-tx,s.y+.5-ty)<5))continue;
   for(const hold of[0,1]){if(hold&&d===7)continue;put(m[0],m[1]);P.mv={x:tx,y:ty};DKWAY.stop();out.n++;let t=0;for(;t<(hold?240:480)&&(P.mv||hold)&&!P.warp;t++){if(hold){groundHold=true;/* 화면이 주인공을 따라가지 않는 것으로 보고 같은 땅을 계속 누름 */holdPos={x:((tx-ty)*HW-camX)*ZM,y:((tx+ty)*HH-camY)*ZM}}update(dt);if(!IN(P.x,P.y)){out.bad.push(['밖',R1(P.x),R1(P.y)]);break}}groundHold=false;if(P.warp){P.warp=null;out.bad.push(['나감',R1(u),R1(v),R1(tx),R1(ty),R1(P.x),R1(P.y),t]);continue}
    const g=gain(tx,ty);if(g>.45)out.bad.push([hold?'덜 감(누르고 있기)':'덜 감(클릭)',R1(u),R1(v),R1(tx),R1(ty),R1(P.x),R1(P.y),R1(g),t])}}}}
 if(ONLY==='몬스터'){out.n=0;out.bad=[];out.prop=0;const L0=LAYS[1];
  for(const[u,v]of mine){const m0=near(u,v);if(m0[2]>1||!reach(m0[0],m0[1])||[DUP1,DDN1].some(s=>Math.hypot(s.x+.5-u,s.y+.5-v)<5))continue;const[a,b]=inward(u,v);
   let s=null;for(let r=4.5;r>2&&!s;r-=.5)for(let w=0;w<9&&!s;w++){const t=(w&1?-1:1)*Math.ceil(w/2)*.35,c=Math.cos(t),z=Math.sin(t),x=u+(a*c-b*z)*r,y=v+(a*z+b*c)*r;if(free(x,y,.3,true)&&los(x,y,m0[0],m0[1]))s=[x,y]}if(!s)continue;
   /* 여섯 마리가 한꺼번에 몰려와도 */
   put(m0[0],m0[1]);mobs.length=0;for(let k=0;k<6;k++){const x=s[0]+(k%3-1)*.7,y=s[1]+((k/3|0)-.5)*.7;if(!k||free(x,y,.3,true)){const X=k?x:s[0],Y=k?y:s[1];mobs.push({type:'skel',t:MT.skel,x:X,y:Y,hx:X,hy:Y,hp:MT.skel.hp,st:'chase',wt:0,tx:X,ty:Y,cd:0,fl:0,dead:false,die:0,resp:0,face:1,ph:0,aggro:true,lunge:0,lay:1})}}
   out.n++;const first=mobs[0];let got=false,off=null;for(let t=0;t<270;t++){P.hp=1e6;P.x=m0[0];P.y=m0[1];update(dt);for(const m of mobs)if(!IN(m.x,m.y))off=[R1(m.x),R1(m.y)];if(mobs.some(m=>m.ak>0/* 새 엔진: 1.2칸에서 실제로 때림 */||Math.hypot(m.x-P.x,m.y-P.y)<=MELEE_STOP*meleeF(m,P)+.05))got=true;if(got&&t>75)break}
   if(off)out.bad.push(['밖',...off]);if(!got)out.bad.push(['못 닿음',R1(u),R1(v),R1(first.x),R1(first.y)]);const st=mobs.filter(m=>!free(m.x,m.y,.25,true)).length;if(st)out.bad.push(['낌',R1(u),R1(v),st])}mobs.length=0}
 if(ONLY==='길'){const S=.25,m=new Uint8Array(1000*700),K=(i,j)=>j*1000+i,at=(i,j)=>[i*S+.01,370+j*S+.01],ok=[];for(let j=0;j<632;j++)for(let i=0;i<900;i++){const p=at(i,j);if(p[1]<end&&DUN[id(p[0]|0,p[1]|0)]&&fr(...p))m[K(i,j)]=1};
  const grp=[];for(let q=0;q<m.length;q++)if(m[q]===1){let n=0;const st=[q];m[q]=2;while(st.length){const c=st.pop();n++;for(const d of[1,-1,1000,-1000])if(m[c+d]===1){m[c+d]=2;st.push(c+d)}}grp.push([n,(q%1000)*S,370+((q/1000)|0)*S])}
  grp.sort((a,b)=>b[0]-a[0]);out.grp=grp}
 return out})()`;
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[],V=+process.env.V||0;let bad=0;
 const open=async()=>{const c=await b.newContext(),p=await c.newPage();
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','1');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}))});
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
  await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'&&window.DK1&&DK1.ready()",null,{timeout:90000,polling:200});
  await p.evaluate(s=>__EV(s),`$('nameIn').value='시험용';begin();P.grad=1;P.lv=39`);return s=>p.evaluate(s=>__EV(s),s)};
 /* 자리 고르기: 선은 전부, 이동은 3곳에 1곳(약 반 칸 간격이 되도록), 몬스터는 12곳에 1곳. 세 화면이 나누어 함께 돈다 */
 const want=['선','길','이동','돌기','몬스터'].filter(k=>!process.env.ONLY||process.env.ONLY===k),step={돌기:(+process.env.STEP||3)*6,이동:+process.env.STEP||3,몬스터:(+process.env.STEP||3)*4},R={},jobs=[];
 for(const k of want){if(step[k])for(let q=0;q<3;q++)jobs.push([k,q*(step[k]/3|0),step[k]]);else jobs.push([k,0,1])}
 await Promise.all([0,1,2].map(async()=>{let ev=null;while(jobs.length){const[k,a,n]=jobs.shift();ev=ev||await open();(R[k]=R[k]||[]).push(await ev(PART(k,a,step[k]?n:1)))}}));
 const sum=(k,f)=>R[k].reduce((s,r)=>s+(r[f]||0),0),show=(k,w)=>{const B=R[k].flatMap(r=>r.bad);bad+=B.length;const c={};for(const x of B){const t=typeof x[0]=='string'?x[0]:'멂';c[t]=(c[t]||0)+1}console.log(w,'실패',B.length,JSON.stringify(c));if(V)for(const x of B.slice(0,V))console.log('  ',JSON.stringify(x))};
 if(R.선){const d=R.선[0].d.sort((a,b)=>a-b),q=p=>d[Math.floor((d.length-1)*p)].toFixed(2);show('선',`선 ${d.length}곳: 설 수 있는 곳까지 가운데값 ${q(.5)}칸, 99% ${q(.99)}, 최대 ${q(1)}, 바위나 기둥 옆 ${R.선[0].prop}곳,`)}
 if(R.이동)show('이동',`이동 ${sum('이동','n')}곳 (방향키 ${sum('이동','keys')}번, 바위나 기둥에 막힘 ${sum('이동','prop')}):`);
 if(R.돌기)show('돌기',`모서리 돌기 ${sum('돌기','n')}번:`);
 if(R.몬스터)show('몬스터',`몬스터 ${sum('몬스터','n')}곳:`);
 if(R.길){const g=R.길[0].grp;console.log(`길: 설 수 있는 덩어리 ${g.length}개, 가장 큰 것 ${g[0][0]}칸/16`,g.length>1?'나머지 '+JSON.stringify(g.slice(1,V+4)):'')}
 console.log('페이지 오류',errs.length,errs.slice(0,3));await b.close();srv.close();process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
