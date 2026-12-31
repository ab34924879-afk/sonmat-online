'use strict';
/* 모두가 함께 있는 세계 하나. 몬스터의 고유 번호, 생성과 재생성, 자리, 공격 대상, HP와 죽음, 드롭, 경험치를 여기서만 정한다.
   기기는 자기가 가려는 자리와 누구를 어떤 스킬로 쳤는지만 말하고, 결과는 여기서 받는다 */
const W=require('./world'),Hero=require('./hero'),hyp=Math.hypot;
const boss=require('./gen/boss')(W.MT),RW=require('./reward'),CO=require('./coop'),GROW=require('./grow'),CROWD=require('./crowd'),T=require('./gen/char'),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const CELL=8,GW=Math.ceil(W.N/CELL),SEE=26,LOSE=30,LIVE=30,CALM=18;/* 보이기 시작, 안 보이기, 움직이기 시작하는 거리(칸). 싸우지 않는 몬스터는 CALM 안에서만 움직인다 (화면에 담기는 것은 약 16칸까지) */
const TI=new Map(W.types.map((t,i)=>[t,i]));
const PICK=.65,OWN=15,LAST=60,BACK=300;/* 줍는 거리(칸), 가장 많이 때린 유저만 줍는 시간(초), 땅에 남는 시간(초) */
/* 바닥의 물건: 번호로도 찾고, 32칸 네모로도 찾는다. 자리는 바뀌지 않는다 */
class Drops extends Map{at(l,x,y){return l*1e4+Math.floor(y/32)*100+Math.floor(x/32)}
  set(i,d){this.g=this.g||new Map();const k=this.at(d.lay,d.x,d.y);let s=this.g.get(k);if(!s)this.g.set(k,s=new Map());s.set(i,d);return super.set(i,d)}
  delete(i){const d=this.get(i);if(d)this.g.get(this.at(d.lay,d.x,d.y)).delete(i);return super.delete(i)}
  clear(){this.g=new Map();super.clear()}
  near(l,x,y,r,f){if(!this.g)return;for(let j=Math.floor((y-r)/32);j<=Math.floor((y+r)/32);j++)for(let i=Math.floor((x-r)/32);i<=Math.floor((x+r)/32);i++){const s=this.g.get(l*1e4+j*100+i);if(s)for(const d of s.values())if(Math.abs(d.x-x)<r&&Math.abs(d.y-y)<r)f(d)}}}
