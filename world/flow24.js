'use strict';
/* R24 시험: 좁은 길의 차례. 손님은 몬스터뿐이고, 캐릭터는 건드리지 않는다.
   예약표를 따로 들고 있지 않는다. 걸음마다 지금 그 자리에 있는 몬스터만 보고 다시 세므로 죽음, 부활, 층 이동, 순간이동 뒤에 남을 것이 없다.
   규칙
   1. 한 번에 한 방향만 지난다. 같은 방향은 몇 마리든 함께 지나고 사이 간격은 엔진의 회피가 지킨다.
   2. 반대쪽이 기다리면 차례는 turn 초를 넘지 않는다. 그 뒤로는 새로 들이지 않고, 안이 비면 방향이 바뀐다.
   3. 차례가 아닌 몬스터는 어귀에서 wait 칸 밖에 서고, 안에 있으면 물러난다.
   4. 지나는 몬스터 앞에 선 반대쪽 몬스터는 옆으로 비킨다 (엔진의 room4, 걸음 속도로). */
class Way24{
  constructor(o={}){this.zone=o.zone??1.6;this.wait=o.wait??2.8;this.ask=o.ask??5;this.turn=o.turn??6;this.r=0;this.since=0;this.closing=false;this.try=3;this.st=new Map();this.stat={바뀜:0,물러남:0,비킴:0}}
  /* L: [{m,s,dir}] s = 가운데까지 남은 길(지나면 음수), dir = 1 | -1 */
  tick(now,L,jam=0){const st=this.st;/* 긴 길은 목의 가운데만이 아니라 좁은 곳 전체가 한 방향이다: far, near = 저쪽과 이쪽 끝까지의 길이 */const wf=Math.max(this.wait,(this.far||0)+1.2),wn=Math.max(this.wait,(this.near||0)+1.2),zf=Math.max(this.zone,this.far||0),zn=Math.max(this.zone,this.near||0),WT=d=>d>0?wf:wn,ZN=d=>d>0?zn:zf,X=this.ask-this.wait;st.clear();let in1=0,in_=0,q1=0,q_=0,n1=1e9,n_=1e9;
    for(const e of L){if(e.idle)continue;/* 길목 밖에서 4초 넘게 못 움직이는 몬스터(캐릭터에게 막힌 것 등)는 차례를 붙들지 못한다 */const Z=ZN(e.dir),W=WT(e.dir),c=e.s>-Z&&e.s<W,q=e.s>=W&&e.s<W+X;if(e.dir>0){if(c)in1++;if(q)q1++;if(c||q)n1=Math.min(n1,Math.abs(e.s))}else{if(c)in_++;if(q)q_++;if(c||q)n_=Math.min(n_,Math.abs(e.s))}}
    let r=this.r;const I=d=>d>0?in1:in_,Q=d=>d>0?q1:q_;
    if(r&&!I(r)&&!Q(r))r=0;if(!in1||!in_)this.try=3;
    if(!r){const a=in1+q1,b=in_+q_;r=a&&b?in1!==in_?(in1>in_?1:-1):n1<=n_?1:-1:a?1:b?-1:0;this.since=now;this.closing=false}
    else if(I(-r)||Q(-r)){if(!this.closing&&now-this.since>this.turn)this.closing=true;if(this.closing&&!I(r)){r=-r;this.since=now;this.closing=false;this.stat.바뀜++}}
    else{this.closing=false;this.since=now}
    /* 둘이 안에서 마주쳤다: 가운데를 이미 지난 쪽이 먼저 나간다 */
    if(r&&I(r)&&!I(-r)&&Q(-r)&&jam>this.try+3){/* 안에 든 쪽이 앞이 막혀 나가지도 못한다: 물러나고 반대쪽부터 */this.try=Math.min(9,this.try+1.5);r=-r;this.since=now;this.closing=false;this.stat.바뀜++}
    else if(r&&in1&&in_){let a=0,b=0;for(const e of L)if(e.s>-ZN(e.dir)&&e.s<0){if(e.dir===r)a++;else b++}if(b&&!a||jam>this.try/* 그래도 서로 못 가면 물러날 쪽을 바꿔 본다. 바꿀 때마다 조금 더 오래 */){if(jam>this.try)this.try=Math.min(9,this.try+1.5);r=-r;this.since=now;this.closing=false;this.stat.바뀜++}}
    this.r=r;
    for(const e of L){const Z=ZN(e.dir),W=WT(e.dir);if(e.idle||!(e.s<W+X)||e.s<-Z-4.4)continue;if(e.dir===r||e.s<=-Z)st.set(e.m,e.dir===r&&this.closing&&e.s>=W?3:1);else st.set(e.m,e.s<W?2:3)}}
  /* 0 상관없음, 1 지난다, 2 물러난다, 3 기다린다 */
  hold(d){return Math.max(this.wait,((d>0?this.far:this.near)||0)+1.2)}
  of(m){return this.st.get(m)||0}
}

