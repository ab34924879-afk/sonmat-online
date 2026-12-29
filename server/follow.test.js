'use strict';
/* 유저를 쓰러뜨린 몬스터가 누구에게 가는가 (시험 2 재검수의 "마"). node follow.test.js
   규칙: 그 몬스터를 때린 적이 있고 20칸 안에 살아 있는 유저 가운데 가장 많이 때린 유저에게 간다. 같은 파티라도 때리지 않았으면 가지 않고, 지나가던 유저에게도 옮겨 가지 않는다. 없으면 제자리로 돌아간다 */
const Room=require('./room'),W=require('./world');let ok=0,bad=0;const T=(n,v,x)=>{v?ok++:bad++;console.log(v?'통과':'실패',n,x===undefined?'':JSON.stringify(x))};
const X=415,Y=255,hyp=Math.hypot,K={lv:35,cls:'knight',clsLv:30,hpA:[],eq:{w:'w_knight',a:'a_mail'}};
/* who: 다른 유저들 [떨어진 칸, 때렸나, 같은 파티인가, 마지막에 함께 쓰러지나] */
function run(type,who,seed){const R=new Room({test:true}),J=(u,x,y)=>{const h=R.join(u,Object.assign({},K,{x,y}));h.conn={};h.look.n=u;return h};const m=R.byId.get(R.place({x:X,y:Y,n:1,type,clear:60,r0:.1}).ids[0]);const v=J('희생',m.x+2,m.y),O=who.map(([d,,,],i)=>J('곁'+i,m.x-d*Math.cos(i+1),m.y+d*Math.sin(i+1)));
  who.forEach(([,,p],i)=>{if(p){R.social(v,{pi:O[i].uid,pit:1});R.social(O[i],{pa:v.uid})}});m.st='chase';m.aggro=true;m.tgt=v;m.dmT=R.time;m.dm=new Map([[v.dk,50]]);m.hp-=60;who.forEach(([,hit],i)=>{if(hit)m.dm.set(O[i].dk,10)});R.live.add(m);
  let t0=null;const hurt=v.hurt.bind(v);v.hurt=(...a)=>{const n=v.dead;hurt(...a);if(!n&&!v.dead&&a[0]===m&&R.tickN>20)die()};const die=()=>{if(t0==null){t0=R.tickN;v.state(true,false,v.P.x,v.P.y,v.fix);if(!v.dead)v.fall();who.forEach(([,,,d],i)=>{if(d&&!O[i].dead)O[i].fall()})}};
  let i=0;while(t0==null&&i++<900)R.tick();if(t0==null)return{err:'때리지 않음'};const x0=m.x,y0=m.y;let end=null,mv=null,slip=0,tgt=null,back=false,jump=0,px=m.x,py=m.y,hit2=null;const st0=O.map(h=>h.lost);
  for(let k=0;k<30*12;k++){for(const h of[v,...O])if(h.dead)h.downT=R.time;R.tick();const t=(R.tickN-t0)/30*1000;if(m.ak>0&&mv==null)slip=Math.max(slip,hyp(m.x-x0,m.y-y0));if(end==null&&!(m.ak>0))end=t;if(mv==null&&hyp(m.x-x0,m.y-y0)>.03)mv=t;jump=Math.max(jump,hyp(m.x-px,m.y-py));px=m.x;py=m.y;if(m.st==='chase'&&m.tgt&&m.tgt!==v)tgt=m.tgt.uid;if(m.st!=='chase')back=true;O.forEach((h,j)=>{if(hit2==null&&h.lost>st0[j])hit2=t})}
  return{tgt,back,end:Math.round(end),mv:mv==null?null:Math.round(mv),slip:+slip.toFixed(3),jump:+jump.toFixed(3),hit2:hit2==null?null:Math.round(hit2),home:+hyp(m.x-m.hx,m.y-m.hy).toFixed(2),st:m.st}}
const C=[['때린 파티원이 가까이 (2칸)',[[2,1,1]],'곁0'],['때린 파티원이 멀리 (9칸)',[[9,1,1]],'곁0'],['때리지 않은 파티원이 가까이 (2칸)',[[2,0,1]],null],['때리지 않은 파티원이 멀리 (9칸)',[[9,0,1]],null],['때리지 않은 남이 곁에 (2칸)',[[2,0,0]],null],['때린 남이 곁에 (파티 아님, 2칸)',[[2,1,0]],'곁0'],['때리지 않은 파티원은 가까이, 때린 파티원은 멀리',[[2,0,1],[9,1,1]],'곁1'],['때린 파티원이 25칸 밖',[[25,1,1]],null],['둘 다 쓰러짐',[[2,1,1,1]],null]];
for(const[n,who,want]of C){const L=[];for(const t of['orc','gwolf'])for(let s=0;s<3;s++)L.push(run(t,who,s));const e=L.filter(r=>r.err).length,G=L.filter(r=>!r.err),f=k=>{const v=G.map(r=>r[k]).filter(v=>v!=null);return v.length?[Math.min(...v),Math.max(...v)]:null};
  T(n+(want?': 그 유저에게 감':': 제자리로 돌아감'),G.length>=4&&G.every(r=>r.tgt===want&&(want?true:r.back&&r.home<3)),{못잼:e,'동작 끝(ms)':f('end'),'첫걸음(ms)':f('mv'),'다음 타격(ms)':f('hit2'),...(G.every(r=>r.tgt===want)?{}:{L})});
  T('   타격 동작 중에는 제자리, 순간이동 없음',G.every(r=>r.slip<=.03&&r.jump<.35&&(r.mv==null||r.mv>=r.end-34)),[f('slip'),f('jump')])}
console.log(`${ok}/${ok+bad} 통과`);process.exit(bad?1:0);
