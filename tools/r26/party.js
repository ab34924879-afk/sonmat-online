'use strict';
/* 함께 쓰는 서버 시험판에서 파티원 하나가 쓰러질 때. 소켓 없이 방만 돌린다 (server/room.test.js와 같은 방식).
   node tools/r26/party.js 서버폴더 이름 0|1(1: 남은 파티원이 그 몬스터들을 때려 둔 상태) 시드,시드
   사망 뒤 0.5초: 공격 자세(ak)가 남은 채 귀환으로 옮긴 거리, 첫걸음, 남은 파티원 쪽으로 돌아서는 때와 첫 공격 */
const path=require('path'),[,,dir,name,did,seeds]=process.argv,Room=require(path.resolve(dir,'room.js')),W=require(path.resolve(dir,'world.js')),hyp=Math.hypot,r2=v=>v==null?null:+v.toFixed(3);
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
for(const seed of seeds.split(',').map(Number)){Math.random=rnd(seed);const R=new Room({test:true}),X=415,Y=255,mk=(u,cls,x,y)=>{const h=R.join(u,{lv:35,cls,clsLv:30,hpA:[],eq:cls==='knight'?{w:'w_knight',a:'a_mail'}:{},x,y});h.conn={};h.sq=0;return h};
 const K=mk('knight','knight',X+2.5,Y),V=mk('mage','mage',X,Y);R.social(K,{pi:V.uid,pit:1});R.social(V,{pa:K.uid});
 const ids=R.place({x:X,y:Y,n:20,type:['orcw'],clear:40,r0:3,hp:50}).ids,M=ids.map(i=>R.byId.get(i));for(const m of M){m.st='chase';m.aggro=true;m.tgt=V;m.dm=new Map([[V.dk,100]]);if(+did)m.dm.set(K.dk,20);m.dm.lv={};m.dmT=R.time}
 const hurt0=()=>R.logs.filter(e=>e.k==='hurt'&&e.u==='knight').length;for(let i=0;i<240;i++)R.tick();
 /* 다음에 들어오는 공격에서 쓰러뜨린다: 피해 계산은 그대로 두고 그 자리에서 쓰러짐만 알린다 */
 let who=null;const h0=V.hurt;V.hurt=function(m,...a){h0.call(this,m,...a);if(!who&&!this.dead){who=m;this.fall()}};let n=0;while(!who&&n++<300)R.tick();if(!who){console.log('공격 없음',seed);continue}
 const S=M.map(m=>({m,x:m.x,y:m.y,ak:m.ak||0,slide:0,first:null,akf:null,back:null,turn:null,px:m.x,py:m.y,at:null,pk:m.ak||0,tslide:0}));const st0={};for(const m of M)st0[m.st]=(st0[m.st]||0)+1;
 for(let i=1;i<=300;i++){R.tick();const t=i/30;for(const s of S){const m=s.m,d=hyp(m.x-s.px,m.y-s.py),ak=m.ak||0;if(m.st==='return'&&s.back==null)s.back=t;if(m.st==='chase'&&m.tgt===K&&s.turn==null)s.turn=t;if(d>.002&&s.first==null){s.first=t;s.akf=ak;s.fst=m.st}if(t<=.5&&d>.002&&ak>0&&s.ak>0)if(m.st==='return')s.slide+=d;else s.tslide+=d;if(ak>s.pk+.05&&m.tgt===K&&s.at==null)s.at=t;s.pk=ak;s.px=m.x;s.py=m.y}}
 const w=S.find(s=>s.m===who),sw=S.filter(s=>s.ak>0),v=(f,L=S)=>L.map(f).filter(q=>q!=null).sort((a,b)=>a-b),mm=L=>L.length?[r2(L[0]),r2(L[L.length>>1]),r2(L[L.length-1])]:null;
 console.log(JSON.stringify({name,did:+did,seed,공격중이던몬스터:sw.length,미끄러진몬스터:sw.filter(s=>s.slide>.01).length,최대미끄러짐:r2(Math.max(0,...sw.map(s=>s.slide))),돌아서며미끄러진몬스터:sw.filter(s=>s.tslide>.01).length,막타:{귀환:r2(w.back),첫걸음:r2(w.first),첫걸음때자세:r2(w.akf),상태:w.fst,돌아섬:r2(w.turn),공격:r2(w.at)},돌아선수:S.filter(s=>s.turn!=null).length,돌아서는때:mm(v(s=>s.turn)),새공격수:S.filter(s=>s.at!=null).length,새공격때:mm(v(s=>s.at)),귀환수:S.filter(s=>s.back!=null).length,오류:R.stat.err||0}))}
process.exit(0);