const SEAT=600e3;/* 끊긴 유저의 자리와 파티를 남겨 두는 시간 */
module.exports=class Room{
  constructor(o={}){this.o=o;this.test=!!o.test;this.time=0;this.tickN=0;this.dt=1/30;this.t0=Date.now();this.mobs=[];this.byId=new Map();this.heroes=new Map();this.projN=0;this.dropN=0;this.logN=0;this.logs=[];this.epoch=Date.now().toString(36);this.people=new Map();this.stat={fix:0,rej:{},hits:0,kills:0,tick:[],peak:0};this.day={get night(){const s=(Date.now()/1000)%7200;return s>=3600&&s<7200}};
    this.grid=W.floors.map(()=>new Map());this.drops=new Drops();this.BST={};this.hidN=0;this.tmpN=0;this.live=new Set();this.deadL=new Set();this.hr=[];this.dirty=new Set();this.lead=new Map();/* 파티 번호: 파티장 */this.ptySeq=0;
    W.mobs.forEach(([type,x,y,lay,g],i)=>this.add({sid:i+1,type,x,y,lay,gname:g||undefined}));if(o.store&&o.store.boss)for(const m of this.mobs)if(m.t.boss){const kw=o.store.boss(m.type);if(kw!=null)this.BST[m.type]={kw}}this.gadd=new Map();this.gdel=new Set();this.lift();this.bossTick();this.crowd=o.crowd?CROWD.init(this):null/* 사람 수에 맞춘 몬스터 (crowd.js) */}
  /* 땅의 물건은 저장소에도 있다. 켤 때 그대로 다시 놓고, 유저가 돌아올 시간을 준다 (BACK초, 그동안 줍는 순서도 그대로). 한 시간보다 오래된 것은 놓지 않는다 */
  lift(){const s=this.o.store;if(!s||!s.ground)return;const g=s.ground();this.dropN=g.hi;for(const[id,t,v]of g.a)if(Date.now()-t>3600e3||!W.floors[v.lay])this.gdel.add(id);else this.drops.set(id,Object.assign(v,{id,t:BACK-LAST}))}
  /* 저장소에 아직 적지 않은 땅의 일. 없으면 null */
  world(){const s=this.o.store;if(!s||!s.ground)return null;const b={};for(const k in this.BST)if(this.BST[k].new)b[k]=this.BST[k].kw;return this.gadd.size||this.gdel.size||Object.keys(b).length?{a:[...this.gadd.values()],d:[...this.gdel],b}:null}
  laid(g){if(!g)return;for(const[id]of g.a)this.gadd.delete(id);for(const id of g.d)this.gdel.delete(id);for(const k in g.b)if(this.BST[k].kw===g.b[k])this.BST[k].new=0}
  /* 땅에서 없앤다. h: 주운 유저 (그 캐릭터와 한 묶음으로 적힌다) */
  lose(id,h){this.drops.delete(id);if(this.o.store&&this.o.store.ground)if(h)(h.gd=h.gd||[]).push(id);else this.gdel.add(id)}
  add(o){const t=W.MT[o.type],m={sid:o.sid,type:o.type,ti:TI.get(o.type),t,lay:o.lay,x:o.x,y:o.y,hx:o.x,hy:o.y,hp:t.hp,st:'idle',wt:Math.random()*3,tx:o.x,ty:o.y,cd:0,fl:0,dead:!!(t.boss&&!o.tmp&&!o.up),die:0,resp:0,face:1,ph:Math.random()*6,aggro:false,lunge:0,life:0,own:null,tgt:null,fresh:1,gname:o.gname,dm:null};
    this.mobs.push(m);this.byId.set(m.sid,m);this.put(m);if(m.dead)this.deadL.add(m);return m}
  /* ---------- 어디에 누가 있나 ---------- */
  put(m){const k=Math.floor(m.y/CELL)*GW+Math.floor(m.x/CELL),g=this.grid[m.lay];if(m.gk===k)return;if(m.gk!=null){const a=g.get(m.gk),i=a.indexOf(m);a[i]=a[a.length-1];a.pop()}let a=g.get(k);if(!a)g.set(k,a=[]);a.push(m);m.gk=k}
  each(l,x,y,r,f){this.box(l,x-r,y-r,x+r,y+r,f)}
  box(l,x0,y0,x1,y1,f){const g=this.grid[l],j1=Math.floor(y1/CELL),i0=Math.max(0,Math.floor(x0/CELL)),i1=Math.min(GW-1,Math.floor(x1/CELL));for(let j=Math.max(0,Math.floor(y0/CELL));j<=j1;j++)for(let i=i0;i<=i1;i++){const a=g.get(j*GW+i);if(a)for(let k=0;k<a.length;k++)f(a[k])}}
  nearMobs(l,x,y,r){const o=[];this.each(l,x,y,r,m=>{if(!m.dead&&Math.abs(m.x-x)<=r&&Math.abs(m.y-y)<=r)o.push(m)});return o}
  bodyAt(l,x,y,h){let b=false;this.each(l,x,y,3,m=>{if(!m.dead&&hyp(m.x-x,m.y-y)<Math.max(1.5,(W.floors[0].MOBR(m)||0)+.75)/* 긴 짐승도 넉넉히 */)b=true});return b}
  /* ---------- 기록 (시험할 때만 남긴다) ---------- */
  log(k,o){if(!this.test)return;this.logs.push(Object.assign({n:++this.logN,t:Math.round(this.time*1000),k},o));if(this.logs.length>3e5)this.logs.splice(0,1e5)}
  reject(h,k,why,o){this.stat.rej[k]=(this.stat.rej[k]||0)+1;this.log('rej',Object.assign({u:h.uid,w:k,why},o))}
  say(m,e){this.sayAt(m.lay,m.x,m.y,e)}
  sayAt(l,x,y,e){for(const h of this.heroes.values())if(h.conn&&h.P.lay===l&&Math.abs(h.P.x-x)<LOSE&&Math.abs(h.P.y-y)<LOSE)h.events.push(e)}
  /* ---------- 유저 ---------- */
  join(uid,c,ch){if(ch)c=Object.assign({lv:1},ch.d.pos,{dead:c&&c.dead});let h=this.heroes.get(uid);const old=this.people.get(uid);if(!h){if(this.heroes.size>=250)return null;let id=0;const used=new Set([...this.heroes.values()].map(q=>q.hid));do{id=this.hidN=this.hidN%65000+1}while(used.has(id));h=new Hero(this,uid,id);if(ch)h.own(ch);else h.setChar(c);
      const at=h.reborn?{lay:0,x:W.start[0],y:W.start[1]}:old&&old.lay!=null&&Date.now()-old.t<600e3?old:c;let l=at.lay|0;if(!W.floors[l])l=0;let x=+at.x,y=+at.y;if(!(x>0&&y>0&&x<W.N&&y<W.N)){[x,y]=W.start;l=0}h.setLay(l);if(!h.F.free(x,y,.2,false)&&!c.voy&&!c.dead){/* 물 위, 벽 안: 시작 마을 */[x,y]=l?[x,y]:W.start}h.P.x=x;h.P.y=y;this.heroes.set(uid,h);h.setDown(x,y);
      if(old){h.pty=Date.now()-old.t<SEAT&&old.pty||'';h.ptyT=old.ptyT||0;h.ptyN=old.ptyN||0;h.hpP=old.hpP??100;h.owed=old.owed||0;h.awards=old.awards;h.awardN=old.awardN;h.hitSeq=old.hitSeq}else h.awardN=0;this.log('join',{u:uid,x:h.P.x,y:h.P.y})}
    else{if(!h.ch)h.setChar(c);else h.told={};this.log('back',{u:uid})}h.gone=0;h.renew();h.events.length=0;if(h.V){h.V.sent='';h.V.n=0;h.V.tellBuffs()}h.fix=(h.fix+1)&255;h.path.length=0;return h}
  drop(h){h.gone=this.time||1e-3;h.spared=!(this.time-h.spareT<60);if(h.spared)h.spareT=this.time;h.conn=null;h.path.length=0;this.log('gone',{u:h.uid})}
  /* 바뀐 캐릭터를 저장소에 한 묶음으로 적고 나서야 기기에 알린다. 적지 못했으면 false: 아무것도 보내지 않는다 */
  persist(){const G=this.world();if(!this.dirty.size&&(!G||this.gT>this.time))return true;const L=[...this.dirty].filter(h=>!(h.saveT>this.time));if(!L.length&&this.dirty.size)return false;/* 적지 못한 유저는 1초 뒤에 다시 */for(const h of L){h.V.store();h.ch.d.pos=h.spot()};const row=h=>({uid:h.uid,slot:h.ch.slot,data:h.ch.d,log:h.ch.log,n:h.ch.n,sess:h.ch.sess,tb:h.ch.tb||undefined,gd:h.gd}),done=h=>{h.ch.log=[];h.gd=null;if(h.ch.tb)h.ch.tb.log=[];h.tell();this.dirty.delete(h);h.saveT=0};/* 다른 곳에서 로그인했거나 다른 서버가 먼저 적은 캐릭터는 적히지 않는다: 여기 있던 것은 버린다 */const put=L=>{const g=this.world(),r=this.o.store.save(L.map(row),g),X=r&&r.stale||[];this.laid(g);L.forEach((h,i)=>{if(X.includes(i))this.expel(h);else{if(r){h.ch.n=r.n;if(h.ch.tb&&h.ch.tb.log.length)h.ch.tb.n=r.n}done(h)}})};/* badT: 저장이 되지 않기 시작한 때 (Date.now). 그동안 거래와 줍기는 하지 않고, 오래가면 서버가 유저를 내보낸다 (server.js) */const good=()=>{if(this.badT){console.error(`저장이 다시 됨 (${((Date.now()-this.badT)/1000).toFixed(1)}초 만에)`);this.badT=0;if(this.o.alarm)this.o.alarm({ok:true})}};let e;try{put(L);good();return true}catch(x){e=x;this.stat.saveErr=(this.stat.saveErr||0)+1;if(this.time-(this.errT??-9)>5){this.errT=this.time;console.error('save',e.message)}}if(!L.length){this.gT=this.time+1;return true/* 땅의 일만 적지 못했다: 다시 한다 */}
    /* 디스크의 고장은 모두의 일이고, 한 캐릭터만 적히지 않는 것은 그 유저의 일이다 */const disk=e=>e.tail||/disk|full|readonly|I\/O/i.test(e.message),bad=e=>{if(!this.badT){this.badT=Date.now();if(this.o.alarm)this.o.alarm({ok:false,why:e.message})}};
    /* 이어 적지 못했다: 한 명씩 다시 해 보지 않고, 누구에게도 됐다고 말하지 않는다 */if(e.tail){bad(e);for(const h of L)h.saveT=this.time+.25;return false}
    /* 묶음이 안 되면 한 명씩: 한 명의 저장이 안 된다고 모두를 멈추지 않는다 */let n=0;for(const h of L)try{if(L.length<2)throw e;put([h]);n++}catch(x){h.saveT=this.time+1;e=x}if(n)good();else if(disk(e))bad(e);return!this.dirty.size}
  /* 이 서버의 것이 옛것이 된 캐릭터: 적지 않고 내보낸다 */
  expel(h){h.ch.log=[];if(h.ch.tb)h.ch.tb.log=[];this.dirty.delete(h);this.stat.stale=(this.stat.stale||0)+1;const w=h.conn;h.conn=null;if(w)w.close(4003,'다른 곳에서 새로 로그인했어요');if(this.heroes.get(h.uid)===h)this.leave(h,true)}
  leave(h,lost){if(h.ch&&!lost){this.dirty.add(h);this.persist()}this.release(h,true);this.heroes.delete(h.uid);for(const o of this.heroes.values())o.fw.delete(h);for(const m of this.live)if(m.tgt===h)m.tgt=null;this.people.set(h.uid,Object.assign(h.spot(),{t:Date.now(),pty:h.pty,ptyT:h.ptyT,ptyN:h.ptyN,hpP:h.hpP,n:h.look.n||'',c:h.P.cls,l:h.P.lv,owed:h.owed,awards:h.awards,awardN:h.awardN,hitSeq:h.hitSeq}));this.log('leave',{u:h.uid})}
  /* 이 유저의 엔진이 움직이던 몬스터를 내려놓는다 */
  release(h,gone){if(gone){for(const m of h.mobs.concat(h.out||[]))if(!m.own||m.own===h)this.unown(m);h.out=null}else for(const m of h.mobs){m.act=null;m.jz=0;m.own=null;m.wait=this.tickN;(h.out=h.out||[]).push(m)}h.mobs=[];h.eproj.length=0;for(const m of this.live)if(m.tgt===h)m.tgt=null}
  unown(m){const s=m._sp;if(s){m._side=[s.px,s.py];m._sp=undefined/* delete로 지우면 그 몬스터가 메모리를 몇 배로 쓰는 꼴로 남는다 */}m.own=null;if((m.jz||0)>0)m.jz=0;if(m.act)m.act=null}
  /* ---------- 누가 누구를 쫓나 ----------
     먼저 때린 유저를 쫓는다. 다른 유저가 준 피해가 1.3배를 넘으면 그쪽으로 돌아선다 */
  /* 돌아가며 낫는 몬스터: 누가 얼마나 깎았는지는 나은 만큼씩만 잊고, HP가 가득 차면 다 잊는다. 바로 잊으면 높은 유저가 거의 잡아 놓고 떠난 몬스터를 낮은 유저가 한 대 치고 전부 받는다 */
  mend(m){const lack=m.t.hp-m.hp;if(lack<=0){m.dm=m.dmT=null;return}if(!m.calmT)m.calmT=this.time;if(this.time-m.calmT>2)m.dmT=this.time;/* 2초 넘게 쫓지 않으면 그 싸움은 끝난 것이다: 다음 싸움은 어떻게 시작해도 그때부터 센다. 쫓던 유저가 쓰러져 다른 유저에게 돌아서는 잠깐은 같은 싸움이다 */let sum=0;for(const d of m.dm.values())sum+=d;if(sum>lack)for(const[k,d]of m.dm)m.dm.set(k,d*lack/sum)}
  aim(m,h,was){CO.struck(m,h,this.time);if(m.fin&&m.ak>0)return;/* 쓰러뜨린 타격을 끝낸 다음에 고른다 */if(!was||m.st!=='chase'&&m.st!=='return'||!was.alive||was.P.lay!==m.lay){m.tgt=h;return}m.tgt=was;if(was!==h&&m.dm&&CO.threat(m,h.dk)>CO.threat(m,was.dk)*1.3&&!m.act)m.tgt=h}
  other(m){let b=null,bd=-1;for(const h of this.heroes.values())if(h.alive&&h.P.lay===m.lay&&hyp(h.P.x-m.x,h.P.y-m.y)<20&&m.dm&&m.dm.has(h.dk)&&!h.F.town(h.P.x,h.P.y)){const d=m.dm.get(h.dk);if(d>bd){bd=d;b=h}}return b}
  /* 둘레의 몬스터를 새로 찾는 것은 두 틱에 한 번. 그 사이에는 싸우는 몬스터와 맡은 유저가 없는 몬스터만 본다 */
  assign(){const H=[...this.heroes.values()],near=new Set(),all=this.tickN%2===1;if(!all){for(const m of this.live)if(!m.dead&&(m.st!=='idle'||!m.own))near.add(m)}else for(const h of H)this.each(h.P.lay,h.P.x,h.P.y,LIVE,m=>{if(!m.dead&&!near.has(m)&&(m.st!=='idle'||Math.max(Math.abs(m.x-h.P.x),Math.abs(m.y-h.P.y))<CALM))near.add(m)});
    if(all)for(const m of this.live)if(!near.has(m)){this.live.delete(m);if(m.own){this.take(m)}/* 아무도 없는 곳: 제자리로 돌아가 쉰다 */if(!m.dead){m.rest=1}}
    for(const m of near){if(m.st==='idle'&&m.own&&!m.rest&&(this.tickN+m.sid)%6&&m.own.P.lay===m.lay&&m.own.alive)continue;/* 쉬는 몬스터의 담당은 가끔만 다시 고른다 */this.live.add(m);if(m.rest){m.rest=0;if(m.st!=='idle'){Object.assign(m,{st:'idle',aggro:false,hp:m.t.hp,x:m.hx,y:m.hy,wt:1,act:null,jz:0,path:null,fresh:1});m.dm=m.dmT=null;m.tgt=null;this.put(m)}}
      let to=null;if(m.st==='chase'){if(!m.tgt||!m.tgt.alive||m.tgt.P.lay!==m.lay||!this.heroes.has(m.tgt.uid)){const o=this.other(m),q=m.tgt;/* 마지막 타격으로 유저를 쓰러뜨린 몬스터는 그 동작을 제자리에서 끝내고 나서 남은 파티원에게 간다 */m.fin=o&&m.ak>0&&!m.act&&q&&!q.alive&&m.own===q?1:0;if(m.fin);else if(o)m.tgt=o;else if(!m.own){m.tgt=null;/* 쫓던 유저가 떠났다 */m.st='return';m.aggro=false;m.wt=0;m.sw=0;m.act=null}}else m.fin=0;to=m.tgt}else m.fin=0;
      if(!to){const d=h=>hyp(h.P.x-m.x,h.P.y-m.y),c=m.own;let b=null,bd=1e9;for(const h of H)if(h.P.lay===m.lay){const q=d(h)-(h===c?4:0);if(q<bd){bd=q;b=h}}to=b}
      if(m.own!==to){if(m.own)this.take(m);else if(m.wait!==this.tickN&&to){/* 상태를 미리 만들어 두어야 새로 나타난 것으로 여겨 자리를 옮기지 않는다 */m.own=to;if(!m.fresh)to.S.state(m).born=0;to.mobs.push(m)}}}}
  /* 한 엔진에서 빼내어 한 틱 쉬게 한다. 그 엔진은 다음 시작에서 이 몬스터가 맡았던 자리를 돌려준다 */
  take(m){const h=m.own,i=h.mobs.indexOf(m);if(i>=0)h.mobs.splice(i,1);(h.out=h.out||[]).push(m);m.own=null;m.wait=this.tickN}
  summoned(h,L){for(const m of L){let id;do{id=60000+(this.tmpN++%5500)}while(this.byId.has(id));Object.assign(m,{sid:id,ti:TI.get(m.type),lay:h.P.lay,life:0,own:h,tgt:h,fresh:0,dm:null});this.mobs.push(m);this.byId.set(id,m);this.put(m);this.live.add(m);this.log('spawn',{m:id,type:m.type,l:0,x:m.x,y:m.y,by:m.owner&&m.owner.sid})}}
  erase(m){if(m.own){const i=m.own.mobs.indexOf(m);if(i>=0)m.own.mobs.splice(i,1)}const a=this.grid[m.lay].get(m.gk);a.splice(a.indexOf(m),1);this.byId.delete(m.sid);this.mobs.splice(this.mobs.indexOf(m),1);this.live.delete(m);this.deadL.delete(m)}
  byDk(k){const h=this.heroes.get(k.split('/')[0]);return h&&h.dk===k?h:null}
  /* ---------- 죽음과 보상: 한 마리에 한 번 ---------- */
  killed(m,h,drops){const l=m.life;this.stat.kills++;this.log('die',{m:m.sid,l,type:m.type,u:h.uid});this.say(m,{k:'die',m:m.sid,l:l&255,u:h.hid,x:+m.x.toFixed(2),y:+m.y.toFixed(2)});this.deadL.add(m);m.tgt=null;m.push=null;m.fin=0;
    /* 보상 규칙은 reward.js. 자격: 가까이 있는 유저. 떠난 유저가 준 피해의 몫은 남은 유저에게 가되, 그 유저와의 레벨 차이만큼 깎인다: 높은 유저가 거의 잡아 주고 자리를 비워도 낮은 유저가 더 받지 않는다 */
    const U=RW.RULES,near=q=>q.P.lay===m.lay&&!q.gone&&!q.voy&&hyp(q.P.x-m.x,q.P.y-m.y)<=U.range,D=[...(m.dm||[])].map(([u,d])=>[this.byDk(u),d]).filter(([q])=>q&&near(q)),dm=[...(m.dm||[])];/* 모두 떠났으면 마무리한 유저만 혼자로, 자기가 준 피해로 친다 (곁의 파티원에게 넘어가지 않는다). 나머지는 떠난 유저의 피해로 남는다 */const lone=!D.length;if(lone)D.push([h,(dm.find(([u])=>u===h.dk)||[0,1])[1]]);const here=new Set(D.map(([q])=>q.dk)),left=dm.filter(([u])=>!here.has(u)).map(([u,d])=>[m.dm.lv&&m.dm.lv[u]||1,d]);
    /* 싸움이 시작된 뒤에 들어온 파티원은 이 몬스터에서는 혼자인 유저로 친다: 죽기 직전에 들어와 몫을 받을 수 없다 */
    const t0=m.dmT??this.time,key=q=>!lone&&q.pty&&q.ptyT<=t0?q.pty:q,did=new Map(D);
    const A=RW.groups(D,q=>{const L=this.mates(q).filter(o=>key(o)===q.pty&&near(o)&&(!o.dead||o.downT>=t0||did.has(o))/* 쓰러진 유저는 쓰러지기 전에 시작된 싸움이거나 제가 깎은 피해가 남아 있는 몬스터의 몫만 */),sum=L.reduce((s,o)=>s+(did.get(o)||0),0),ok=L.filter(o=>o.joined()>=U.enough||(did.get(o)||0)>=sum/L.length*U.dealt&&did.has(o));return ok.length?ok:[q]},key);RW.absent(A,left);const top=A[0],own=top.L[Math.floor(Math.random()*top.L.length)]/* 스킬북 판정은 한 마리에 한 번 */;
    for(const{h:q,v}of RW.split(q=>GROW.xp(m.t,q.P.lv),A))if(v>0||q===own){this.award(q,{x:v,m:m.sid,l,nm:m.type,own:q===own?1:0},m);this.log('xp',{m:m.sid,l,u:q.uid,v});if(this.crowd&&v>0)CROWD.got(q,this.time)}
    const us=top.L.map(q=>q.uid);for(const d of drops){/* 후보 규칙 gold: 파티의 금화는 바닥에 놓지 않고 경험치와 함께 똑같이 나눈다. 총량은 그대로 */if(CO.ON.gold&&d.k==='gold'&&us.length>1){for(const{h:q,n}of CO.gold(d.n||1,top.L)){this.award(q,{d:{k:'gold',n},id:'m'+m.sid+'.'+l});this.log('gold',{m:m.sid,l,u:q.uid,n,of:d.n||1})}continue}const o={id:++this.dropN,lay:m.lay,x:+d.x.toFixed(3),y:+d.y.toFixed(3),k:d.k,n:d.n||1,g:d.g,it:d.it,rr:d.rr,us,t:this.time};this.drops.set(o.id,o);if(this.o.store&&this.o.store.ground){const{id,t,...v}=o;this.gadd.set(id,[id,Date.now(),v])}this.log('drop',{id:o.id,m:m.sid,l,it:o.it||o.k,c:o.n,g:o.g,u:top.top.uid,us})}if(!m.tmp)this.mark(m,top.L,l);m.dm=m.dmT=m.lh=null}
  /* 우두머리 증표: 한 마리에 하나 (reward.js의 mark). 이번 8시간 구간에 이미 받은 캐릭터는 후보에서 빠진다 */
  mark(m,L,l){if(!own(T.MARK_NEED,m.type))return;const w=boss.bWin(boss.bNow()),C=L.filter(q=>q.ch&&q.ch.d.bmk.w[m.type]!==w),A=C.map(q=>({o:q.ch.d.bmk.o[m.type],g:q.ch.d.bmk.g[m.type]})),i=RW.pickMark(A);if(i<0)return;C.forEach((q,j)=>{const b=q.ch.d.bmk;b.o[m.type]=A[j].o;b.g[m.type]=A[j].g;q.ch.dirty=true;if(j===i)q.ch.mark(m.type,w,{m:m.sid,l});q.changed()});this.log('mark',{m:m.sid,l,u:C[i].uid,of:C.length});const e={k:'mark',b:m.type,u:C[i].uid,nm:C[i].look.n||C[i].ch.d.nm,n:C[i].ch.d.bmk.n[m.type]};for(const q of L)q.send(e)}
  /* ---------- 파티: 누가 누구와 한 파티인지도 서버가 정한다 ---------- */
  mates(h){return h.pty?[...this.heroes.values()].filter(q=>q.pty===h.pty):[h]}
  /* 들어온 순서대로. 끊긴 파티원의 자리는 SEAT 동안 남는다. q: 접속한 유저, p: 끊긴 유저의 기록 */
  roster(id){const L=[];if(!id)return L;for(const q of this.heroes.values())if(q.pty===id)L.push({u:q.uid,o:q.ptyN,q});for(const[u,p]of this.people)if(p.pty===id&&!this.heroes.has(u)&&Date.now()-p.t<SEAT)L.push({u,o:p.ptyN||0,p});return L.sort((a,b)=>a.o-b.o)}
  members(id){return this.roster(id).length}
  setPty(h,pa,lead){const was=h.pty;h.pty=pa;h.ptyT=this.time;h.ptyN=pa?++this.ptySeq:0;h.look.pa=pa;if(pa&&lead)this.lead.set(pa,h.uid);if(was&&was!==pa){h.pmS='';h.send({k:'pm',pa:'',m:[]});this.settle(was)}if(pa)this.lead.has(pa)||this.lead.set(pa,h.uid)}
  /* 파티장이 나갔거나 자리가 끝났으면 가장 먼저 들어온 유저가 잇고, 혼자 남았으면 해산한다. 파티 번호는 그대로 */
  settle(id){const L=this.roster(id);if(L.length<2){for(const{q,p}of L){if(p)p.pty='';else{q.pty='';q.look.pa='';q.pmS='';q.send({k:'pty',pa:''});q.send({k:'pm',pa:'',m:[]});this.tellPa(q);this.log('party',{u:q.uid,pa:''})}}this.lead.delete(id);return[]}
    if(!L.some(e=>e.u===this.lead.get(id))){this.lead.set(id,L[0].u);this.log('lead',{pa:id,u:L[0].u})}return L}
  tellPa(h){for(const q of this.heroes.values())if(q!==h&&q.conn&&q.P.lay===h.P.lay)q.send({k:'pr',u:h.uid,v:{pa:h.pty}})}
  /* 파티 소식은 파티원에게만. 달라졌을 때만, 1초에 다섯 번까지 (자리만 옮긴 것은 1초에 한 번) */
  partyTick(){for(const id of[...this.lead.keys()]){const L=this.settle(id);if(!L.length)continue;const ld=this.lead.get(id);const m=L.map(({u,q,p})=>{const e=q?{u,n:q.look.n||'',c:q.P.cls,l:q.P.lv,h:q.dead?0:Math.max(1,q.hpP),b:q.P.buffs.filter(b=>b.t>0).map(b=>b.kind+':'+Math.round(b.t)).join(),s:q.dead?2:q.conn?0:1,z:q.P.lay,x:Math.round(q.P.x),y:Math.round(q.P.y)}:{u,n:p.n,c:p.c,l:p.l,h:p.hpP,b:'',s:1,z:p.lay,x:Math.round(p.x),y:Math.round(p.y)};
        /* 남은 시간은 기기가 센다: 버프가 새로 걸리거나 늘어났을 때만 다시 알린다 */return[e,q?q.P.buffs.map(b=>b.kind+Math.round((b.t+this.time)/3)).join():'']});
      /* 끊겼거나 다른 곳(층)에 있는 파티원의 HP와 버프는 보내지도 않는다 */for(const{q}of L)if(q&&q.conn){let key=id+ld,at='';const M=m.map(([e,bk])=>{const near=e.s!==1&&e.z===q.P.lay,o=near?e:{u:e.u,n:e.n,c:e.c,l:e.l,s:e.s,z:e.z,x:e.x,y:e.y};key+='|'+[e.u,e.n,e.c,e.l,o.h,e.s,e.z,near?bk:''];at+='|'+e.x+','+e.y;return o}),e={k:'pm',pa:id,ld,m:M};if(q.pmS!==key||q.pmA!==at&&this.time-(q.pmT||0)>=1){q.pmS=key;q.pmA=at;q.pmT=this.time;q.send(e)}}}}
  /* 파티원이 0.4초 안에 지나온 자리: 회복은 9칸까지고, 넉넉히 봐주는 칸 대신 "누른 유저가 보던 때"의 자리로 본다 */
  trail(){for(const h of this.heroes.values())if(h.pty){const L=h.trail||(h.trail=[]);L.push([this.time,h.P.x,h.P.y,h.P.lay]);while(L[0][0]<this.time-.4)L.shift()}}
  gap(h,q){let d=hyp(q.P.x-h.P.x,q.P.y-h.P.y);for(const[t,x,y,l]of q.trail||[])if(t>=this.time-.4&&l===h.P.lay)d=Math.min(d,hyp(x-h.P.x,y-h.P.y));return d}
  /* 기기가 보낸 파티 소식을 확인한다: 신청(pi), 들어가기와 나가기(pa), 회복(hl) */
  social(h,v){if(v.pi&&v.pit){const q=this.heroes.get(v.pi);if(q&&q!==h)q.inv.set(h.uid,this.time)}
    if(v.pa!=null&&v.pa!==h.pty){const X=v.pa;let why='';if(X){let by=null;for(const[u,t]of h.inv){const q=this.heroes.get(u);if(q&&this.time-t<RW.RULES.invite&&(q.pty===X||!q.pty&&X===u))by=q}
        if(!by)why='파티 신청을 받지 않았어요';else if(!by.pty&&this.members(X))why='예전 파티가 아직 남아 있어요';else if(Math.max(1,this.members(X))>=RW.partyMax())why=`파티는 ${RW.partyMax()}명까지예요`;else{if(!by.pty){this.setPty(by,X,1);by.send({k:'pty',pa:X});this.tellPa(by)}this.setPty(h,X);h.inv.clear();this.log('party',{u:h.uid,pa:X})}}else{this.setPty(h,'');this.log('party',{u:h.uid,pa:''})}
      if(why){this.reject(h,'party',why);h.send({k:'pty',pa:h.pty,why});v.pa=h.pty}}
    if(v.hl){const q=this.heroes.get(v.hl.u);if(!q||q===h||!h.pty||q.pty!==h.pty||!h.alive||q.P.lay!==h.P.lay||hyp(q.P.x-h.P.x,q.P.y-h.P.y)>RW.RULES.range||!h.take('heal',16,8)){this.reject(h,'heal','회복시킬 수 없는 대상',{r:this.noHeal(h,v.hl.u,RW.RULES.range)});delete v.hl}else{/* 몬스터에게 잃은 HP를 채운 만큼만 도움이다: 가득 찬 파티원에게 되풀이하는 회복은 참여가 아니다 */const e=Math.min(v.hl.n,q.lost);q.lost-=e;if(!(q.hpP>=100))CO.heal(h,e);this.log('heal',{u:h.uid,to:q.uid,v:v.hl.n,e})}}}
  /* 곁에 있는 상인 (가게 안팎을 가리지 않도록 넉넉히 8칸) */
  shops(h){return h.alive&&!h.P.lay?W.npcs.filter(n=>hyp(n[1]-h.P.x,n[2]-h.P.y)<8).map(n=>[n[0],n[3]]):[]}
  /* 파티원을 회복시킬 수 없는 까닭: party 파티원이 아님, off 끊김, dead 쓰러짐, zone 다른 곳, far 멀다. 되면 '' */
  noHeal(h,u,r){const q=this.heroes.get(u);if(!h.pty||u===h.uid)return'party';if(!q){const p=this.people.get(u);return p&&p.pty===h.pty&&Date.now()-p.t<SEAT?'off':'party'}if(q.pty!==h.pty)return'party';if(!q.conn&&q.gone)return'off';if(q.dead)return'dead';if(q.P.lay!==h.P.lay)return'zone';return this.gap(h,q)>r?'far':''}
  /* 서버가 가진 캐릭터(h.ch)는 그 자리에서 고친다. 기기에는 번호 없이 보여 줄 것만 간다: 다시 보내도 두 번 들어갈 것이 없다 */
  award(h,a,m){if(h.ch){if(a.d)h.ch.pick(a.d,{id:a.id});else{a.lv=h.ch.gain(a.x,{m:a.m,l:a.l});if(a.lv){h.sync();if(!h.dead)h.V.full()/* 쓰러져 있으면 채우지 않는다: 부활의 규칙이 정한다 */}if(a.own&&m){const b=h.ch.books(m);if(b.length)a.bk=b;const mt=h.ch.material(m);if(mt)a.mt=mt}}h.changed();a.s=1;h.send({k:'award',a});return}
    a.i=++h.awardN;h.awards.push(a);if(h.awards.length>500)h.awards.shift();h.send({k:'award',a})}
  ack(h,i){while(h.awards.length&&h.awards[0].i<=i)h.awards.shift()}
  pick(h,id){const d=this.drops.get(id),no=w=>{this.reject(h,'pick',w,{id});h.send({k:'nopick',id})};if(!d)return no('없는 물건');if(!h.alive||d.lay!==h.P.lay||hyp(d.x-h.P.x,d.y-h.P.y)>PICK+.6)return no('너무 먼 물건');if(!d.us.includes(h.uid)&&this.time-d.t<OWN)return no('다른 유저의 물건');
    if(h.ch&&!h.ch.room(d))return no('가방이 가득 찼어요');this.lose(id,h.ch?h:null);this.log('pick',{id,u:h.uid,it:d.it||d.k,c:d.n});this.award(h,{d:{k:d.k,n:d.n,g:d.g,it:d.it,rr:d.rr},id})}
  /* ---------- 다시 태어나기 ---------- */
  spawn(m){Object.assign(m,{dead:false,x:m.hx,y:m.hy,hp:m.t.hp,st:'idle',aggro:false,fl:0,wt:1,act:null,ak:0,jz:0,hs:0,cd:0,slowU:0,j2r:0,path:null,slide:null,push:null,enr:false,_enr:0,skCd:undefined,sw:0,stuck:0,dm:null,dmT:null,tgt:null,fresh:1,life:m.life+1});m._sp=undefined;m._side=null;this.put(m);this.deadL.delete(m);this.log('spawn',{m:m.sid,type:m.type,l:m.life,x:m.x,y:m.y})}
  clear(m,r){for(const h of this.heroes.values())if(h.P.lay===m.lay&&hyp(h.P.x-m.hx,h.P.y-m.hy)<=r)return false;return true}
  bossKilled(m){this.BST[m.type]={kw:boss.bWin(boss.bNow()),new:1};m.bossUp=false;this.bossSave()}
  /* 잡힌 차례를 저장소에도 적는다. 적지 못했으면 1초마다 다시 */
  bossSave(){const s=this.o.store;if(s&&s.boss&&!s.ground/* 있으면 보상과 한 묶음으로 적는다 (world) */)for(const k in this.BST){const b=this.BST[k];if(b.new)try{s.boss(k,b.kw);b.new=0}catch(e){this.stat.saveErr=(this.stat.saveErr||0)+1}}}
  bossTick(){this.bossSave();const now=boss.bNow(),w=boss.bWin(now),real=Date.now();for(const m of this.bosses||(this.bosses=this.mobs.filter(m=>m.t.boss&&!m.tmp))){if(m.manual)continue;const at=boss.bLast(m.type,now);
      if(!m.dead&&m.bossUp){if(real-(m.lastHit||real)>boss.BIDLE){m.dead=true;m.bossUp=false;m.bAt=at;this.deadL.add(m)}}
      else if(m.dead&&now-at<boss.BIDLE&&m.bAt!==at&&(this.BST[m.type]||{}).kw!==w&&!W.floors[m.lay].town(m.hx,m.hy)&&this.clear(m,4)){this.spawn(m);m.bossUp=true;m.lastHit=real-(now-at);m.bAt=at}}}
  /* 실제 시각(ms). 시험에서 틱만 돌릴 때는 틱의 시각 */ms(){return this.o.ms?this.o.ms():this.time*1000}
  /* ---------- 한 틱 ---------- */
  tick(){const a=process.hrtime.bigint(),dt=this.dt;this.time+=dt;this.tickN++;
    for(const h of[...this.heroes.values()])if(h.gone&&this.time-h.gone>5)this.leave(h);
    if(this.tickN%150===0)for(const h of this.heroes.values())if(h.ch&&(!h.ch.d.pos||hyp(h.ch.d.pos.x-h.P.x,h.ch.d.pos.y-h.P.y)>1||Math.abs(h.V.hp-h.ch.d.hp)>1||Math.abs(h.V.mp-h.ch.d.mp)>1))this.dirty.add(h);
    if(this.lead.size&&this.tickN%2===0)this.trail();if(this.lead.size&&this.tickN%6===0)this.partyTick();
    if(this.tickN%3===0)CO.tick(this,dt*3);if(this.tickN%30===0){if(this.crowd)CROWD.tick(this);this.bossTick();for(const d of this.drops.values())if(this.time-d.t>LAST)this.lose(d.id)}
    for(const m of this.deadL){if(m.tmp){if((m.gT=(m.gT||0)+dt)>1.5)this.erase(m);continue}if(m.t.boss&&!m.manual)continue;m.resp-=dt;if(m.resp<=0&&!m.noresp&&!m.own/* 아직 유저의 엔진이 들고 있으면 그것이 내려놓은 다음에 */&&this.clear(m,4))this.spawn(m)}
    for(const m of this.live)if(m.dead){if(m.own){const o=m.own,i=o.mobs.indexOf(m);if(i>=0)o.mobs.splice(i,1);m.own=null}this.live.delete(m)}else if(m.tmp&&m.owner.dead){this.log('die',{m:m.sid,l:0,type:m.type,u:null});this.say(m,{k:'die',m:m.sid,l:0,u:0,x:m.x,y:m.y});this.erase(m)}else if(m.st==='chase')m.calmT=0;else if(m.dm)this.mend(m);
    /* 때린 것은 틱이 시작할 때 온 차례대로: 틱마다 모두에게 같은 상태가 하나뿐이다 */
    for(const h of this.heroes.values())if(h.hits.length){for(const q of h.hits.splice(0))try{h.hit(q)}catch(e){/* 삼키지 않고 센다: 죽는 순간의 오류는 보상이 통째로 사라졌다는 뜻이다 */this.oops('hit',e)}h.quick=true}
    if(this.heroes.size)this.assign();
    for(const h of this.heroes.values()){try{h.step(dt)}catch(e){/* 한 유저 쪽의 오류가 다른 유저의 틱을 멈추지 않게 */this.oops('step',e)}if(h.out){for(const m of h.out)if(!m.own){const s=m._sp;if(s){m._side=[s.px,s.py];m._sp=undefined}if((m.jz||0)>0&&!m.act)m.jz=0}h.out=null}
      for(const m of h.mobs){this.put(m);if(m.st!=='chase'&&m._st==='chase')m.tgt=null;else if(m.st==='chase'&&!m.tgt)m.tgt=h;m._st=m.st}}
    /* 답에 적는 HP는 이 틱이 끝났을 때의 것: 같은 틱에 다른 유저가 또 때렸을 수 있다 */for(const[r,m,l]of this.hr)if(m.life===l)r.hp=Math.max(0,Math.round(m.hp));this.hr.length=0;
    const ms=Number(process.hrtime.bigint()-a)/1e6;this.stat.tick.push(ms);if(this.stat.tick.length>9000)this.stat.tick.splice(0,3000);return ms}
  /* 곧게 나는 화살과 독침은 길에 선 다른 유저도 맞힌다 */
  projOthers(h,q,dt){if(q.past)return;/* 빗나가 스쳐 지나가는 화살 */for(const o of this.heroes.values())if(o!==h&&o.alive&&o.P.lay===h.P.lay&&hyp(o.P.x-q.x,o.P.y-q.y)<.45&&!o.F.town(o.P.x,o.P.y)&&!q.m.dead){o.hurt(q.m,q.k==='sting'?.9:.8,q.k==='bolt'||q.k==='fbolt'?1:0);if(q.k==='sting'&&o.V)o.V.poison(4,Math.max(2,Math.round(q.m.t.atk*.08)));if(q.k==='sting')o.send({k:'dot',t:4,dps:Math.max(2,Math.round(q.m.t.atk*.08)),m:q.m.sid});h.eproj.splice(h.eproj.indexOf(q),1);return}}
  /* ---------- 지금 상태를 한 유저에게 보낼 꾸러미로 ----------
     처음 보이거나 달라진 것만 담는다. 모두 little endian
     [u8 1][u8 1이면 처음부터 다시][u8 층][u32 틱][u16 들은 위치 번호][f32 내 x][f32 내 y][u16 몬스터 수][u16 사라진 몬스터 수] 몬스터들, 사라진 번호들(u16), 유저들, 사라진 유저들(u16), 끝에 [u8 유저 수][u8 사라진 유저 수]
     유저: [u16 번호][u16 x*96][u16 y*96][u8 방향][u8 표시: 1 쓰러짐 2 배]
     몬스터: [u16 번호][u8 표시: 1 처음 2 쫓음 4 돌아감 8 죽음 16 공중 32 화남 64 기절][u16 x*96][u16 y*96][u8 방향][u16 HP] 처음이면 [u8 종류][u8 몇 번째 생][u16 집x][u16 집y][u16 가득 찬 HP] 공중이면 [u8 높이] */
  ang(m){let a=null;if(m.own){try{const e=m.own.S.look(m);if(e!=null)a=e}catch(e){}}if(a==null){const dx=m.x-(m._lx??m.x),dy=m.y-(m._ly??m.y);if(hyp(dx,dy)>.004)a=Math.atan2(dy,dx);else a=m._ang??(m.face<0?Math.PI*.75:Math.PI*.25)}m._ang=a;m._lx=m.x;m._ly=m.y;return a}
  /* 보낼 값은 한 틱에 한 번만 셈해 두고 모든 유저에게 같이 쓴다 */
  face(m){if(m.dead||m.st==='idle'&&m._a8!=null&&m.x===m._lx&&m.y===m._ly)return m._a8||0;return m._a8=Math.round(((this.ang(m)/(Math.PI*2))%1+1)*256)&255}
  wire(m){let w=m._w;if(!w)w=m._w={};w.t=this.tickN;w.fl=(m.st==='chase'?2:0)|(m.st==='return'?4:0)|(m.dead?8:0)|((m.jz||0)>.5?16:0)|(m.enr?32:0)|(m.hs>.2?64:0)|(m.ak>0?128:0);w.x=Math.round(m.x*96);w.y=Math.round(m.y*96);w.a=this.face(m);w.hp=Math.max(0,Math.min(65535,Math.round(m.hp)))/* 칸이 두 바이트 */;w.z=Math.round(m.jz||0);return w}
  snapshot(h){const P=h.P,add=[],gone=[],seen=h.seen,X=Math.round;let n=21;
    this.each(P.lay,P.x,P.y,LOSE,m=>{const d=Math.max(Math.abs(m.x-P.x),Math.abs(m.y-P.y)),s=seen.get(m.sid);if(d>(s?LOSE:SEE))return;if(m.dead&&!s)return;const w=m._w&&m._w.t===this.tickN?m._w:this.wire(m),{fl,x,y,a,hp,z}=w;
      if(s&&s.l===m.life){s.u=this.tickN;if(s.x===x&&s.y===y&&s.a===a&&s.hp===hp&&s.fl===fl&&s.z===z)return;s.x=x;s.y=y;s.a=a;s.hp=hp;s.fl=fl;s.z=z;add.push(m,fl,x,y,a,hp,z);n+=10+(fl&16?1:0)}
      else{seen.set(m.sid,{x,y,a,hp,fl,z,l:m.life,u:this.tickN});add.push(m,fl|1,x,y,a,hp,z);n+=18+(fl&16?1:0)}});
    seen.forEach((s,k)=>{if(typeof k==='number'&&s.u!==this.tickN){seen.delete(k);gone.push(k)}});
    const H=[],hg=[],hs=h.hs||(h.hs=new Map());for(const o of this.heroes.values())if(o!==h&&!o.gone&&o.P.lay===P.lay&&Math.abs(o.P.x-P.x)<LOSE&&Math.abs(o.P.y-P.y)<LOSE){const x=X(o.P.x*96),y=X(o.P.y*96),f=(o.dead?1:0)|(o.voy?2:0);let s=hs.get(o.hid);if(!s){hs.set(o.hid,s={});h.events.push({k:'who',h:o.hid,u:o.uid,v:o.look})}s.u=this.tickN;if(s.x===x&&s.y===y&&s.d===o.dir&&s.f===f)continue;s.x=x;s.y=y;s.d=o.dir;s.f=f;H.push(o.hid,x,y,o.dir,f)}
    for(const[k,s]of hs)if(s.u!==this.tickN){hs.delete(k);hg.push(k)}
    const dg=[],ds=h.ds||(h.ds=new Set()),on=new Set();if(this.drops.size)this.drops.near(P.lay,P.x,P.y,LOSE,d=>{on.add(d.id);if(!ds.has(d.id)){ds.add(d.id);h.events.push({k:'drop',d:{id:d.id,x:d.x,y:d.y,k:d.k,n:d.n,g:d.g,it:d.it,rr:d.rr,u:d.us.includes(h.uid)?1:0,l:d.lay,o:Math.max(0,+(OWN-(this.time-d.t)).toFixed(1)),t:Math.max(0,+(this.time-d.t).toFixed(1))}})}});
    for(const i of ds)if(!on.has(i)){ds.delete(i);dg.push(i)}if(dg.length)h.events.push({k:'dgone',d:dg});
    n+=gone.length*2+H.length/5*8+hg.length*2;const b=Buffer.allocUnsafe(n+2);let p=0;
    b[p++]=1;b[p++]=h.anew?1:0;b[p++]=P.lay;h.anew=false;b.writeUInt32LE(this.tickN,p);p+=4;b.writeUInt16LE(h.inSeq||0,p);p+=2;b.writeFloatLE(P.x,p);p+=4;b.writeFloatLE(P.y,p);p+=4;b.writeUInt16LE(add.length/7,p);p+=2;b.writeUInt16LE(gone.length,p);p+=2;
    /* Append the two counts to this same frame, after its records. */
    for(let j=0;j<add.length;j+=7){const m=add[j],fl=add[j+1],x=add[j+2],y=add[j+3],a=add[j+4],hp=add[j+5],z=add[j+6];b.writeUInt16LE(m.sid,p);b[p+2]=fl;b.writeUInt16LE(x,p+3);b.writeUInt16LE(y,p+5);b[p+7]=a;b.writeUInt16LE(hp,p+8);p+=10;if(fl&1){b[p]=m.ti;b[p+1]=m.life&255;b.writeUInt16LE(X(m.hx*96),p+2);b.writeUInt16LE(X(m.hy*96),p+4);b.writeUInt16LE(Math.min(65535,m.t.hp),p+6);p+=8}if(fl&16)b[p++]=Math.min(255,z)}
    for(const k of gone){b.writeUInt16LE(k,p);p+=2}for(let j=0;j<H.length;j+=5){const i=H[j],x=H[j+1],y=H[j+2],d=H[j+3],f=H[j+4];b.writeUInt16LE(i,p);b.writeUInt16LE(x,p+2);b.writeUInt16LE(y,p+4);b[p+6]=d;b[p+7]=f;p+=8}for(const k of hg){b.writeUInt16LE(k,p);p+=2}
    b[p++]=H.length/5;b[p++]=hg.length;return p===b.length?b:b.subarray(0,p)}
  /* ---------- 시험용 ---------- */
  state(l,x,y,r){const mobs=[];for(const m of this.mobs){if(l!=null&&m.lay!==l||x!=null&&hyp(m.x-x,m.y-y)>(r||30)||x==null&&!m.tgt&&!this.live.has(m)&&m.sid<59000)continue;const s=m._sp;mobs.push({id:m.sid,life:m.life,type:m.type,lay:m.lay,x:+m.x.toFixed(3),y:+m.y.toFixed(3),hp:Math.max(0,Math.round(m.hp)),max:m.t.hp,dead:m.dead,st:m.st,target:m.tgt?m.tgt.uid:null,air:(m.jz||0)>4,act:(m.act&&m.act.k||'')+(m.push?'P':''),side:s?[+s.px.toFixed(2),+s.py.toFixed(2)]:m._side||[0,0]})}
    return{tick:this.tickN,t:Math.round(this.time*1000),mobs,users:[...this.heroes.values()].map(h=>({uid:h.uid,id:h.hid,lay:h.P.lay,x:+h.P.x.toFixed(3),y:+h.P.y.toFixed(3),dead:h.dead,online:!!h.conn,seq:h.inSeq||0})),drops:[...this.drops.values()].map(d=>({id:d.id,x:d.x,y:d.y,it:d.it||d.k,n:d.n,owner:d.us}))}}
  /* 원하는 곳에 몬스터 n마리. clear: 둘레의 다른 몬스터는 시험이 끝날 때까지 치운다. hp: 몇 배로 */
  place(o){const l=o.lay|0,x=+o.x,y=+o.y,n=Math.min(200,o.n|0),types=[].concat(o.type||'orc').filter(t=>W.MT[t]),F=W.floors[l],r0=o.r0==null?2.5:+o.r0,ids=[];if(!F||!(x>0&&y>0)||!types.length)return{error:'x, y, type을 확인하세요'};
    if(o.clear!==0)for(const m of this.nearMobs(l,x,y,+o.clear||34))if(m.sid<59000){m.dead=true;m.noresp=1;m.resp=1e9;if(m.t.boss)m.manual=1;m.die=0;this.deadL.add(m)}else{m.dead=true;m.noresp=1;m.resp=1e9;this.deadL.add(m)}
    const sp=[];for(let k=0;ids.length<n&&k<n*400;k++){const a=k*2.39996,r=r0+Math.sqrt(k)*(o.gap?+o.gap*.35:.35),X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;if(!F.free(X,Y,.3,true)||W.RG[F.id(X|0,Y|0)]!==W.RG[F.id(x|0,y|0)]&&!l||sp.some(p=>hyp(p[0]-X,p[1]-Y)<(o.gap?+o.gap:1.25))||!F.los(x,y,X,Y)&&!o.wall)continue;const type=types[ids.length%types.length];let id;do{id=60000+(this.tmpN++%5500)}while(this.byId.has(id));sp.push([X,Y]);
      const m=this.add({sid:id,type,x:X,y:Y,lay:l,up:1});if(o.hp)m.t=Object.assign({},m.t,{hp:Math.round(m.t.hp*o.hp)}),m.hp=m.t.hp;if(o.resp!=null)m.t=Object.assign({},m.t,{resp:+o.resp/.5});else m.noresp=1;m.manual=1;ids.push(id);this.log('spawn',{m:id,type,l:0,x:X,y:Y});if(o.aggro)m.aggro=true}
    return{placed:ids.length,ids}}
  warp(o){const h=this.heroes.get(o.uid);if(!h)return{error:'없는 유저'};this.release(h);h.path.length=0;h.setLay(o.lay|0);const ok=h.setDown(+o.x,+o.y);h.renew();h.correct();return{ok,x:h.P.x,y:h.P.y}}
  oops(k,e){this.stat.err=(this.stat.err||0)+1;if(this.stat.err<20||this.test)console.error(k,e);if(this.o.strict)throw e}
  metrics(){const a=this.stat.tick.slice(-1800).sort((x,y)=>x-y),q=p=>+(a[Math.min(a.length-1,Math.floor(a.length*p))]||0).toFixed(2);const T=this.o.store&&this.o.store.tail;return{save:{ok:!this.badT,since:this.badT||0,err:this.stat.saveErr||0,read:this.stat.readErr||0,tail:T?{need:T.need,at:T.at,behind:this.o.store.seq()-T.at,same:T.same,err:T.err,last:T.last}:null},users:this.heroes.size,live:this.live.size,tick:{mid:q(.5),p95:q(.95),p99:q(.99),max:q(1),budget:+(this.dt*1000).toFixed(1)},rss:Math.round(process.memoryUsage().rss/1e6),fix:this.stat.fix,rej:this.stat.rej,kills:this.stat.kills,err:this.stat.err||0}}
};
module.exports.types=W.types;