/* ---------- 게임에 잇는 곳 ----------
   마주 오는 두 무리(쫓는 몬스터와 제자리로 돌아가는 몬스터)가 함께 있을 때만 일한다. 한쪽만 있으면 아무것도 하지 않으므로 보통의 싸움은 R22 와 같다.
   캐릭터 둘레 32칸을 0.25칸 간격으로 읽어 좁은 길을 찾는다. 여러 걸음에 나눠 읽고, 캐릭터가 멀리 가거나 층이 바뀌면 다시 읽는다. */
const hyp24=Math.hypot;
class Map24{
  constructor(W=128){this.W=W;this.cell=new Uint8Array(W*W);this.cl=new Int16Array(W*W);this.row=1e9;this.ready=false;this.Q=Array.from({length:8},()=>[])}
  begin(x,y,lay){this.x0=Math.round(x*4)-this.W/2;this.y0=Math.round(y*4)-this.W/2;this.hx=x;this.hy=y;this.lay=lay;this.row=0;this.ready=false}
  read(free,n){const W=this.W;for(;n-->0&&this.row<W;this.row++)for(let i=0;i<W;i++)this.cell[this.row*W+i]=free((this.x0+i)/4,(this.y0+this.row)/4)?1:0;return this.row>=W}
  at(x,y){const i=Math.round(x*4)-this.x0,j=Math.round(y*4)-this.y0;return i<1||j<1||i>=this.W-1||j>=this.W-1?-1:j*this.W+i}
  px(k){return(this.x0+k%this.W)/4}
  py(k){return(this.y0+(k/this.W|0))/4}
  /* 걸어서 잰 거리 (0.05칸 단위). cut: 그 둘레를 막고 잰다 */
  field(out,k0,cut,cx,cy){const W=this.W,c=this.cell,Q=this.Q;out.fill(32767);for(const q of Q)q.length=0;const K=k0.length>=0?k0:[k0];for(const k of K){out[k]=0;Q[0].push(k)}let left=K.length;const r2=cut*cut,D=[1,-1,W,-W,W+1,W-1,1-W,-W-1];
    for(let d=0;left>0;d++){const q=Q[d&7];for(let h=0;h<q.length;h++){const k=q[h];left--;if(out[k]!==d)continue;const x=k%W,y=k/W|0;if(x<1||y<1||x>=W-1||y>=W-1)continue;for(let a=0;a<8;a++){const j=k+D[a],e=d+(a<4?5:7);if(!c[j]||out[j]<=e||a>3&&(!c[k+(D[a]>0?W:-W)]||!c[k+(((D[a]%W)+W+1)%W===2||D[a]===1-W?1:-1)]))continue;if(cut){const u=this.px(j)-cx,v=this.py(j)-cy;if(u*u+v*v<r2)continue}out[j]=e;Q[e&7].push(j);left++}}q.length=0}return out}
  val(F,x,y){const k=this.at(x,y);if(k<0)return 1e9;let d=F[k];if(d>=32767){const W=this.W;for(const j of[1,-1,W,-W,W+1,W-1,1-W,-W-1])if(F[k+j]<32767)d=Math.min(d,F[k+j]+6)}return d>=32767?1e9:d/20}
  /* 좁은 길: 벽에서 6칸(1.5타일) 넘게 떨어진 곳이 넓은 곳이고, 서로 다른 넓은 곳을 잇는 목이 좁은 길이다.
     갈림길 한가운데의 작은 빈터는 넓은 곳으로 치지 않는다 (R23 의 갈림길 시험이 실패한 까닭) */
  passes(){const g=this.scan();for(;;){const v=g.next();if(v.done)return v.value}}
  /* 같은 일을 조각으로 나눠 한다. 한 조각은 약 1,500칸이라 한 걸음이 길어지지 않는다 */
  *scan(){let w=0;const W=this.W,n=W*W,c=this.cell,d=this.cl,WD=6,q=new Int32Array(n);let t=0;for(let i=0;i<n;i++){if(!(++w%4000))yield;const x=i%W,y=i/W|0;if(!c[i]||x<1||y<1||x>=W-1||y>=W-1){d[i]=0;q[t++]=i}else d[i]=32767}
    const D=[1,-1,W,-W];for(let h=0;h<t;h++){if(!(++w%1500))yield;const k=q[h],x=k%W;for(let a=0;a<4;a++){const j=k+D[a];if(j<0||j>=n||a===0&&x===W-1||a===1&&x===0||!c[j]||d[j]<=d[k]+1)continue;d[j]=d[k]+1;q[t++]=j}}
    const R=new Int16Array(n).fill(-1);let rn=0;for(let i=0;i<n;i++)if(d[i]>=WD&&R[i]<0){let h=0,e=1;q[0]=i;R[i]=rn;while(h<e){if(!(++w%1500))yield;const k=q[h++];for(const a of D){const j=k+a;if(d[j]>=WD&&R[j]<0){R[j]=rn;q[e++]=j}}}if(e<20){for(let k=0;k<e;k++)R[q[k]]=-2}else rn++}
    /* 넓은 곳들이 물길처럼 번져 서로 만나는 곳을 찾는다. 벽에서 먼 칸부터 번지므로 만나는 자리가 목의 가장 좁은 곳이다.
       같은 넓은 곳에서 나온 물이라도 서로 멀리(2칸) 떨어진 데서 왔으면 두 끝이 한곳에 이어진 길이다 */
    const L=R.slice(),T=new Int32Array(n),B=[];for(let i=0;i<=WD;i++)B.push([]);const out=[];for(let i=0;i<n;i++){if(L[i]===-2)L[i]=-1;if(L[i]>=0){T[i]=i;B[WD].push(i)}}
    const apart=(a,b)=>hyp24(a%W-b%W,(a/W|0)-(b/W|0));
    for(let lv=WD;lv>=1;lv--){const b=B[lv];for(let h=0;h<b.length;h++){if(!(++w%1500))yield;const k=b[h],x=k%W,y=k/W|0;if(x<1||y<1||x>=W-1||y>=W-1)continue;for(const a of D){const j=k+a;if(!c[j])continue;if(L[j]<0){L[j]=L[k];T[j]=T[k];B[Math.min(lv,d[j])].push(j)}else if(d[j]<WD&&d[k]<WD&&(L[j]!==L[k]||apart(T[j],T[k])>8)&&!out.some(o=>apart(o.k,k)<8))out.push({k,w:Math.min(d[k],d[j])})}}}
    return out.map(o=>{/* 목의 한가운데: 0.75칸 안에서 벽에서 가장 먼 칸 */let b=o.k;for(let j=-3;j<4;j++)for(let i=-3;i<4;i++){const k=o.k+j*W+i;if(k>=0&&k<n&&d[k]>d[b]&&d[k]<=o.w+1)b=k}return{x:this.px(b),y:this.py(b),k:b,w:Math.max(.5,(2*d[b]-1)/4+.3)}})}
}
const flow24=(S,G,O={})=>{const M=new Map24(O.size||128),n2=M.W*M.W,DH=new Int16Array(n2);let L=[],gen=null,now=0,dt=0,busy=false,hx=1e9,hy=1e9,hk=-1,fx=1e9,fy=1e9,ms=0,last=-9;const E=new Map(),st={읽음:0,통로:0,켜짐:0,길비움:0,비킴:0,물러남:0,바뀜:0},CLR=5,LAG=.6,GROW=1.5,MAXG=7;
  const reset=()=>{gen=null;L=[];E.clear();M.row=1e9;M.ready=false;fx=1e9},hd=()=>G.P;
  const pick=(m,f)=>{const f0=f(m.x,m.y);let b=null,bs=f0+.05;for(let k=0;k<12;k++){const u=Math.cos(k*Math.PI/6),v=Math.sin(k*Math.PI/6),X=m.x+u*.6,Y=m.y+v*.6;if(!G.free(X,Y))continue;const s=f(X,Y);if(s<1e8&&s>bs){bs=s;b=[u,v]}}return b};
  /* 캐릭터에게서 잴 때 이 길목을 막으면 훨씬 멀어지는 곳이 저쪽이다 */
  const far=(q,x,y)=>{const a=M.val(DH,x,y);if(a>=1e9)return-1;if(hyp24(x-q.x,y-q.y)<q.w/2+.7)return a>q.h?1:0;return M.val(q.B,x,y)>a+1.2?1:0};
  /* 좁은 곳이 양쪽으로 어디까지인가: 저쪽과 이쪽에서 가장 가까운 넓은 곳까지의 길. 6칸까지만 */
  const ends=q=>{let a=120,b=120;const C=q.C,B=q.B,d=M.cl;for(let k=0;k<n2;k++){const c=C[k];if(c<a||c<b){if(d[k]<5||c>120)continue;if(DH[k]>=32767)continue;if(B[k]>DH[k]+24){if(c<a)a=c}else if(c<b)b=c}}q.way.far=a/20;q.way.near=b/20};
  /* 물러날 곳: 좁은 곳을 벗어나 몸 하나 놓일 만한 자리까지의 길. 목의 가운데는 넘지 않는다. 가운데에서 멀어지기만 하면 벽 모서리에 갇힌다 */
  const refuge=q=>{const C=q.C,B=q.B,d=M.cl,K=[];for(let k=0;k<n2;k++){const c=C[k];if(c>=32767||d[k]<3||DH[k]>=32767)continue;const w=q.way.hold(B[k]>DH[k]+24?1:-1)*20;if(c>=w&&c<w+30)K.push(k)}if(K.length)M.field(q.W||(q.W=new Int16Array(n2)),K,q.w/2+.2,q.x,q.y);else q.W=null;q.wt=true};
  const leave=(q,m)=>{if(q.W){const f0=M.val(q.W,m.x,m.y);let b=null,bs=1e8;if(f0<1e8)for(let k=0;k<16;k++){const u=Math.cos(k*Math.PI/8),v=Math.sin(k*Math.PI/8);if(!G.free(m.x+u*.2,m.y+v*.2)||!G.free(m.x+u*.45,m.y+v*.45))continue;const s=M.val(q.W,m.x+u*.45,m.y+v*.45);if(s<bs){bs=s;b=[u,v]}}if(b)return b}return pick(m,(x,y)=>M.val(q.C,x,y))};
  const home=m=>{let x=m.hx,y=m.hy;if(M.at(x,y)<0){const h=m._sp.hm&&m._sp.hm.L;let g=null;if(h)for(const p of h)if(M.at(p[0],p[1])>=0)g=p;if(!g){let t=1;for(;t>0;t-=.05)if(M.at(m.x+(x-m.x)*t,m.y+(y-m.y)*t)>=0)break;g=[m.x+(x-m.x)*t,m.y+(y-m.y)*t]}x=g[0];y=g[1]}return[x,y]};
  const enter=(q,m,ch)=>{const d=M.val(q.C,m.x,m.y);if(d>13)return;const f=far(q,m.x,m.y);if(f<0)return;let dir,mem=q.dir.get(m);if(ch)dir=f?1:mem&&mem.d>0&&d<6||d<q.way.near?1:0;else{if(!mem||mem.hx!==m.hx||mem.hy!==m.hy){const h=home(m);mem={d:0,hx:m.hx,hy:m.hy,f:far(q,h[0],h[1])};q.dir.set(m,mem)}if(mem.f<0)return;dir=f!==mem.f?(f?1:-1):d<6&&mem.d?mem.d:d<(f?q.way.far:q.way.near)?(f?-1:1):0/* 목은 이미 지났으나 아직 좁은 곳 안이다. 길을 읽기 전에 지난 몬스터도 차례에 든다 */}
    if(!dir)return;if(ch||!mem)q.dir.set(m,mem={d:dir});else mem.d=dir;const s=(dir>0?!f:!!f)?-d:d;if(s<-6-(dir>0?q.way.near:q.way.far))return;/* 이미 지난 길목보다 앞에 있는 길목이 먼저다 */const key=s>-(dir>0?q.way.near:q.way.far)?Math.abs(s):8-s,o=E.get(m);if(o&&o.key<=key)return;E.set(m,{m,q,s,dir,key})};
  const F={M,st,on:true,ms:()=>ms,reset,lanes:()=>L,ent:m=>E.get(m),
    step(all,DT,n,lay){const t0=performance.now();now=n;dt=DT;let ret=0,ch=0;for(const m of all){if(m.dead||m.pk||m.folk)continue;if(m.st==='return')ret++;else if(m.st==='chase'&&!m.t.boss)ch++}
      busy=ret>0&&ch>0||ret>1;/* 돌아가는 무리끼리도 좁은 목에서 서로 끼일 수 있다 */E.clear();const P=hd();if(!busy){if(L.length)for(const q of L){q.way.r=0;q.lim=0;q.stuck.length=0;q.dir=new WeakMap()}ms+=performance.now()-t0;return}
      if(!last||now-last>.5)st.켜짐++;last=now;
      if(M.lay!==lay||hyp24(P.x-M.hx,P.y-M.hy)>5||!M.ready&&M.row>M.W){L=[];gen=null;M.begin(P.x,P.y,lay);fx=1e9}
      if(!M.ready){if(M.row<M.W){M.read(G.free,8);ms+=performance.now()-t0;return}
        if(!gen)gen=M.scan();const v=gen.next();if(!v.done){ms+=performance.now()-t0;return}gen=null;L=v.value.map(p=>({x:p.x,y:p.y,k:p.k,w:p.w,h:0,C:null,B:new Int16Array(n2),bt:-1,W:null,wt:false,way:new Way24(O),lim:0,stuck:[],dir:new WeakMap(),pr:new WeakMap()}));M.ready=true;st.읽음++;st.통로+=L.length;ms+=performance.now()-t0;return}
      /* 한 걸음에 거리 지도 하나씩만 새로 만든다 */
      const near=L.filter(q=>all.some(m=>Math.abs(m.x-q.x)+Math.abs(m.y-q.y)<9)),k0=M.at(P.x,P.y);if(hyp24(P.x-fx,P.y-fy)>.7&&k0>=0){let k=k0;if(!M.cell[k])for(const j of[1,-1,M.W,-M.W])if(M.cell[k0+j])k=k0+j;M.field(DH,k,0,0,0);hk=k;fx=P.x;fy=P.y;for(const q of L)q.bt=-1}
      else for(const q of near){if(!q.C){q.C=M.field(new Int16Array(n2),q.k,0,0,0);break}if(q.bt<0){M.field(q.B,hk,q.w/2+.45,q.x,q.y);q.h=M.val(DH,q.x,q.y);q.bt=now;ends(q);q.wt=false;break}if(!q.wt){refuge(q);break}}
      for(const q of near){if(!q.C||q.bt<0||hyp24(P.x-q.x,P.y-q.y)<1.8)continue;for(const m of all)if(!m.dead&&!m.pk&&!m.folk&&!m.t.boss&&(m.st==='chase'||m.st==='return'))enter(q,m,m.st==='chase')}
      for(const q of L){const A=[];for(const e of E.values())if(e.q===q){A.push(e);const m=e.m;let p=q.pr.get(m);if(!p)q.pr.set(m,p={x:m.x,y:m.y,t:now,u:0,v:0});else if(hyp24(m.x-p.x,m.y-p.y)>.35){p.x=m.x;p.y=m.y;p.t=now}e.idle=now-p.t>4&&q.way.of(m)===1&&e.s>(e.dir>0?q.way.far:q.way.near)||!!p.idle&&now-p.t>.1;if(now-p.t>10){p.t=now;e.idle=false/* 다시 한 번 차례를 준다 */}p.idle=e.idle;/* who has taken his place to fight or to wait there is not on his way through: he is a body like any other, and the way past him is anybody's (an archer who shoots from a mouth used to keep the turn for good) */const z=m._sp;if(m.st==='chase'&&z&&(z.h===1&&now-z.ht>.5||z.h===2&&now-z.ht>3))e.idle=true}
        /* archers have settled in the narrow part itself and somebody on his way home has been waiting before it for three seconds: between two shots they walk on through, towards the hero, and shoot from beyond it. Until the last of them is out no other sets out after them; then it is the turn of those who go home. Their reach stays what it is */
        {let w=false,back=false;const P=hd(),N=[];for(const e of A){const m=e.m,z=m._sp;if(e.dir<0){if(e.s>0)w=true;const o=q.pr.get(m);if(o.s>0&&e.s<=0)back=true;o.s=e.s}else if(m.t.ranged&&z&&m.st==='chase'&&e.s<(q.way.far||0)+.4&&e.s>-(q.way.near||0)-.6&&hyp24(m.x-P.x,m.y-P.y)>2.4)N.push(e)}
        q.rw=w&&!back&&N.length?(q.rw||0)+dt:0;if(q.rw>3){let k=0;for(const e of N){const m=e.m,z=m._sp;e.idle=false;const o=q.pr.get(m);if(now-o.t>3)continue/* it cannot get on either */;k++;if(!(z.up>now+.3)&&!(m.ak>0)&&!m.act){z.up=now+.9;st.앞으로=(st.앞으로||0)+1}}if(k&&q.way.r!==1){q.way.r=1;q.way.since=now}if(k)q.way.closing=true;if(q.rw>12)q.rw=0}}
        const b=q.way.stat.바뀜;if(!A.some(e=>e.dir>0&&!e.idle)||!A.some(e=>e.dir<0&&!e.idle)){q.way.st.clear();q.way.r=0;q.lim=0;q.stuck.length=0;continue}
        const r0=q.way.r;q.way.tick(now,A,q.jam);if(q.way.r!==r0){q.jam=0;for(const e of A){const p=q.pr.get(e.m);if(p)p.t=now}}st.바뀜+=q.way.stat.바뀜-b;q.stuck.length=0;
        for(const e of A)if(q.way.of(e.m)===1){const m=e.m,p=q.pr.get(m);if(now-p.t>LAG&&(p.u||p.v)&&!(e.s<-Math.max(q.way.zone,(e.dir>0?q.way.near:q.way.far)||0)&&m._sp&&m._sp.h)/* 좁은 곳을 다 지나 싸울 자리나 기다릴 자리에 선 몬스터는 막힌 것이 아니다 */)q.stuck.push([m,p,e.dir])}
        q.jam=q.stuck.length?(q.jam||0)+dt:0;q.lim=q.stuck.length?Math.min(MAXG,q.lim+dt*GROW):Math.max(0,q.lim-dt*.7)}
      ms+=performance.now()-t0},
    hold(m){if(!busy)return false;const e=E.get(m);if(!e)return false;const t0=performance.now(),q=e.q,k=q.way.of(m);let r=false;const away=()=>leave(q,m);if(k===2)r=away()||false;
      if(!r&&k!==1)for(const[o,p,d]of q.stuck){if(d===e.dir)continue;const a=m.x-o.x,b=m.y-o.y;if(hyp24(a,b)>CLR+q.lim*.5||a*p.u+b*p.v<-.4)continue;r=pick(m,(X,Y)=>{const u=X-o.x,v=Y-o.y,t=Math.max(0,Math.min(CLR,u*p.u+v*p.v));return hyp24(u-p.u*t,v-p.v*t)+hyp24(u,v)*.35})||false;if(r){st.길비움++;break}}
      if(!r)if(k===2){r=true;st.물러남++}else if(k===3||k===0&&q.lim>0&&e.s>0&&e.s<q.way.hold(e.dir)+q.lim)r=e.s<q.way.hold(e.dir)+q.lim&&away()||true;ms+=performance.now()-t0;return r},
    part(m,ux,uy,DT){if(!busy)return;const e=E.get(m);if(!e)return;const k=e.q.way.of(m);if(k>1)return;const t0=performance.now(),p=e.q.pr.get(m),lag=p&&now-p.t>LAG;if(p){p.u=ux;p.v=uy}st.비킴+=S.part(m,ux,uy,DT,o=>{const f=E.get(o);if(!f||f.q!==e.q)return false;if(f.dir!==e.dir){const w=f.q.way.of(o);if(w===2){/* 스스로 물러나는 몬스터를 옆으로 밀면 걸음이 서로 지워져 벽 모서리에 갇힌다. 못 물러날 때만 잠깐씩 민다 */const z=f.q.pr.get(o);if(z&&(now-z.t)%2<1.2)return false}return k===1&&w!==1}return lag&&f.s>e.s+.05});ms+=performance.now()-t0}};
  return F};
if(typeof module!=='undefined')module.exports={Way24,Map24,flow24};
if(typeof window!=='undefined'){window.Way24=Way24;window.Map24=Map24;window.flow24=flow24}
