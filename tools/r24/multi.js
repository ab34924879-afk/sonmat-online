/* 여러 사람이 함께 사냥하는 시험: 브라우저 여러 개를 따로 띄우고, 게임의 실시간 접속 코드(NET)가 보내는 것을 이 파일이 받아 서로에게 전한다.
   node multi.js 출력.jsonl 장면,사람,마릿수,초,시드[,space] ...
   게임 서버, 시험 서버에는 접속하지 않는다. 지연은 60~160ms 로 흉내 낸다.
   몬스터는 지금 게임처럼 사람마다 따로다. 다른 사람은 몬스터가 돌아가야 하는 몸으로 보인다.
   open  : 모두 3칸 안에 모여 각자 자기 무리와 싸운다. 20초 서서, 20초 함께 걸으며, 나머지 서서
   cross : 좁은 길 양쪽에서 두 편으로 나뉘어 무리를 끌고 마주 지나간다 (쫓는 대상이 다른 두 무리)
   block : 한 사람이 좁은 길 한가운데 서 있고, 다른 사람을 쫓는 무리가 그 길을 지나야 한다. 절반 뒤에 비켜 준다
   leave : 싸우는 중에 다른 사람이 접속을 끊었다가 다시 들어온다 */
const L=require('../r21/lib'),fs=require('fs'),path=require('path');const SP=JSON.parse(fs.readFileSync(path.join(__dirname,'../r21/spots.json'))),PA=JSON.parse(fs.readFileSync(path.join(__dirname,'../r21/passes.json')));
const CLS=['knight','elf','mage','knight'];
(async()=>{const[out,...J]=process.argv.slice(2);/* R25_BUILD: 잴 빌드 (이름이나 폴더). 없으면 이 저장소 */const BK=process.env.R25_BUILD||'r25',s=await L.serve(BK);
 for(const j of J){const[sc,N,n,sec,seed,pi]=j.split(','),pass=PA[+(pi||0)],W=[];
  await Promise.all(Array.from({length:+N},async(_,i)=>{const c=await L.open(s.port,`cls=${CLS[i%4]}&g=${i%2?'f':'m'}&lv=30&enh=3&gfx=0&drsmin=1&space=e12`,{seed:+seed*100+i+1,vp:{width:640,height:360}});W[i]=c;c.i=i;
   await c.p.addScriptTag({path:path.join(__dirname,'../r21/rig.js')});await c.p.addScriptTag({path:path.join(__dirname,'../r25/folkin.js')});await c.p.exposeFunction('__out',(m,p,b)=>{p='p'+i+'x';c.sent=(c.sent||0)+1;for(const o of W)if(o&&o!==c&&o.on)setTimeout(()=>o.p.evaluate(a=>window.__in&&__in(...a),[m,p,b]).catch(()=>{}),60+Math.random()*100)});
   await c.p.evaluate(()=>{window.requestAnimationFrame=()=>0;RIG.init();const S=new Map(),Q=QANET;window.__in=(m,u,b)=>{if(m==='DELETE'){S.delete(u);for(const e of Q.es)e._ev('put',{path:'/'+u,data:null});return}if(m==='PUT')S.set(u,b);else S.set(u,Object.assign(S.get(u)||{},b));for(const e of Q.es)e._ev(m==='PUT'?'put':'patch',{path:'/'+u,data:b})};
    const add=Q.es.add.bind(Q.es);Q.es.add=e=>{add(e);setTimeout(()=>{for(const[u,v]of S)e._ev('put',{path:'/'+u,data:v})},5)};
    const f=window.fetch;window.fetch=(u,o={})=>{const m=/\/pres\/[^/]+\/[^/]+\/([^/.]+)\.json/.exec(String(u&&u.url||u));if(m)__out((o.method||'GET').toUpperCase(),0,o.body?JSON.parse(o.body):null);return f(u,o)}});c.on=1}));
  /* 모두 같은 때에 시작 */const t0=Date.now()+1500;
  const R=await Promise.all(W.map(c=>c.p.evaluate(async o=>{const g=s=>window.__qa(s),G=QA.G,P=g('P'),mobs=g('mobs'),NET=G.NET||g('NET'),hyp=Math.hypot,dt=1/30;
   const pass=o.sc==='cross'||o.sc==='block',side=o.i%2,A=o.pass.A,B=o.pass.B,near=(x,y)=>{const q=g(`freeNear(${x},${y})`);return[q.x,q.y]};
   let at=pass?(o.sc==='block'?(o.i===1?[o.pass.x,o.pass.y]:B):side?A:B):[o.open[0]+[0,2.4,-1.2,1.2][o.i],o.open[1]+[0,.6,2.2,-2.2][o.i]];if(o.sc!=='block'||o.i!==1)at=near(at[0]+(pass?(o.i>>1)*.9:0),at[1]);
   QA.clear();G.A.on=false;for(let i=mobs.length;i--;)if(!mobs[i].pk)mobs.splice(i,1);G.place(at[0],at[1]);P.x=at[0];P.y=at[1];const L=[],TY=['orc','gwolf','orca','scorp','orcw'],idle=o.sc==='block'&&o.i>=1;
   const from=pass?(o.sc==='block'?A:side?[A[0]*1.6-B[0]*.6,A[1]*1.6-B[1]*.6]:[B[0]*1.6-A[0]*.6,B[1]*1.6-A[1]*.6]):at;
   const spawn=(k)=>{const C=RIG.cells(from[0],from[1],11).filter(c=>pass&&o.sc!=='block'?c[3]<9&&hyp(c[0]-P.x,c[1]-P.y)>1.6:c[3]>=(o.sc==='block'?0:3));for(let z=C.length-1;z>0;z--){const q=Math.floor(Math.random()*(z+1));[C[z],C[q]]=[C[q],C[z]]}C.sort((a,b)=>Math.floor(a[2]/3)-Math.floor(b[2]/3));for(const c of C){if(k<=0)break;if(!window.__fr(c[0],c[1]))continue;/* 벽 안에 놓지 않는다 */const ty=TY[L.length%(pass?3:5)],S=RIG.shp({type:ty});let ok=true;for(const m of L)if(!m.dead&&Math.abs(m.x-c[0])+Math.abs(m.y-c[1])<5){const u=m.x-c[0],v=m.y-c[1],q=RIG.shp(m);if(hyp((u-v)*32,(u+v)*18.4)<(S.r+S.c+q.r+q.c)*1.1){ok=false;break}}if(!ok)continue;L.push(G.mk(ty,c[0],c[1]));k--}};
   if(!idle)spawn(o.n);
   const narrow=(x,y)=>{const fr=(a,b)=>window.__fr(a,b);for(let k=0;k<16;k++){const a=k*Math.PI/16,c=Math.cos(a),e=Math.sin(a);let l=0,w=0;for(const q of[1,-1]){let r=.1;while(r<=2&&fr(x+c*q*r,y+e*q*r))r+=.1;if(r<=2)w++;l+=r-.1}if(w===2&&l<2)return true}return false};const NW=r=>{if(!r.__n||hyp(r.dx-r.__n[0],r.dy-r.__n[1])>.05)r.__n=[r.dx,r.dy,narrow(r.dx,r.dy)?'좁은길':'넓은곳'];return r.__n[2]};
   const PI=FOLKIN(),HD={};const M=METERX(),Z={사람:o.i,몬스터:L.length,본사람최대:0,본사람최소:9,남의몸에선초:0,남의몸선몬스터:0,잡음:0,때림:0,도착:0,막힌동안도착:0,순간이동사람:0};const D=new Map(),arr=new Set(),BAD=[];let T=0,step=0,cpu=0,mx=0;const h0=g('hurt');window.__cnt=0;if(!window.__hk2){window.__hk2=1;g('hurt=(o=>function(){window.__cnt++;const h=P.hp;const r=o.apply(this,arguments);P.hp=h;P.dead=false;return r})(hurt)')}
   while(Date.now()<o.t0)await new Promise(r=>setTimeout(r,10));const w0=performance.now();let left=false,re=false;
   while(T<o.sec){P.hp=G.maxHp();P.mp=G.maxMp();P.dead=false;P.xp=0;window.__dt=dt;
    /* 캐릭터 움직임 */
    if(o.sc==='open'||o.sc==='leave'){if(T>=20&&T<40){const k=Math.floor((T-20)/5),q=[[4,0],[4,4],[0,4],[0,0]][k];if(!(step%30))P.mv={x:at[0]+q[0],y:at[1]+q[1]}}else fight()}
    if(o.sc==='cross'){/* 5초 싸우고, 건너편으로 걷고, 거기서 싸우고, 25초마다 되돌아온다 */const ph=Math.floor((T+20)/25),go=ph%2?(side?B:A):(side?A:B);if(T>5&&hyp(P.x-go[0],P.y-go[1])>1&&(T+20)%25<16){if(!(step%30)){P.mv={x:go[0],y:go[1]};P.pend=null}}else fight()}
    if(o.sc==='block'&&o.i===1){if(T>o.sec/2){if(!(step%30))P.mv={x:B[0]*1.25-A[0]*.25,y:B[1]*1.25-A[1]*.25}}else{P.x=at[0];P.y=at[1]}}
    if(o.sc==='leave'&&o.i===1){if(T>12&&!left){left=true;NET.leave();window.__off=1}if(T>26&&left&&!re){re=true;window.__off=0}}
    function fight(){if(step%15)return;P.mv=null;let b=null,bd=2.2;for(const m of L){if(m.dead)continue;const d=hyp(m.x-P.x,m.y-P.y);if(d<bd){bd=d;b=m}}if(b)G.hold(b)}
    for(const m of L)if(!m.dead){m.aggro=true;if(m.st!=='chase')m.st='chase'}
    const c0=performance.now();g('update(window.__dt)');const c=performance.now()-c0;cpu+=c;mx=Math.max(mx,c);if(!window.__off)NET.tick(dt);T+=dt;step++;
    const F=NET.list();PI(L.filter(m=>m._sp&&m._sp.in),F,dt,NW);/* 접속이 끊긴 사람까지 넣어 구간별로 센다 */if(T>3){const k=o.sc!=='leave'?'내내':T<12?'끊기기전':T<13.5?null:T<26?'끊긴동안':T<30?null:'돌아온뒤';if(k){const h=HD[k]||(HD[k]=[9,0]);h[0]=Math.min(h[0],F.length);h[1]=Math.max(h[1],F.length)}}if(T>3&&!(o.sc==='leave')){Z.본사람최대=Math.max(Z.본사람최대,F.length);Z.본사람최소=Math.min(Z.본사람최소,F.length)}
    /* 죽은 몬스터는 게임이 제자리에서 다시 살려 내므로 명단에서 뺀다 */for(let i=L.length;i--;)if(L[i].dead){Z.잡음++;const m=L[i];m.resp=1e9;L.splice(i,1)}
    const v0=M.Z.순간이동+M.Z.벽넘음+M.Z.통과;M(L.filter(m=>m._sp&&m._sp.in),dt);if(M.Z.순간이동+M.Z.벽넘음+M.Z.통과>v0&&BAD.length<20)BAD.push([+T.toFixed(1),M.Z.순간이동,M.Z.벽넘음,M.Z.통과,...L.filter(m=>m.__l&&hyp(m.x-m.__l[0],m.y-m.__l[1])>.12).map(m=>[m.type,+hyp(m.x-m.__l[0],m.y-m.__l[1]).toFixed(2),m._sp.h,m._sp.fall?1:0,m._sp.hop?1:0])]);for(const m of L)m.__l=[m.x,m.y];
    for(const m of L){const d=hyp(m.x-P.x,m.y-P.y);if(!idle&&d<3.2&&!arr.has(m)){arr.add(m);Z.도착++;if(o.sc==='block'&&T<o.sec/2)Z.막힌동안도착++}
     /* 다른 사람 몸 안에 선 채로 0.5초 넘게 머무는가 */let hit=0;for(const r of F)if(r.dx!=null&&hyp(m.x-r.dx,m.y-r.dy)<.3&&!m.jz&&!m.act)hit=1;const e=D.get(m)||0;if(hit){D.set(m,e+dt);if(e+dt>.5){Z.남의몸에선초+=dt;if(e<=.5)Z.남의몸선몬스터++}}else D.set(m,0)}
    for(const r of F){if(r.__q&&hyp(r.dx-r.__q[0],r.dy-r.__q[1])>1)Z.순간이동사람++;r.__q=[r.dx,r.dy]}
    if(o.sc==='open'||o.sc==='leave'){const al=L.filter(m=>!m.dead).length;if(al<o.n-3)spawn(o.n-al)}g('drops.length=0;floats.length=0;parts.length=0');
    const ahead=T*1000-(performance.now()-w0);if(ahead>0)await new Promise(r=>setTimeout(r,ahead));else if(!(step%3))await new Promise(r=>setTimeout(r,0))}
   Z.때림=window.__cnt;Z.계산평균ms=+(cpu/step).toFixed(2);Z.계산최대ms=+mx.toFixed(1);Z.실제초=+((performance.now()-w0)/1000).toFixed(1);Z.남의몸에선초=+Z.남의몸에선초.toFixed(1);Z.남은=L.filter(m=>!m.dead).length;Z.먼몬스터=L.filter(m=>!m.dead&&hyp(m.x-P.x,m.y-P.y)>5).length;return{...Z,본사람수:HD,...PI.Z,...M.Z,BAD}},{sc,i:c.i,n:+n,sec:+sec,t0,open:SP.open,pass})));
  R.forEach((r,i)=>{r.보낸수=W[i].sent;r.오류=W[i].err});fs.appendFileSync(out,JSON.stringify({조건:j,빌드:BK,커밋:L.commit(BK),사람들:R})+'\n');console.log(j);for(const r of R)console.log(' ',JSON.stringify(r).replace(/"/g,''));await Promise.all(W.map(c=>c.b.close()))}
 process.exit(0)})().catch(e=>{console.log('ERR',e);process.exit(1)});
