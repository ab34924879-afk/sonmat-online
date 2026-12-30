'use strict';
/* 유저 한 명. 게임의 규칙(gen/game.js)과 공간 엔진(engine.js)을 하나씩 가지고, 자기를 쫓거나 자기에게 가까운 몬스터를 움직인다.
   다른 유저와, 다른 유저의 엔진이 움직이는 몬스터는 몸(folk)으로만 보인다: 모두 같은 한 마리이고 서로의 자리에 들어가지 못한다 */
const W=require('./world'),rules=require('./gen/game'),duelstat=require('./gen/stat'),Vital=require('./vital'),engine=require('./engine'),RW=require('./reward'),T=require('./gen/char');
const hyp=Math.hypot,num=(v,a,b,d)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):d,str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const BUFF={speed:1.33,boost:1.2,gale:1.25};/* 게임에 있는 가장 센 값까지만 */
const CLS=['squire','knight','elf','mage'];
/* 스킬마다 게임이 쓰는 배율과 간격. 여기 없는 요청은 받지 않는다
   w: 한 번 쓸 때 한 대상이 맞는 수, cd: 다시 쓰기까지(초), aoe: 여럿을 치는가, r: 닿는 거리(칸, 몸 가장자리까지) */
const DICE={bolt:[9,18],farrow:[12,30],thunder:[10,34],brain:[30,60],frost:[9,18],ml2:[22,44],md1:[34,68]};for(const k in DICE)DICE[k].k=k;
const bow=h=>h.stat.wKind()==='bow',near=h=>h.stat.rangeP()+.6,shot=h=>h.stat.rangeP()+1.5,SP=7.6;
const RULE={
 '|1':[{n:'기본 공격',ok:()=>1,cd:h=>h.stat.atkCdP(),w:1,r:h=>bow(h)?shot(h):near(h)}],
 '|1|kl2':[{n:'태양 방패치기',ok:h=>h.P.cls==='knight'&&h.stat.br(),cd:7,w:1,aoe:1,r:1.9}],
 '|1.25':[{n:'일격필살',ok:h=>h.P.cls!=='mage'&&!bow(h),cd:3,w:1,r:near}],
 '|0.9':[{n:'삼연사',ok:h=>bow(h),cd:3,w:3,r:shot},{n:'회전 베기',ok:h=>h.P.cls==='knight',cd:7,w:3,aoe:1,r:2.6}],
 '|0.7':[{n:'회전 베기',ok:h=>h.P.cls==='knight',cd:7,w:3,aoe:1,r:2.6}],
 '|1.6':[{n:'질풍 돌격',ok:h=>h.P.cls==='knight',cd:5,w:1,r:1.6},{n:'조준 사격',ok:h=>bow(h),cd:8,w:1,r:shot}],
 '|1.1':[{n:'방패 강타',ok:h=>h.P.cls==='knight',cd:8,w:1,r:near}],
 '|1.2':[{n:'물러나 쏘기',ok:h=>bow(h),cd:8,w:1,r:shot}],
 '|0.6':[{n:'화살비',ok:h=>bow(h),cd:6,w:3,aoe:1,r:h=>h.stat.rangeP()+3.6}],
 '|0.6|ed1':[{n:'독가시 덩굴',ok:h=>h.P.cls==='elf'&&h.stat.br(),cd:9,w:1,aoe:1,r:h=>h.stat.rangeP()+3}],
 '|0.3':[{n:'독가시 덩굴',ok:h=>h.P.cls==='elf'&&h.stat.br(),cd:9,w:3,aoe:1,r:h=>h.stat.rangeP()+3.3}],
 '|1.5':[{n:'빛살 관통',ok:h=>bow(h)&&h.stat.br(),cd:6,w:1,aoe:1,r:h=>h.stat.rangeP()+2.5}],
 '|1.4':[{n:'그림자 베기',ok:h=>h.P.cls==='knight'&&h.stat.br(),cd:5,w:1,aoe:1,r:2.6}],
 'bolt|1':[{n:'화염구',ok:mage,cd:h=>.96/h.P.spdMul,w:1,r:SP+1.5}],
 'farrow|0.6':[{n:'불화살',ok:mage,cd:4,w:3,r:SP+1.5}],
 'thunder|3.6':[{n:'벼락치기',ok:mage,cd:6,w:1,r:SP+1}],
 'brain|0.42':[{n:'벼락비',ok:mage,cd:12,w:30,aoe:1,r:SP+4}],
 'frost|1':[{n:'서리 화살',ok:mage,cd:8,w:1,r:SP+1.5}],
 'ml2|1':[{n:'빛의 창',ok:h=>mage(h)&&h.stat.br(),cd:2.5,w:1,r:SP+1}],
 'ml2|2':[{n:'빛의 창(언데드)',ok:h=>mage(h)&&h.stat.br(),cd:2.5,w:1,r:SP+1,undead:1}],
 'md1|1':[{n:'공허 낙하',ok:h=>mage(h)&&h.stat.br(),cd:11,w:1,aoe:1,r:SP+3.3}]};
