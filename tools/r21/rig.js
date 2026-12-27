/* R21 전투 시험 장치 (게임 화면 안에서 돈다). 게임 코드는 바꾸지 않고, 게임의 계산 함수 update() 를 정해진 간격으로 부르며 밖에서 잰다.
   몸 크기는 world/spacemeta.js 의 그림 폭. 거리비 = 두 몸 사이 화면 거리 ÷ 두 몸이 맞닿는 거리. 0.85 아래면 몸통 겹침(R1~R20 과 같은 기준), 0.5 아래면 깊은 겹침.
   흐름 (게임 시간): 0~50초 서서 싸움, 50~80초 걸어서 도망, 80~180초 서서 싸우며 3초마다 앞줄 한 마리를 죽임. 죽은 몬스터는 2초 뒤 먼 곳에서 다시 걸어온다. */
window.RIG=(()=>{const HW=32,HH=16,YK=1.15,g=s=>window.__qa(s),hyp=Math.hypot,META=window.SPACEMETA;
const P=()=>g('P');let HB=null;/* 때림을 듣는 곳 */
const hook=()=>{if(window.__hk)return;window.__hk=1;window.__blow=(m,k,mag,d)=>HB&&HB(m,k,mag,d);g('hurt=(o=>function(m,k=1,mag=0){const h=P.hp;P.hp=1e6;o(m,k,mag);const d=1e6-P.hp;P.hp=h;window.__blow(m,k,mag,d)})(hurt)')};
const shp=m=>{const q=META[m.type];if(!q)return{r:10,c:0};return m.__sh||(m.__sh=q.long?{r:q.long[0]/2,c:Math.max(0,(q.long[1]-q.long[0])/2)}:{r:q.ground/2,c:0})};
const poseTo=(x,y,c)=>{const p=P(),u=p.x-x,v=p.y-y,X=(u-v)*HW,Y=(u+v)*HH*YK,l=hyp(X,Y)||1;return[X/l*c,Y/l*c]};
const pose=m=>{const c=shp(m).c;if(!c)return[0,0];if(m._sp&&window.SPACE&&SPACE.on)return[m._sp.px,m._sp.py];return poseTo(m.x,m.y,c)};
/* 두 선분 사이 거리 (식이 정확함) */
const seg=(X,Y,p,q)=>{if(!p[0]&&!p[1]&&!q[0]&&!q[1])return hyp(X,Y);const pt=(x,y,a,b)=>{const l=a*a+b*b,t=l?Math.max(-1,Math.min(1,(x*a+y*b)/l)):0;return hyp(x-a*t,y-b*t)};const cr=(a,b,c,d)=>a*d-b*c,D=cr(p[0],p[1],q[0],q[1]);if(Math.abs(D)>1e-9){const s=cr(X,Y,q[0],q[1])/D,t=cr(X,Y,p[0],p[1])/D;if(Math.abs(s)<=1&&Math.abs(t)<=1)return 0}
 return Math.min(pt(X+q[0],Y+q[1],p[0],p[1]),pt(X-q[0],Y-q[1],p[0],p[1]),pt(X-p[0],Y-p[1],q[0],q[1]),pt(X+p[0],Y+p[1],q[0],q[1]))};
const ratio=(ax,ay,pa,A,bx,by,pb,B)=>{const u=bx-ax,v=by-ay,X=(u-v)*HW,Y=(u+v)*HH*YK,n=A.r+B.r;if(hyp(X,Y)-A.c-B.c>n*1.3)return 9;return seg(X,Y,pa,pb)/n};
const free=(x,y)=>window.__fr(x,y);
/* 자리: 캐릭터에게서 걸어서 닿는 땅만, 서로 닿지 않게, 시드로 섞어서 */
const cells=(x,y,S)=>{const K=S*4+1,c=S*2,Z=new Int16Array(K*K).fill(-1),Q=[c*K+c],out=[];Z[Q[0]]=0;for(let h=0;h<Q.length;h++){const k=Q[h],i=k%K,j=k/K|0,X=x+(i-c)/2,Y=y+(j-c)/2;out.push([X,Y,Z[k]/2,hyp(X-x,Y-y)]);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b;if(I<0||J<0||I>=K||J>=K||Z[J*K+I]>=0||!free(x+(I-c)/2,y+(J-c)/2))continue;Z[J*K+I]=Z[k]+1;Q.push(J*K+I)}}return out};
const fits=(t,x,y,L,k)=>{const A=t,pa=poseTo(x,y,A.c);for(const o of L)if(!o.dead&&Math.abs(o.x-x)+Math.abs(o.y-y)<6&&ratio(x,y,pa,A,o.x,o.y,pose(o),shp(o))<k)return false;return true};
async function run(o){hook();const G=QA.G,p=P(),MT=G.MT,dt0=o.jit?null:Math.min(.05,1/o.fps);const mobs=g('mobs');
 QA.clear();g('TELE.length=0;eproj.length=0;parts.length=0;floats.length=0;drops.length=0');G.place(o.x,o.y);p.x=o.x;p.y=o.y;
 for(let i=mobs.length;i--;)if(!mobs[i].pk&&hyp(mobs[i].x-o.x,mobs[i].y-o.y)<70||mobs[i].qa)mobs.splice(i,1);
 const lv=p.lv,CE=cells(o.x,o.y,o.far||17),types=o.type.split('+'),L=[];
 const start=CE.filter(c=>c[3]>=2.6);for(let i=start.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[start[i],start[j]]=[start[j],start[i]]}start.sort((a,b)=>Math.floor(a[2]/3)-Math.floor(b[2]/3));/* 가까운 쪽부터, 같은 거리 안에서는 섞인 순서 */
 for(const c of start){if(L.length>=o.n)break;const ty=types[L.length%types.length],t={type:ty},s=shp(t),x=c[0]+(Math.random()-.5)*.3,y=c[1]+(Math.random()-.5)*.3;if(!free(x,y)||!fits(s,x,y,L,1.12))continue;L.push(G.mk(ty,x,y))}
 const far=CE.filter(c=>c[2]>=7&&c[2]<=15);G.A.on=true;G.A.god=true;
 const Z={마리:L.length,겹침:0,깊은:0,최소비:9,겹침쌍:0,기술중겹침:0,통과:0,벽넘음:0,벽속:0,순간이동:0,발밀림:0,최대발밀림:0,일반공격:0,기술공격:0,사거리밖:0,최대초과:-9,벽너머공격:0,예약중복:0,캐릭터파고듦:0,캐릭터파고듦_걷는중:0,피해:0,기술피해:0,엇박:0};
 const last=new Map(),slide=new Map(),hits=new Map(),pairs=new Map(),EV=[],SG={},SGL=[],REF=[],TR=[],ATK=[],id=new Map(L.map((m,i)=>[m,i])),per=new Map(L.map(m=>[m,{t1:null,dist:0,x0:m.x,y0:m.y,d0:hyp(m.x-p.x,m.y-p.y),app:0,stops:0,mv:0}]));let T=0,step=0,WT=0,WS=0;const ev=(k,...a)=>{if(EV.length<60)EV.push([+T.toFixed(2),k,...a])};
 const E12=window.SPACE&&SPACE.on&&SPACE.mode!=='s',on=!!(window.SPACE&&SPACE.on);
 const base=m=>g('MELEE_STOP')*window.__mf(m)+(window.MOBR&&window.R15FX!==undefined||window.MOBR?MOBR(m):0),lim=m=>E12?Math.max(base(m),1.2):base(m);
 HB=(m,k,mag,d)=>{if(!m||!id.has(m)){Z.피해+=d;return}const D=hyp(m.x-p.x,m.y-p.y);Z.피해+=d;const h=hits.get(m)||[];if(k!==1||m.act||mag||m.t.ranged){/* 날아온 침, 돌진, 도약 */Z.기술공격++;Z.기술피해+=d;return}h.push(T);hits.set(m,h);Z.일반공격++;const e=per.get(m);if(e&&e.t1==null)e.t1=T;/* 때리는 순간 동작이 막 시작했는가 */if(Math.abs((m.ak||0)-1)>1e-9)Z.엇박++;const x=D-lim(m);if(x>Z.최대초과)Z.최대초과=x;if(x>1e-6){Z.사거리밖++;ev('사거리밖',id.get(m),D,lim(m))}if(!window.__los(m.x,m.y,p.x,p.y)){Z.벽너머공격++;ev('벽너머',id.get(m))}};
 const key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c.slice(3).toLowerCase(),bubbles:true}));
 const measure=dt=>{const A=L.filter(m=>!m.dead);const PO=A.map(pose);
  for(let i=0;i<A.length;i++){const m=A[i],l=last.get(m),e=per.get(m),fr=free(m.x,m.y),up=m.jz>0||m.act&&/leap/.test(m.act.k);
   if(l){const d=hyp(m.x-l[0],m.y-l[1]);const sk=m.act||l[3]||m.jz;if(!sk&&d>Math.max(.3,m.t.spd*1.6*3*dt)){Z.순간이동++;ev('순간이동',id.get(m),d)}
     if(!up&&!l[5]&&!fr&&l[4]){Z.벽속++;ev('벽속',id.get(m),m.x,m.y,m.act?m.act.k:'')}
     if(!up&&!l[5]&&d>.02&&l[4]&&fr){let k=0;for(let q=1;q<4;q++)if(!window.__so(l[0]+(m.x-l[0])*q/4,l[1]+(m.y-l[1])*q/4))k++;if(k){Z.벽넘음++;ev('벽넘음',id.get(m))}}
     const sw=m.ak>.05&&l[2]>.05&&!m.act&&!l[3]&&!m.jz&&m.ak<=l[2]+1e-9;if(sw){const s=(slide.get(m)||0)+d;slide.set(m,s);if(s>Z.최대발밀림)Z.최대발밀림=s;if(s>.02&&s-d<=.02){Z.발밀림++;ev('발밀림',id.get(m),s)}}else slide.delete(m);
     e.dist+=d;const mv=d>m.t.spd*dt*.2?1:0;if(e.mv&&!mv)e.sa=T;if(!e.mv&&mv&&e.sa!=null&&T-e.sa<.6&&!m.act&&!m.ak){e.stops++;const ph=T<A1?'서서':T<A2?'도망중':'빈자리때',k=ph+(hyp(m.x-p.x,m.y-p.y)<4?'_가까이':'_멀리');SG[k]=(SG[k]||0)+1;if(o.dbg&&SGL.length<400)SGL.push([+T.toFixed(2),id.get(m),m.type,+(T-e.sa).toFixed(2),+m.x.toFixed(2),+m.y.toFixed(2),m._sp?m._sp.h:'',m._sp&&m._sp.g?m._sp.k:0])}e.mv=mv;m.__vx=d>1e-6?(m.x-l[0])/d:0;m.__vy=d>1e-6?(m.y-l[1])/d:0;m.__v=d/dt;m.__p=[l[0],l[1]];/* 제자리걸음: 2초 동안 0.4칸 넘게 걸었는데 떠난 데서 그 4분의 1도 못 간 때 */if(e.w0==null||T-e.w0>=2){if(e.w0!=null&&!e.wa&&moved>2){WT+=2;if(e.wd>.4&&hyp(m.x-e.wx,m.y-e.wy)<e.wd*.25)WS+=2}e.w0=T;e.wx=m.x;e.wy=m.y;e.wd=0;e.wa=0}e.wd+=d;if(m.act||m.jz)e.wa=1}
   last.set(m,[m.x,m.y,m.ak||0,m.act?1:0,fr,up?1:0]);
   if(!m.jz&&ratio(m.x,m.y,PO[i],shp(m),p.x,p.y,[0,0],{r:13,c:0})<.6){if(moved>.3)Z.캐릭터파고듦_걷는중++;else{Z.캐릭터파고듦++}}}
  const now=new Set();for(let i=0;i<A.length;i++)for(let j=0;j<i;j++){const a=A[i],b=A[j];if(a.jz>0||b.jz>0)continue;const u=b.x-a.x,v=b.y-a.y;if(u*u+v*v>16)continue;const SA=shp(a),SB=shp(b),k=ratio(a.x,a.y,PO[i],SA,b.x,b.y,PO[j],SB);if(k>1.3)continue;const ch=!!(a.act&&/leap|charge/.test(a.act.k)||b.act&&/leap|charge/.test(b.act.k));if(k<Z.최소비)Z.최소비=k;
   if(k<.85){Z.겹침++;const K=id.get(a)*1000+id.get(b);now.add(K);if(!pairs.has(K)){pairs.set(K,T);Z.겹침쌍++;if(ch)Z.기술중겹침++;ev('겹침',id.get(a),id.get(b),+k.toFixed(3),a.act?a.act.k:'',b.act?b.act.k:'')}}if(k<.5)Z.깊은++;
   /* 한 걸음 사이에 서로를 뚫고 자리를 바꿨는가: 상대 위치가 걸은 선분 위에서 가장 가까웠던 거리 */if(a.__p&&b.__p&&!ch){const x0=b.__p[0]-a.__p[0],y0=b.__p[1]-a.__p[1],X0=(x0-y0)*HW,Y0=(x0+y0)*HH*YK,X1=(u-v)*HW,Y1=(u+v)*HH*YK,ex=X1-X0,ey=Y1-Y0,q=ex*ex+ey*ey,t=q?Math.max(0,Math.min(1,-(X0*ex+Y0*ey)/q)):0;if(hyp(X0+ex*t,Y0+ey*t)<(SA.r+SB.r)*.5&&k>=.5){Z.통과++;ev('통과',id.get(a),id.get(b))}}}
  for(const k of pairs.keys())if(!now.has(k))pairs.delete(k);
  if(on&&!(step%3)){const R=A.filter(m=>m._sp&&(m._sp.g||m._sp.h===1)&&!m.jz&&!m.act).map(m=>[m,m._sp.g?[m._sp.g[0],m._sp.g[1],[m._sp.g[2]||0,m._sp.g[3]||0]]:[m.x,m.y,pose(m)]]);for(let i=0;i<R.length;i++)for(let j=0;j<i;j++){const a=R[i],b=R[j];if(Math.abs(a[1][0]-b[1][0])+Math.abs(a[1][1]-b[1][1])<4&&ratio(a[1][0],a[1][1],a[1][2],shp(a[0]),b[1][0],b[1][1],b[1][2],shp(b[0]))<.85){Z.예약중복++;ev('예약중복',id.get(a[0]),id.get(b[0]))}}}};
 const front=()=>L.filter(m=>!m.dead&&(on?m._sp&&m._sp.h===1:hyp(m.x-p.x,m.y-p.y)<=base(m)+.05));
 const sec=o.sec||180,A1=sec*50/180,A2=sec*80/180;let moved=9,hx=p.x,hy=p.y,ref=null,sum=0,cn=0,mx=0,smp=[],lump=[0,0],wait=0,gaps=[],dists=[];let kill=A2+3,walk=-1,seq=['KeyD','KeyS','KeyA','KeyW'],kn=0,comp=0;const w0=performance.now();
 while(T<sec){const dt=dt0||[1/60,1/60,1/30,1/60,.05,1/60,1/45,1/30][step%8];window.__dt=dt;step++;p.hp=G.maxHp();p.lv=lv;p.xp=0;p.dead=false;
  if(T>=A1&&T<A2){const w=Math.floor((T-A1)/((A2-A1)/8));if(w!==walk){if(walk>=0)key(seq[walk%4],0);walk=w;key(seq[walk%4],1)}}else if(walk>=0){key(seq[walk%4],0);walk=-1;G.stop()}
  if(T>=kill&&T<sec-4){kill=T+3;const F=front();if(ref)REF.push(ref);ref=null;if(F.length){const m=F[Math.floor(Math.random()*F.length)];const W=L.filter(q=>q!==m&&!q.dead&&!F.includes(q));ref={t:T,x:m.x,y:m.y,n:F.length,w:W.length,near:W.length?Math.min(...W.map(q=>hyp(q.x-m.x,q.y-m.y))):null,old:new Set(F),claim:null,arr:null};window.__k=m;g('kill(window.__k)');m.resp=1e9;m.__back=T+2;kn++;g('drops.length=0')}}
  for(const m of L)if(m.dead&&m.__back&&T>=m.__back){for(let q=0;q<40;q++){const c=far[Math.floor(Math.random()*far.length)];if(!c)break;const x=c[0],y=c[1];if(!free(x,y)||!fits(shp(m),x,y,L,1.15))continue;Object.assign(m,{dead:false,x,y,hx:x,hy:y,hp:m.t.hp,st:'chase',aggro:true,fl:0,wt:1,die:0,act:null,ak:0,jz:0});m.__back=0;if(on)SPACE.put(m,'spawn');if(!mobs.includes(m))mobs.push(m);last.delete(m);m.__p=null;break}}
  hx=p.x;hy=p.y;const c0=performance.now();g('time+=window.__dt;update(window.__dt)');comp+=performance.now()-c0;T+=dt;if(hyp(p.x-hx,p.y-hy)>.005)moved=0;else moved+=dt;
  for(const m of L)if(!m.dead&&m.st!=='chase'){m.st='chase';m.aggro=true}
  measure(dt);
  if(ref){for(const m of L)if(!m.dead&&!ref.old.has(m)&&m._sp){const s=m._sp;if(ref.claim==null&&(s.g&&s.k===1&&!s.h||s.h===1)){ref.claim=T-ref.t;ref.d=s.g?hyp(m.x-s.g[0],m.y-s.g[1]):0;ref.need=ref.d/m.t.spd}if(ref.arr==null&&s.h===1)ref.arr=T-ref.t}}
  if(T>=smpT(smp)){const A=L.filter(m=>!m.dead);let a=0;for(const m of A){const h=hits.get(m);if(h&&T-h[h.length-1]<m.t.cd*1.15+.3)a++}smp.push([+T.toFixed(1),a,front().length]);if(moved>1){sum+=a;cn++;mx=Math.max(mx,a)}
   const M=A.filter(m=>m.__v>m.t.spd*.3);let pr=0,sm=0;for(let i=0;i<M.length;i++)for(let j=0;j<i;j++)if(hyp(M[i].x-M[j].x,M[i].y-M[j].y)<2.5){pr++;if(M[i].__vx*M[j].__vx+M[i].__vy*M[j].__vy>.996&&Math.abs(M[i].__v-M[j].__v)<.05*M[i].__v)sm++}lump[0]+=sm;lump[1]+=pr;wait+=A.filter(m=>m._sp&&m._sp.h===2).length;
   const F=front();if(moved>3&&F.length>2){const an=F.map(m=>Math.atan2(m.y-p.y,m.x-p.x)).sort((x,y)=>x-y),ga=an.map((v,i)=>((an[(i+1)%an.length]-v)+6.2832)%6.2832),me=ga.reduce((x,y)=>x+y)/ga.length;gaps.push(Math.sqrt(ga.reduce((x,y)=>x+(y-me)**2,0)/ga.length)/me);const ds=F.map(m=>hyp(m.x-p.x,m.y-p.y)),dm=ds.reduce((x,y)=>x+y)/ds.length;dists.push(Math.sqrt(ds.reduce((x,y)=>x+(y-dm)**2,0)/ds.length))}}
  if(o.trace&&!(step%Math.max(1,Math.round(.25/dt))))TR.push([+T.toFixed(2),+p.x.toFixed(2),+p.y.toFixed(2),...L.map(m=>m.dead?0:[+m.x.toFixed(2),+m.y.toFixed(2),m._sp?m._sp.h:0,+(m.ak||0).toFixed(1)])]);
 }
 function smpT(s){return s.length*.5}
 if(ref)REF.push(ref);HB=null;G.stop();const av=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,rn=(v,d=3)=>v==null?null:+v.toFixed(d);
 const RF=REF.filter(r=>T-r.t>5||r.arr!=null),el=RF.filter(r=>r.w>0),still=smp.filter(s=>s[0]>5&&s[0]<A1);
 const first=L.map(m=>per.get(m).t1).filter(v=>v!=null);const R={...Z,최소비:rn(Z.최소비),최대초과:rn(Z.최대초과,4),최대발밀림:rn(Z.최대발밀림,4),때린마리:first.length,첫공격:first.length?rn(Math.min(...first),1):null,동시공격평균:rn(sum/Math.max(1,cn),2),동시공격최대:mx,초당피해:rn(Z.피해/T,1),초당일반:rn((Z.피해-Z.기술피해)/T,1),서서만:rn(av(still.map(s=>s[1])),2),
  죽임:kn,빈자리:el.length,예약1초안:el.filter(r=>r.claim!=null&&r.claim<=1).length,도착5초안:el.filter(r=>r.arr!=null&&r.arr<=5).length,예약초:el.map(r=>rn(r.claim,2)),도착초:el.map(r=>rn(r.arr,2)),빈자리상세:el.filter(r=>!(r.claim<=1&&r.arr<=5)).map(r=>({t:rn(r.t,1),앞:r.n,대기:r.w,가까운:rn(r.near,2),예약:rn(r.claim,2),도착:rn(r.arr,2),길:rn(r.d,2)})),
  같이움직인비율:rn(lump[1]?lump[0]/lump[1]:null),각도간격고르기:rn(av(gaps),2),거리흩어짐:rn(av(dists),3),대기평균:rn(wait/Math.max(1,smp.length),1),가다서기_언제:SG,가다서기_마리당분당:rn(av([...per.values()].map(e=>e.stops))/(T/60),2),제자리걸음비율:rn(WT?WS/WT:0,4),걸은거리평균:rn(av([...per.values()].map(e=>e.dist)),1),계산ms평균:rn(comp/step,3),걸린초:rn((performance.now()-w0)/1000,1),엔진:on?SPACE.mode:'없음',빌드:window.SONMAT_BUILD};
 return{R,EV,SGL,smp:smp.map(s=>[s[1],s[2]]),TR}}
return{run,cells,ratio,shp,pose,init:()=>{window.__fr=g('((x,y)=>free(x,y,.3,true))');window.__so=g('((x,y)=>!solid(x,y))');window.__los=g('((a,b,c,d)=>los(a,b,c,d))');window.__mf=g('(m=>meleeF(m,P))')}}})();