function mage(h){return h.P.cls==='mage'}
const UNDEAD=new Set(['zombie','ghoul','mummy','bogm','skel','gskel','skull','wraith','gwraith','banshee','zombie2','skull2','skel2','wraith2','ghoul2','banshee2','iwraith','ighoul']);
const dock=(x,y)=>{for(let i=0;i<W.docks.length;i++)for(const s of[0,1])for(const p of W.docks[i][s])if(hyp(p[0]-x,p[1]-y)<4)return[i,s];return null};
const LEAP={dash:{len:7,cd:4.5,cls:'knight'},back:{len:2.8,cd:7,cls:'elf'},blink:{len:3.4,cd:9,cls:'mage'}};

const MARK=new Uint32Array(32*32);let markT=0;
const Hero=module.exports=class Hero{
  constructor(room,uid,hid){this.room=room;this.uid=uid;this.hid=hid;this.mobs=[];this.fw=new Map();this.conn=null;this.look={};this.hpP=100;this.ptyN=0;this.pmS='';this.events=[];this.queue=[];this.hitSeq=0;this.tk=new Map();this.lcd={};this.path=[];this.bud=0;this.ext=0;this.stuck=0;this.kn=0;this.knp=[];this.fix=0;this.fixAck=0;this.dir=0;this.seen=new Map();this.awards=[];this.dead=false;this.voy=false;this.gone=0;this.hits=[];this.pty='';this.inv=new Map();this.ptyT=0;this.act=-1e9;this.part=0;this.partT=0;this.gainT=-1e9;this.lost=0;this.owed=0;
    const P=this.P={x:0,y:0,lay:0,lv:1,cls:'squire',clsLv:0,learn:[],hpA:[],buffs:[],spdMul:1,mvMul:1,dead:false,voy:null,dot:null},INV=this.INV={eq:{},bag:[]};P.traitHit=(d,t)=>this.ch?this.ch.traitHit(d,t):d;this.setLay(0);
    const F=k=>(...a)=>this.F[k](...a),FL=Object.assign({},W.floors[0],{solid:(x,y)=>this.F.solid(x,y),town:(x,y)=>this.F.town(x,y),sightBlock:(x,y)=>this.F.sightBlock(x,y),free:(x,y,r,m)=>this.F.free(x,y,r,m),los:F('los'),tPass:(i,j)=>this.F.tPass(i,j),dk1Edge:(x,y)=>this.F.dk1Edge(x,y)});
    this.stat=Object.assign(duelstat(P,INV,()=>false),{PROCW:W.PROCW});
    const h=this;this.tele=[];this.eproj=[];this.drops=[];this.kills=[];
    this.G=rules(FL,{P,INV,R:Math.random,stat:this.stat,Math,Date,tele:this.tele,eproj:this.eproj,gusts:[],fires:[],drops:this.drops,day:room.day,
      snd:{play(k,o){if(k==='hit'&&o)h.crit=!!o.crit}},
      hwalk(dx,dy){if(h.F.free(P.x+dx,P.y,.26,false))P.x+=dx;if(h.F.free(P.x,P.y+dy,.26,false))P.y+=dy},
      hurt(m,k,mag,sure){h.hurt(m,k,mag,sure)},missed(){h.send({k:'dodge'})},kn5:this.kn5=engine.knight5(),kn5E:()=>h.kn5E('third'),bossGear:(m,put)=>{const B=T.BOSSGEAR[m.type];if(!B||m.tmp||Math.random()>=T.BOSSGEAR_RATE)return;const L=B.filter(k=>{const it=h.stat.ITEMS[k];return it.cls2?it.cls2.includes(P.cls):!it.cls||it.cls===P.cls});if(L.length)put(L[Math.floor(Math.random()*L.length)])},xp(m){h.kills.push([m,h.drops.length])},whiff(m){const df=m.t.def||0,lv=Math.max(1,m.t.lv|0);h.miss=Math.random()<Math.min(.85,df/(df+lv+6)*1.4)?1:2;m.aggro=true;if(m.st!=='return')m.st='chase'},
      blocked(){h.miss=3},bossKilled(m){room.bossKilled(m)},addBuff(k,mul,t){P.buffs=P.buffs.filter(b=>b.kind!==k);P.buffs.push({kind:k,mul,t});h.send({k:'curse',mul,t})}});
    this.S=engine();this.G.use(this.S,{folk:()=>this.folk(),seen:m=>!m.fresh})}
  setLay(l){this.P.lay=l;this.F=W.floors[l]}
  /* 유저의 능력. 시험판은 기기가 보낸 것을 범위 안에서 받는다 (정식에서는 저장 데이터를 서버가 읽어야 한다) */
  setChar(c){if(!c||typeof c!=='object')return;const P=this.P,own=!!this.ch;if(own)return;P.lv=num(c.lv,1,49,P.lv)|0;if(CLS.includes(c.cls)&&(!this.born||P.cls==='squire'))P.cls=c.cls;this.born=1;/* 직업은 한 번 정하면 그대로 */P.clsLv=num(c.clsLv,0,49,P.clsLv)|0;
    if(Array.isArray(c.learn))P.learn=c.learn.filter(x=>typeof x==='string'&&x.length<24).slice(0,80);if(Array.isArray(c.hpA))P.hpA=c.hpA.filter(v=>typeof v==='number'&&v>0&&v<40).slice(0,60);
    if(Array.isArray(c.buffs)){const cur=P.buffs.filter(b=>b.kind==='curse'&&b.t>0);P.buffs=c.buffs.filter(b=>b&&typeof b.kind==='string'&&b.kind!=='curse').slice(0,16).map(b=>({kind:b.kind.slice(0,12),mul:num(b.mul,.5,BUFF[b.kind]||1,1),t:num(b.t,0,3600,0)})).concat(cur)}
    if(c.eq&&typeof c.eq==='object'){for(const k in this.INV.eq)delete this.INV.eq[k];let n=0;for(const k in c.eq)if(k.length<8&&typeof c.eq[k]==='string'&&n++<16)this.INV.eq[k]=c.eq[k].slice(0,80).replace(/\+(.*)$/,(s,n)=>/^\d{1,2}$/.test(n)&&n<=15?s:'')}this.buffs(0)}
  /* 서버가 가진 캐릭터를 쓴다: 기기가 보낸 레벨, 장비, 스킬은 듣지 않는다 */
  own(ch){this.ch=ch;this.told={};const d=ch.d,P=this.P;this.INV.eq=d.eq;this.INV.bag=d.bag;P.hpA=d.hpA;P.learn=d.learn;this.sync();this.V=new Vital(this);if(d.voy){/* 배 위에서 끊겼다: 탄 선착장으로 돌아왔으니 표를 돌려준다 */ch.alight(true);this.room.dirty.add(this)}this.tell()}
  sync(){const d=this.ch.d,P=this.P;P.lv=d.lv;P.cls=d.cls;P.clsLv=d.clsLv;P.learn=d.learn;P.hpA=d.hpA;Object.assign(this.INV,{eq:d.eq,bag:d.bag});Object.assign(this.look,{n:d.nm,g:d.gender,c:d.cls,l:d.lv,eq:Object.assign({},d.eq)})}
  changed(){this.sync();this.room.dirty.add(this)}
  /* 지난번에 알린 것과 다른 것만 */
  tell(){const v=this.ch.view(),o={};let n=0;for(const k in v){const s=JSON.stringify(v[k]);if(s!==this.told[k]){this.told[k]=s;o[k]=v[k];n++}}if(n)this.send({k:'me',v:o})}
  buffs(dt){let m=1,v=1;const P=this.P;for(const b of P.buffs){b.t-=dt;if(b.t<=0)continue;if(b.kind==='speed'||b.kind==='boost')m*=b.mul;else if(b.kind==='gale'||b.kind==='curse')v*=b.mul}if(dt)P.buffs=P.buffs.filter(b=>b.t>0);P.spdMul=m;P.mvMul=v}
  /* 이 유저의 화면을 처음부터 다시 채운다 (들어올 때, 층이나 마을로 옮길 때) */
  renew(){this.seen.clear();this.hs=null;this.ds=null;this.anew=true}
  send(e){this.events.push(e)}
  /* 끊기면 5초 동안 맞지 않는다. 그 보호는 1분에 한 번뿐: 끊었다 잇기를 되풀이해 피할 수 없다 */
  /* 준 피해의 주인: 같은 계정이라도 다른 칸의 캐릭터는 남이다 */
  get dk(){return this.ch?this.uid+'/'+this.ch.slot:this.uid}
  get alive(){return!this.dead&&!this.voy&&!(this.gone&&this.spared)}
  /* ---------- 몸으로만 보이는 이웃 ---------- */
  folk(){const P=this.P,out=[];/* 엔진은 24칸(가로+세로)까지 본다. 그 가운데 맡은 몬스터나 이 유저에게서 FAR칸 안의 몸만 준다: 그보다 먼 몸은 닿지 않아 움직임이 달라지지 않는다 (room.test.js가 다 줄 때와 하나하나 견준다).
       4칸 격자에 몬스터마다 둘레를 칠하고, 칠한 칸의 몸만 고른다 */
    const F=Hero.FAR,B=16,D=B*2,mk=MARK,ox=P.x-B*4,oy=P.y-B*4,T=++markT,all=F>24;const paint=(x,y)=>{const a=Math.max(0,Math.floor((x-F-ox)/4)),b=Math.min(D-1,Math.floor((x+F-ox)/4)),d=Math.min(D-1,Math.floor((y+F-oy)/4));for(let j=Math.max(0,Math.floor((y-F-oy)/4));j<=d;j++)for(let i=a;i<=b;i++)mk[j*D+i]=T};
    let x0=P.x,x1=P.x,y0=P.y,y1=P.y;paint(P.x,P.y);for(const m of this.mobs){if(m.x<x0)x0=m.x;else if(m.x>x1)x1=m.x;if(m.y<y0)y0=m.y;else if(m.y>y1)y1=m.y;paint(m.x,m.y)}x0=Math.max(x0-F,P.x-24);x1=Math.min(x1+F,P.x+24);y0=Math.max(y0-F,P.y-24);y1=Math.min(y1+F,P.y+24);
    this.room.box(P.lay,x0,y0,x1,y1,m=>{if(m.dead||m.own===this||(m.jz||0)>4||m.x<x0||m.x>x1||m.y<y0||m.y>y1||Math.abs(m.x-P.x)+Math.abs(m.y-P.y)>24||!all&&mk[Math.floor((m.y-oy)/4)*D+Math.floor((m.x-ox)/4)]!==T)return;let w=this.fw.get(m.sid);const s=m._sp,px=s?s.px:m._side?m._side[0]:0,py=s?s.py:m._side?m._side[1]:0;if(!w||w.body.type!==m.type)this.fw.set(m.sid,w={dx:0,dy:0,v:{h:1},body:{type:m.type,px:0,py:0}});w.dx=m.x;w.dy=m.y;w.body.px=px;w.body.py=py;w.u=this.room.tickN;out.push(w)});
    for(const h of this.room.heroes.values())if(h!==this&&h.P.lay===P.lay){const dx=Math.abs(h.P.x-P.x);if(dx>24||!(dx+Math.abs(h.P.y-P.y)<=24)||!h.alive)continue;let w=this.fw.get(h);if(!w)this.fw.set(h,w={v:{h:1}});w.dx=h.P.x;w.dy=h.P.y;w.u=this.room.tickN;out.push(w)}
    if(this.fw.size>out.length+40)for(const[k,w]of this.fw)if(w.u!==this.room.tickN)this.fw.delete(k);return out}
  /* ---------- 한 틱 ---------- */
  /* 맡은 몬스터가 모두 쉬거나 거닐 뿐이면 두 틱에 한 번, 두 틱만큼을 한 번에 셈한다. 어느 유저에게 보내는 꾸러미 사이에도 꼭 한 번씩 움직이므로 고르게 걷는다. 싸움이 있으면 언제나 매 틱이다 */
  get calm(){if(this.out||this.eproj.length)return false;for(const m of this.mobs)if(m.st!=='idle'||m.aggro||m.act||m.push||m.fresh||m.jz>0||m.ak>0||m.hs>0)return false;return true}
  step(dt){const{P,G,room}=this;P.dead=!this.alive;if(this.ch&&this.ch.d.cons.spd0>0&&!this.voy&&P.lay!==3&&(P.lay||!W.home(P.x,P.y))&&this.ch.leaveHome())this.changed();if(this.V)this.V.step(dt);const safe=this.F.town(P.x,P.y)||this.voy,x0=P.x,y0=P.y;this.buffs(dt);
    this.owe=(this.owe||0)+dt;if((room.tickN+this.hid)%2===0&&this.calm)return this.stride(dt,x0,y0);const run=dt;dt=this.owe;this.owe=0;
    const cm=this.mobs;for(const m of cm){m._a0=m.act;m._k0=m.ak}
    G.set({lay:P.lay,time:room.time,mobs:cm,safe});G.loop(dt);let born;for(const m of cm)if(!m.sid)(born||(born=[])).push(m);if(born)room.summoned(this,born);
    for(const m of cm){m.fresh=0;if(m.push)this.slide(m,dt);if(m._a0&&m.act!==m._a0)this.splash(m,m._a0);const a=m.act;if(a&&a.k==='charge'&&a.t>=a.wind)this.rushOthers(m,a);
      if(a&&a!==m._a0)room.say(m,{k:'act',m:m.sid,s:a.k,u:this.hid,x:a.tx,y:a.ty,x0:m.x,y0:m.y,dx:a.dx,dy:a.dy,len:a.len,wind:a.wind,air:a.air,r:a.r,lg:a.lg?1:0});
      else if(m.ak===1&&!a)room.say(m,{k:'atk',m:m.sid,a:m.am,u:this.hid,r:m.t.ranged?1:0});
      if(m.enr&&!m._enr){m._enr=1;room.say(m,{k:'enr',m:m.sid})}}
    for(const t of this.tele)room.say(t.m,{k:'tele',m:t.m.sid,s:t.k,x:t.x,y:t.y,x1:t.x1,y1:t.y1,r:t.r,w:t.w,dur:t.dur,f:t.follow?1:0,col:t.col});this.tele.length=0;
    /* 몬스터가 쏜 것 */for(const q of this.eproj)if(!q.id){q.id=++room.projN;room.say(q.m,{k:'proj',id:q.id,m:q.m.sid,s:q.k,u:this.hid,x:q.x,y:q.y,fx:q.fx,fy:q.fy})}
    if(this.eproj.length){const b=this.eproj.slice();G.stepEProj(dt);for(const q of b){if(q.fx!=null&&this.eproj.includes(q))this.room.projOthers(this,q,dt);if(!this.eproj.includes(q))room.sayAt(P.lay,q.x,q.y,{k:'pend',id:q.id})}}
    if(P.dot&&this.V)this.V.poison(P.dot.t,P.dot.dps);if(P.dot){this.send({k:'dot',t:P.dot.t,dps:P.dot.dps,m:P.dot.m.sid});P.dot=null}
    /* 몬스터가 밀쳐 낸 만큼은 기기에도 알려 준다. 그 전에 떠난 위치 보고에는 그만큼을 더해서 듣는다 */
    this.stride(run,x0,y0)}
  stride(dt,x0,y0){const P=this.P;this.knocked(P.x-x0,P.y-y0);if(this.alive)this.walk(dt)}
  /* 참여 시간 (reward.js): 지금 남은 것, 더하기 */
  joined(){return Math.max(0,this.part-(this.room.time-this.partT))}
  joinIn(passive,gain=RW.RULES.gain){const t=this.room.time,U=RW.RULES;if(!passive)this.act=t;if(t-this.gainT<1)return;this.gainT=t;this.part=Math.min(U.active,this.joined()+gain);this.partT=t}
  knocked(dx,dy){if(hyp(dx,dy)<.005)return;const k=++this.kn;this.knp.push([k,dx,dy]);if(this.knp.length>40)this.knp.shift();for(const q of this.path){q[0]+=dx;q[1]+=dy}this.send({k:'kn',i:k,dx:+dx.toFixed(3),dy:+dy.toFixed(3)})}
  /* 밀쳐진 몬스터 (방패 강타, 사슬 당기기): 게임의 SK40과 같은 미끄러짐 */
  slide(m,dt){const q=m.push;if(m.dead){m.push=null;return}const e=u=>1-(1-u)*(1-u),u0=Math.max(0,q.t/q.dur);q.t+=dt;if(q.t<=0)return;const u1=Math.min(1,q.t/q.dur),d=q.len*(e(u1)-e(u0));m.hs=Math.max(m.hs||0,.06);this.G.mobMv(m,q.ux*d,q.uy*d,'knock');if(u1>=1)m.push=null}
  /* 땅을 치는 특수 공격은 그 자리에 있던 다른 유저도 맞는다 */
  splash(m,a){if(m.dead)return;const R={slam:[1.3,0,.6],nova:[1.8,1,1.4],leap:[1.5,0,.8],rock:[1.4,0,.5],mark:[1.5,1,0]}[a.k];if(!R)return;const full=a.k==='leap'?a.wind+a.air:a.k==='rock'?a.wind+a.fly:a.wind;if(a.t<full-1e-6)return;const self=a.k==='slam'||a.k==='nova',x=self?m.x:a.tx,y=self?m.y:a.ty;
    for(const h of this.room.heroes.values())if(h!==this&&h.alive&&h.P.lay===this.P.lay&&(self?hyp(h.P.x-x,h.P.y-y)-W.floors[0].MOBR(m):hyp(h.P.x-x,h.P.y-y))<a.r&&!h.F.town(h.P.x,h.P.y)){h.hurt(m,R[0],R[1]);if(R[2])h.thrown(m,R[2]);if(a.k==='mark'&&Math.random()>=this.G.mrResist(h.stat.mrP())){h.P.buffs=h.P.buffs.filter(b=>b.kind!=='curse');h.P.buffs.push({kind:'curse',mul:.7,t:3});h.send({k:'curse',mul:.7,t:3})}}}
  rushOthers(m,a){for(const h of this.room.heroes.values())if(h!==this&&h.alive&&h.P.lay===this.P.lay&&!(a.hs&&a.hs.has(h))&&hyp(h.P.x-m.x,h.P.y-m.y)-W.floors[0].MOBR(m)<.95&&!h.F.town(h.P.x,h.P.y)){(a.hs=a.hs||new Set()).add(h);h.hurt(m,1.4,0);h.thrown(m,1.1)}}
  thrown(m,f){const P=this.P,x0=P.x,y0=P.y,dx=P.x-m.x,dy=P.y-m.y,L=hyp(dx,dy)||1;this.S.thrown=1;for(let k=0;k<6;k++)this.S.hero(dx/L*f/6,dy/L*f/6,.25,0);this.S.thrown=0;this.knocked(P.x-x0,P.y-y0)}
  /* 맞은 피해. 갑옷과 마법 저항까지 서버가 계산하고, 방패 올리기 같은 자기 보호 스킬은 기기가 뺀다 (시험판) */
  hurt(m,k=1,mag=0,sure=0){if(!this.alive)return;/* 기본 공격의 빗나감 (게임의 MOBMISS) */if(!sure&&k===1&&!mag&&this.G.MOBMISS.roll(m)){this.G.MOBMISS.show();return}let d=this.G.mobBlow(m,k,mag);if(mag)d=Math.max(1,Math.round(d*(1-this.G.MOBMISS.mcut(this.stat.mrP()))));if(this.V)d=this.V.hurt(d);this.lost=Math.min(5e3,this.lost+d);if(this.room.time-this.act<=RW.RULES.tank)this.joinIn(1);this.send({k:'hurt',m:m.sid,d,h:this.V?Math.ceil(this.V.hp):undefined});this.room.log('hurt',{m:m.sid,u:this.uid,d})}
  /* 기사 보완 (world/knight5.js): 방패 막기와 세 번째 타격은 서버가 셈하고, 짧은 돌진은 서버가 허락한 만큼만 빨라진다 */
  kn5E(w){const V=this.V,h=this;return{P:{cls:this.P.cls,dead:!this.alive,x:this.P.x,y:this.P.y,get hp(){return V?V.hp:0},set hp(v){if(V)V.hp=v}},R:Math.random,maxHp:this.stat.maxHp(),shield:!!this.INV.eq.sh,float(x,y,t){h.send({k:'kn5',w,x:+x.toFixed(2),y:+y.toFixed(2)})}}}
  run(id){const R=this.room,t=R.time,m=R.byId.get(id),K=this.kn5;if(this.P.cls!=='knight'||!this.alive||t<(this.lcd.run||0)||!m||m.dead||m.lay!==this.P.lay||hyp(m.x-this.P.x,m.y-this.P.y)<K.FAR-.9/* 소식이 오는 동안 좁혀진 만큼 */||hyp(m.x-this.P.x,m.y-this.P.y)>20){R.reject(this,'run','쓸 수 없는 돌진');return}
    this.lcd.run=t+K.WAIT*.92;this.lend(W.speed*this.P.spdMul*this.P.mvMul*(K.MUL-1)*(K.RUN+.05))}
  /* 걷기보다 더 갈 수 있는 거리를 빌려준다. 2초 안에 쓰지 않으면 없어진다: 모아 두었다가 한꺼번에 멀리 가지 못한다 */
  lend(n){this.ext=Math.min(9,this.ext+n);this.extT=this.room.time+2}
  /* ---------- 걷기: 기기가 말한 자리까지 서버가 직접 걸어 본다 ---------- */
  /* 기기가 말한 상태: 쓰러짐, 배. 걸어도 되면 true
     한 번 쓰러지면 마을에서만 일어난다. 배는 선착장에서만 타고 그 배가 닿는 선착장에서만 내린다: 맞기 직전에만 켜서 피하거나 멀리 옮겨 갈 수 없다 */
  state(dead,voy,x,y,fix){const R=this.room,t=R.time,P=this.P;if(this.V&&dead&&!this.dead)dead=false;/* 쓰러졌는지는 서버가 안다 */if(dead&&!this.dead){this.voy=false;this.fall();return false}
    if(this.dead){if(dead){this.upT=0;return false}if(!this.upT)this.upT=t;if(t-this.downT>=2&&!P.lay&&this.F.town(P.x,P.y))this.wake();else if(t-this.upT>1.5){this.home();this.wake()}return false}
    if(voy){if(!this.voy){const d=P.lay?null:dock(P.x,P.y);if(!d||t<(this.voyN||0)){if(t>=(this.voyN||0))R.reject(this,'voy','선착장이 아닌 곳에서 배');this.voyN=t+1;return true}const no=this.ch&&this.ch.board(d[0]);if(no){R.reject(this,'voy',no);this.voyN=t+1;this.send({k:'novoy',s:no});return true}this.voy=true;this.vs={line:d[0],side:d[1],t,x:P.x,y:P.y};if(this.ch)this.changed()}
      this.path.length=0;if(fix===this.fix&&x>0&&y>0&&x<W.N&&y<W.N){P.x=x;P.y=y}return false}
    if(this.voy){this.land(x,y);return false}return true}
  fall(){this.dead=true;this.downT=this.room.time;this.upT=0;this.path.length=0;this.room.log('down',{u:this.uid})}
  wake(){this.dead=false;if(this.V)this.V.rise();this.room.log('up',{u:this.uid})}
  home(){this.room.release(this);this.setLay(0);this.setDown(...W.start);this.renew();this.correct()}
  land(x,y){const d=dock(x,y),v=this.vs,P=this.P,ok=d&&d[0]===v.line&&(d[1]===v.side||this.room.time-v.t>=8);this.voy=false;this.path.length=0;this.knp.length=0;if(this.ch){const over=ok&&d[1]!==v.side;this.ch.alight(!over);if(over&&d[0]===2&&d[1]===1)this.ch.graduate();this.changed()}if(!ok)this.room.reject(this,'voy','배가 닿지 않는 곳에서 내림',{x,y});this.setDown(ok?x:v.x,ok?y:v.y);if(!ok||hyp(P.x-x,P.y-y)>.05)this.correct();return ok}
  /* 저장하거나 떠날 때의 자리: 배 위라면 배를 탄 선착장 */
  spot(){const p=this.voy?this.vs:this.P;return{x:+p.x.toFixed(2),y:+p.y.toFixed(2),lay:this.voy?0:this.P.lay}}
  speed(){return W.speed*this.P.spdMul*this.P.mvMul*1.15/* 바람의 가호 */}
  claim(x,y,kn,fix){if(fix!==this.fix||!this.alive)return;for(const[k,a,b]of this.knp)if(k>kn){x+=a;y+=b}while(this.knp.length&&this.knp[0][0]<=kn)this.knp.shift();const P=this.P,q=this.path,l=q.length?q[q.length-1]:[P.x,P.y];
    if(hyp(x-P.x,y-P.y)>this.speed()*1.8+this.ext+1.2){this.room.reject(this,'move','너무 먼 이동',{x,y});this.correct();return}
    if(hyp(x-l[0],y-l[1])<.004)return;q.push([x,y]);if(q.length>60)q.splice(0,q.length-60)}
  correct(){this.path.length=0;this.stuck=0;this.fix=(this.fix+1)&255;this.send({k:'pos',x:+this.P.x.toFixed(3),y:+this.P.y.toFixed(3),l:this.P.lay,i:this.fix});this.room.stat.fix++}
  walk(dt){if(this.ext&&this.room.time>this.extT)this.ext=0;const{P,S,path}=this,v=this.speed()/1.15*(this.P.learn.includes('wind')||this.P.cls==='elf'?1.06:1.03);/* 오래 걸으면 제 빠르기 (바람의 가호는 10초에 2초), 늦게 온 소식은 1초 남짓까지 몰아서 따라잡는다 */this.bud=Math.min(this.bud+v*dt,v*1.15);if(!path.length){this.stuck=0;return}let left=this.bud+this.ext,used=0,moved=0;
    while(path.length&&left>1e-4){const q=path[0],dx=q[0]-P.x,dy=q[1]-P.y,L=hyp(dx,dy);if(L<.004){path.shift();continue}const s=Math.min(L,left),x=P.x,y=P.y;S.hero(dx/L*s,dy/L*s,.26,dt);const g=hyp(P.x-x,P.y-y);left-=s;used+=s;moved+=g;if(hyp(q[0]-P.x,q[1]-P.y)<.02){path.shift();continue}if(g<s*.6||s<L){if(path.length>1&&g<s*.6)path.shift();else break}}
    const b=Math.min(this.bud,used);this.bud-=b;this.ext=Math.max(0,this.ext-(used-b));const e=path.length?hyp(path[path.length-1][0]-P.x,path[path.length-1][1]-P.y):0;
    if(e>.1&&moved<this.speed()*dt*.3){this.stuck+=dt;if(e>.25&&this.stuck>.2||this.stuck>.7)this.correct()}else this.stuck=0}
  /* 돌격, 물러나기, 순간이동은 걷기보다 빠르다: 그 직업이 그 간격으로만 */
  leap(k,x,y){const L=LEAP[k],t=this.room.time;if(!L||this.P.cls!==L.cls||t<(this.lcd[k]||0)||this.V&&!(this.V.cd['sk:'+k]>t+1)){this.room.reject(this,'leap','쓸 수 없는 이동 스킬 '+k);return}this.lcd[k]=t+L.cd*.92;
    if(k!=='blink'){this.lend(L.len);return}const P=this.P;if(!(isFinite(x)&&isFinite(y))||hyp(x-P.x,y-P.y)>L.len+.8||!this.F.free(x,y,.2,false)){this.room.reject(this,'leap','순간이동할 수 없는 곳');this.correct();return}this.path.length=0;P.x=x;P.y=y;if(!this.S.room(x,y)){this.setDown(x,y);this.correct()}}
  /* 몸이 겹치지 않는 가장 가까운 빈자리에 내려선다 */
  setDown(x,y){const P=this.P,near=[...this.room.heroes.values()].filter(h=>h!==this&&!h.gone&&!h.voy&&h.P.lay===P.lay&&hyp(h.P.x-x,h.P.y-y)<15),ok=(a,b)=>this.F.free(a,b,.26,false)&&!near.some(h=>hyp(h.P.x-a,h.P.y-b)<.8)/* 다른 유저와도 겹치지 않게 */&&!this.room.bodyAt(P.lay,a,b,this);for(let r=0;r<14;r+=.25)for(let i=0,n=r?Math.ceil(r*12):1;i<n;i++){const a=i/n*6.283,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;if(ok(X,Y)){P.x=X;P.y=Y;return true}}P.x=x;P.y=y;return false}
  /* 계단, 귀환, 부활, 배: 층이 바뀌거나 마을로 가는 것만 */
  jump(x,y,l){if(!(isFinite(x)&&isFinite(y))||!W.floors[l])return false;if(this.voy)return l===0&&this.land(x,y);const P=this.P,R=this.room,town=l===0&&W.floors[0].town(x,y);if(!this.dead&&l===P.lay&&hyp(x-P.x,y-P.y)<1.2)return true;const q=this.V&&this.V.tp,tp=!this.dead&&q&&q.t>R.time&&q.l===l&&l===P.lay&&hyp(x-q.x,y-q.y)<1.5;
    /* 계단과 문 (그 앞에서 그 너머로), 귀환과 부활 (마을로) */const door=!this.dead&&W.doors.some(d=>d.l===P.lay&&d.tl===l&&hyp(d.x-P.x,d.y-P.y)<4&&hyp(d.tx-x,d.ty-y)<4),paid=!this.V||this.V.ret>R.time;/* 귀환은 주문서를 쓴 뒤에만 */if(this.dead?!town||R.time-this.downT<1:!door&&!tp&&!(town&&paid)){R.reject(this,'jump','걸어서만 갈 수 있는 곳',{x,y,l});this.correct();return false}
    if(this.V&&!door){if(tp)this.V.tp=null;else this.V.ret=0}if(this.dead)this.wake();this.path.length=0;this.knp.length=0;this.ext=0;this.room.release(this);this.setLay(l);const free=this.F.free(x,y,.2,false);if(free)this.setDown(x,y);else{this.P.x=x;this.P.y=y}this.renew();if(hyp(this.P.x-x,this.P.y-y)>.05)this.correct();return true}
  /* ---------- 때리기 ---------- */
  take(key,cap,per){const t=this.room.time;let b=this.tk.get(key);if(!b)this.tk.set(key,b={v:cap,t});b.v=Math.min(cap,b.v+(t-b.t)*per);b.t=t;if(b.v<1)return false;b.v-=1;return true}
  hit(q){const R=this.room,no=(c,w)=>{R.reject(this,'hit',w,{m:q.m,x:q.x,sk:q.k});this.send({k:'hr',s:q.s,w:9,m:q.m});return false};
    if(!Number.isInteger(q.s)||q.s<=this.hitSeq)return no(1,'이미 받은 공격');this.hitSeq=q.s;if(!this.alive)return no(2,'싸울 수 없는 상태');
    const m=R.byId.get(q.m);if(!m||m.lay!==this.P.lay)return no(3,'없는 몬스터');if(m.dead||q.l!=null&&q.l!==(m.life&255))return no(4,'이미 죽은 몬스터');if(m.t.guard)return no(5,'경비병');
    const L=RULE[(q.k||'')+'|'+q.x+(q.d?'|'+q.d:'')],r=L&&L.find(r=>r.ok(this)&&(!r.undead||UNDEAD.has(m.type)));if(!r)return no(7,'이 캐릭터에게 없는 공격');
    const d=this.G.dist(this.P,m),reach=(typeof r.r==='function'?r.r(this):r.r)+.9/* 기기에 보이는 자리는 조금 앞의 것이다 */;if(d>reach)return no(8,`너무 먼 공격 (${d.toFixed(1)}칸, ${reach.toFixed(1)}칸까지)`);
    if(this.V&&!this.V.ticket(r.n,q.m,m))return no(10,'쓰지 않은 스킬 '+r.n);
    const cd=typeof r.cd==='function'?r.cd(this):r.cd;if((!this.V||r.n==='기본 공격')&&!this.take(r.n+(r.aoe?q.m:''),r.w*1.35+(r.w===1?.65:0),r.w/(cd*.93)))return no(9,'너무 잦은 공격 '+r.n);
    this.strike(m,q,r)}
  strike(m,q){const R=this.room,near=R.nearMobs(m.lay,m.x,m.y,9),h0=near.map(o=>o.hp),st0=near.map(o=>o.st==='chase'&&o.tgt);this.miss=0;this.crit=false;this.kills.length=0;this.drops.length=0;this.G.set({lay:this.P.lay,time:R.time,mobs:near});this.G.hit(m,q.x,q.k?DICE[q.k]:undefined);
    if(!m.dead&&!this.miss&&!m.t.boss){const s=q.d==='kl2'?1.6:q.d==='ed1'?2.5:0;if(s){m.hs=Math.max(m.hs||0,s);m.j2r=R.time+s}else if(q.x===.3&&m.j2r>R.time)m.hs=Math.max(m.hs||0,m.j2r-R.time);
      if(q.x===1.1){const dx=m.x-this.P.x,dy=m.y-this.P.y,l=hyp(dx,dy)||1;m.act=null;m.path=null;m.push={ux:dx/l,uy:dy/l,len:1,dur:.16,t:0}}}
    if(q.k==='frost'&&!m.dead&&!this.miss)m.slowU=R.time+3;
    let dmg=0;near.forEach((o,i)=>{const d=Math.max(0,h0[i])-Math.max(0,o.hp);if(o===m)dmg=d;if(d>0||o===m&&this.miss&&this.miss<3){if(d>0){this.joinIn();if(!o.dm)o.dmT=R.time;o.dm=o.dm||new Map();o.dm.set(this.dk,(o.dm.get(this.dk)||0)+d);(o.dm.lv=o.dm.lv||{})[this.dk]=this.P.lv;/* 떠난 뒤에도 레벨 차이를 셈하려고 */R.log('dmg',{m:o.sid,l:o.life,u:this.uid,d,hp:Math.max(0,o.hp),s:q.s})}o.lastHit=Date.now();if(!o.dead)R.aim(o,this,st0[i])}});
    if(this.V)this.V.dealt(q,dmg);if(this.miss)R.log('miss',{m:m.sid,u:this.uid,s:q.s,w:this.miss});
    const r={k:'hr',s:q.s,m:m.sid,l:m.life&255,d:dmg,c:this.crit?1:0,w:this.miss,hp:Math.max(0,m.hp)};this.send(r);R.hr.push([r,m,m.life]);
    for(let i=0;i<this.kills.length;i++){if(this.V)this.V.kill();const[o,a]=this.kills[i],b=i+1<this.kills.length?this.kills[i+1][1]:this.drops.length;R.killed(o,this,this.drops.slice(a,b))}this.kills.length=0;this.drops.length=0;this.G.set({mobs:this.mobs})}
  /* 사슬 당기기: 가까운 순서로 네 마리까지 */
  pull(ids){const R=this.room,t=R.time;if(this.P.cls!=='knight'||t<(this.lcd.pull||0)||this.V&&!(this.V.cd['sk:pull']>t+9)||!Array.isArray(ids)||!this.alive)return R.reject(this,'pull','쓸 수 없는 스킬');this.lcd.pull=t+12*.9;this.joinIn();let n=0;for(const i of ids.slice(0,4)){const m=R.byId.get(i);if(!m||m.dead||m.t.boss||m.t.guard||m.lay!==this.P.lay||this.G.dist(this.P,m)>5.4||!this.F.los(this.P.x,this.P.y,m.x,m.y))continue;const dx=this.P.x-m.x,dy=this.P.y-m.y,l=hyp(dx,dy)||1,c=m.st==='chase'&&m.tgt;m.aggro=true;m.st='chase';m.sw=0;R.aim(m,this,c);if(l>1.25){m.act=null;m.path=null;m.push={ux:dx/l,uy:dy/l,len:l-1.15,dur:.32,t:-.17}}n++}return n}
};
/* 이보다 먼 몸은 몬스터의 움직임에 닿지 않는다 */Hero.FAR=8;
