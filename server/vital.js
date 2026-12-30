'use strict';
/* 3단계: 서버가 가진 캐릭터의 HP, MP, 자연 회복, 물약, 스킬의 MP와 재사용 시간, 버프, 맞을 때의 방어 스킬.
   수치와 식은 게임의 것 그대로다 (index.html의 regenTick, drink*, SK40, J2). 기기는 "이 스킬을 쓴다", "이 물약을 마신다"고만 말한다 */
const GROW=require('./grow'),CO=require('./coop');
const hyp=Math.hypot,R=Math.random,ri=(a,b)=>a+Math.floor(R()*(b-a+1)),SPR=7.6,HEAL=9.15/* 게임은 9칸. 자리를 1/96칸으로 줄이고 내 자리가 한 걸음 늦게 오는 만큼만 더 */; /* 마법이 닿는 거리 (hero.js의 SP) */
const RGST={squire:[14,10],knight:[18,9],elf:[13,14],mage:[12,18]},RGLV=[30,25,20,16,14,12,11,10,9,3,2];
const wisMp=w=>w>=19?4:w>=17?3:w>=15?2:1,potMp=(c,w)=>c==='knight'?2:w<=12?1:w-11;
const POT={hp0:[8,17],hp:[12,30],hp2:[35,55],hp3:[60,85]};
/* 쌓이는 물약: [버프, 세기, 한 병(초), 최대(초)] */
const STACK={mp:['mana',1,300,1800],spd0:['speed',1.15,180,1080],spd:['speed',1.33,300,1800],boost:['boost',1.2,300,1200]};
/* mp, cd(초), w: 무기, buff: [종류, 세기], hits: 한 번에 한 대상을 때리는 수 (hero.js의 RULE과 짝), aoe */
const CAST={
 'sk:main':{mp:h=>h.stat.wKind()==='bow'?10:3,cd:h=>h.P.cls==='mage'&&h.stat.wKind()==='staff'?.96/h.P.spdMul:3,hits:h=>h.stat.wKind()==='bow'?3:1},
 'sk:guard':{cls:'knight',mp:3,cd:10,fx:v=>{v.SH={t:0,hit:0}}},'sk:bash':{cls:'knight',mp:5,cd:8,hits:1},'sk:pull':{cls:'knight',mp:8,cd:12},'sk:dash':{cls:'knight',mp:4,cd:5,hits:1,free:1},
 'sk:whirl':{cls:'knight',mp:6,cd:7,hits:3,aoe:1},'sk:dawn':{cls:'knight',mp:8,buff:['dawn',1]},
 'sk:aim':{cls:'elf',w:'bow',mp:6,cd:8,hits:1},'sk:evade':{cls:'elf',w:'bow',mp:9,cd:12,fx:v=>{v.EV=3}},'sk:back':{cls:'elf',w:'bow',mp:12,cd:8,hits:1},'sk:rain':{cls:'elf',w:'bow',mp:20,cd:6,hits:3,aoe:1,at:h=>[h.stat.rangeP()+1.8,h.P.learn.includes('up:rain')?2.7:2.3]},
 'sk:gale':{cls:'elf',mp:15,buff:['gale',1.25]},'sk:sight':{cls:'elf',mp:20,buff:['sight',1]},'sk:edge':{cls:'elf',mp:25,buff:['edge',1]},
 'sk:frost':{cls:'mage',w:'staff',mp:10,cd:8,hits:1},'sk:blink':{cls:'mage',w:'staff',mp:15,cd:10},'sk:farrow':{cls:'mage',w:'staff',mp:18,cd:4,hits:3},'sk:thunder':{cls:'mage',w:'staff',mp:25,cd:6,hits:1},'sk:brain':{cls:'mage',w:'staff',mp:45,cd:12,hits:24,sum:38/* 벼락은 24줄기: 한 마리만 있으면 모두 맞을 수 있고, 몰려 있으면 합쳐 37번까지 (4천 번 어림) */,aoe:1,at:h=>[SPR+1.5,h.P.learn.includes('up:brain')?4:3.4]},
 'sk:star':{cls:'mage',mp:20,buff:['star',1]},'sk:heal':{cls:'mage',w:'staff',mp:14,cd:2,heal:0},'sk:heal2':{cls:'mage',w:'staff',mp:42,cd:9,heal:1},
 'sk:kl1':{br:'kl',mp:18,buff:['j2wall',1]},'sk:kl2':{br:'kl',mp:12,cd:7,hits:1,aoe:1},'sk:kd1':{br:'kd',mp:14,cd:5,hits:1,aoe:1},'sk:kd2':{br:'kd',mp:20,buff:['j2pact',1]},
 'sk:el1':{br:'el',w:'bow',mp:22,cd:6,hits:1,aoe:1},'sk:el2':{br:'el',mp:20,buff:['j2eye',1]},'sk:ed1':{br:'ed',mp:24,cd:9,hits:4,aoe:1},'sk:ed2':{br:'ed',mp:22,buff:['j2mist',1]},
 'sk:ml1':{br:'ml',w:'staff',mp:40,cd:20,fx:(v,h)=>{v.SA={x:h.P.x,y:h.P.y,lay:h.P.lay,t:10,k:0}}},'sk:ml2':{br:'ml',w:'staff',mp:16,cd:2.5,hits:1},'sk:md1':{br:'md',w:'staff',mp:50,cd:11,hits:1,aoe:1},'sk:md2':{br:'md',mp:28,buff:['j2void',1]}};
/* hero.js의 RULE 이름과 스킬 */
const OF={'기본 공격':null,'태양 방패치기':'sk:kl2','일격필살':'sk:main','삼연사':'sk:main','화염구':'sk:main','회전 베기':'sk:whirl','질풍 돌격':'sk:dash','조준 사격':'sk:aim','방패 강타':'sk:bash','물러나 쏘기':'sk:back','화살비':'sk:rain','독가시 덩굴':'sk:ed1','빛살 관통':'sk:el1','그림자 베기':'sk:kd1','불화살':'sk:farrow','벼락치기':'sk:thunder','벼락비':'sk:brain','서리 화살':'sk:frost','빛의 창':'sk:ml2','빛의 창(언데드)':'sk:ml2','공허 낙하':'sk:md1'};
const NOHEAL={party:'파티원이 아니에요',off:'접속이 끊긴 파티원이에요',dead:'쓰러진 파티원은 회복시킬 수 없어요',zone:'다른 곳에 있는 파티원이에요',far:'파티원이 너무 멀리 있어요'};
const val=(v,h)=>typeof v==='function'?v(h):v;
module.exports=class Vital{
  constructor(h){this.h=h;const d=h.ch.d,P=h.P;P.buffs=(d.buffs||[]).map(b=>({kind:b[0],mul:b[1],t:b[2]}));h.buffs(0);this.cd={};/* 나갔다 와도 재사용 시간은 이어진다 */for(const k in d.cds||{}){const s=(d.cds[k]-Date.now())/1000;if(s>0){if(k==='pot:hp'){const cd=h.room.o.potCd??.5,left=Math.min(cd,s);this.cd[k]=h.room.time+left;if(left>0)this.potMs=h.room.ms()-(cd-left)*1000}else this.cd[k]=h.room.time+Math.min(60,s)}}this.tk=[];this.SH=this.EV=this.SA=this.dot=null;this.rgH=this.rgM=0;this.last=this.atk=this.castT=-9;this.born=h.room.time;/* 전직 제한 (jobgate.js) */this.windCd=0;this.hs=0;this.n=0;this.sent='';this.ret=0;this.tp=null;
    const X=this.max();if(d.hp==null){this.hp=X[0];this.mp=X[1]}else if(d.hp<=0){/* 쓰러진 채 나갔다: 부활한 것과 같이 마을에서 시작 */this.hp=1;this.mp=d.mp||0;this.rise();h.reborn=true}else{this.hp=Math.min(X[0],d.hp);this.mp=Math.min(X[1],Math.max(0,d.mp||0))}this.store()}
  max(){return[this.h.stat.maxHp(),this.h.stat.maxMp()]}
  /* 저장할 것. 싸우는 동안의 HP는 5초마다와 나갈 때만 적는다 */
  store(){const d=this.h.ch.d;d.hp=this.h.dead?0:+this.hp.toFixed(1);d.mp=+this.mp.toFixed(1);d.cds={};for(const k in this.cd){if(k==='pot:hp'){const left=this.potLeft();if(left>0)d.cds[k]=Date.now()+Math.ceil(left*1000);continue}const s=this.cd[k]-this.h.room.time;if(s>.5)d.cds[k]=Math.round(Date.now()+s*1000)}d.buffs=this.h.P.buffs.filter(b=>b.kind!=='curse'&&b.t>1).map(b=>[b.kind,b.mul,Math.round(b.t)])}
  on(k){return this.h.P.buffs.some(b=>b.kind===k&&b.t>0)}
  pas(id){const P=this.h.P;return P.lv>=20&&P.learn.includes('m:sk40')&&{knight:'iron',elf:'wind',mage:'flow'}[P.cls]===id}
  full(){[this.hp,this.mp]=this.max()}
  heal(n){const b=this.hp;if(!this.h.dead)this.hp=Math.min(this.max()[0],this.hp+n);return this.hp-b}
  buff(kind,mul,t){const P=this.h.P;P.buffs=P.buffs.filter(b=>b.kind!==kind);P.buffs.push({kind,mul,t});this.h.buffs(0);this.tellBuffs()}
  tellBuffs(){this.h.send({k:'bf',b:this.h.P.buffs.filter(b=>b.kind!=='curse').map(b=>[b.kind,b.mul,+b.t.toFixed(1)])})}
  /* ---------- 스킬 ---------- */
  knows(k,c){const h=this.h,P=h.P;if(c.br)return h.stat.br()===c.br;if(c.cls&&P.cls!==c.cls)return false;return k==='sk:main'||c.free||P.learn.includes(k)}
  cast(k,u,x,y){this.why='';const h=this.h,c=typeof k==='string'&&Object.prototype.hasOwnProperty.call(CAST,k)?CAST[k]:null,t=h.room.time;if(!c||!h.alive)return'쓸 수 없는 스킬';if(!this.knows(k,c))return'아직 배우지 않은 스킬이에요';/* 빌드 708: 일격필살은 무기를 들었을 때만 */if(k==='sk:main'&&!h.ch.d.eq.w)return'무기를 들어야 쓸 수 있어요';if(c.w&&h.stat.wKind()!==c.w)return c.w==='bow'?'활이 필요해요':'지팡이가 필요해요';
    const mp=val(c.mp,h);/* 소식이 늦거나 몰려온 만큼만 봐준다: 0.4초, 합쳐서는 늘지 않는다 */if((this.cd[k]||0)>t+.4)return'아직 쓸 수 없는 스킬';if(this.mp<mp-.5)return'마나가 모자라요';let q=null,A=null;/* 땅에 쓰는 스킬: 떨어질 자리를 먼저 말하고, 그 둥근 자리 안만 맞는다 */if(c.at){const[r,R]=c.at(h);if(typeof x!=='number'||typeof y!=='number'||!(hyp(x-h.P.x,y-h.P.y)<=r+.9))return'너무 먼 곳이에요';A=[x,y,R+1.1]}
    if(c.heal!=null&&u){this.why=h.room.noHeal(h,u,HEAL);q=h.room.heroes.get(u);if(this.why||!q||!q.V||!q.alive)return NOHEAL[this.why]||'회복시킬 수 없는 대상'}
    this.castT=t;this.mp=Math.max(0,this.mp-mp);if(c.cd)this.cd[k]=Math.max(t,this.cd[k]||0)+val(c.cd,h);if(c.hits)this.tk.push({k,n:val(c.hits,h),aoe:!!c.aoe,sum:c.sum||1e9,A,lay:h.P.lay,m:new Map(),t:t+9});if(this.tk.length>30)this.tk.shift();
    if(c.buff)this.buff(c.buff[0],c.buff[1],300);if(c.fx)c.fx(this,h);
    if(c.heal!=null){const P=h.P,sp=h.stat.spellBonus(),n=c.heal?ri(60+P.lv*2+sp*2,90+P.lv*3+sp*3):ri(18+Math.floor(P.lv*.8)+sp,30+P.lv+sp*2),o=q||h,v=Math.round(o.V.heal(n));if(q){const e=Math.min(v,q.lost);q.lost-=e;CO.heal(h,e);h.room.log('heal',{u:h.uid,to:q.uid,v,e})}o.send({k:'heal',v,big:c.heal,u:h.uid});if(c.heal)this.near(o,5,q,Math.round(n/2))}
    return''}
  /* 가까운 파티원에게도 (큰 치유, 빛의 성역) */
  near(o,r,not,n){const h=this.h;for(const q of h.room.mates(h))if(q!==h&&q!==not&&q.V&&q.alive&&q.P.lay===o.P.lay&&hyp(q.P.x-o.P.x,q.P.y-o.P.y)<r){const v=Math.round(q.V.heal(n)),e=Math.min(v,q.lost);q.lost-=e;CO.heal(h,e);if(v)q.send({k:'heal',v,big:0,u:h.uid})}}
  /* 스킬 공격: 쓴 만큼만 맞힐 수 있다 */
  ticket(name,sid,m){const k=OF[name];if(k===null)return true;const t=this.h.room.time;this.tk=this.tk.filter(q=>q.t>t&&(q.aoe||q.n>0));for(const q of this.tk)if(q.k===k){if(!q.aoe){q.n--;return true}if(q.A&&(!m||m.lay!==q.lay||hyp(m.x-q.A[0],m.y-q.A[1])>q.A[2])||q.sum<1)continue;const c=q.m.get(sid)||0;if(c<q.n){q.m.set(sid,c+1);q.sum--;return true}}return false}
  /* ---------- 물약 ---------- */
  /* 다음 병까지 남은 시간(초): 서버의 틱 시각과 실제 시각 가운데 긴 쪽 */
  potLeft(){const R=this.h.room,cd=R.o.potCd??.5;return Math.max((this.cd['pot:hp']||0)-R.time,this.potMs==null?0:cd-(R.ms()-this.potMs)/1000)-1e-6}
  /* 답: '' 마심, null 맡아 둠 (곧 마신다), 글 안 된 까닭 */
  use(k,late){const h=this.h,d=h.ch.d,C=d.cons;if(!h.alive)return'지금은 쓸 수 없어요';if(k==='hp'&&!(C.hp>0)&&C.hp0>0)k='hp0';if(typeof k!=='string'||!Object.prototype.hasOwnProperty.call(C,k)||!(C[k]>0))return'물약이 없어요';
    if(POT[k]){if(this.hp>=this.max()[0])return'체력이 가득해요';/* HP 물약 재사용 시간 (시험값 0.5초, 운영자 승인 뒤 확정). */const t=h.room.time,cd=h.room.o.potCd??.5;if(cd){/* 두 병 사이는 실제 시각으로도 언제나 cd초 이상이다. 0.1초까지 일찍 온 것은 버리지 않고 맡아 두었다가 그 때가 되면 마신다 (한 번에 하나) */const left=this.potLeft();if(left>0){if(left>.1)return'물약을 삼키는 중이에요';if(this.pq&&!late)return'물약을 삼키는 중이에요';this.pq=k;return null}this.potMs=h.room.ms();this.cd['pot:hp']=t+cd/* 스킬처럼 끝나는 시각을 저장한다: 다시 들어와도, 서버가 꺼졌다 켜져도 이어진다 */}this.heal(ri(...POT[k]))}
    else if(STACK[k]){const[b,mul,sec,mx]=STACK[k],cur=h.P.buffs.find(q=>q.kind===b);if(k==='spd0'&&cur&&cur.mul>mul)return'이미 더 빠른 속도 향상 물약을 마신 상태예요';const left=cur&&!(k==='spd'&&cur.mul<mul)?cur.t:0;/* 빌드 708: 한 병이 통째로 들어갈 자리가 있을 때만 */if(left>mx-sec)return`남은 시간이 ${(mx-sec)/60}분 이하일 때 한 병 더 쓸 수 있어요`;this.buff(b,mul,left+sec)}
    else if(k==='anti'){if(!this.dot)return'중독 상태가 아니에요';this.dot=null}
    else if(k==='ret')this.ret=h.room.time+20;/* 화면이 갈 곳을 불러오는 동안까지 */
    else if(k==='tp'){const p=h.F.scroll(h.P.x,h.P.y);if(!p)return'여기서는 쓸 수 없어요';this.tp={x:p[0],y:p[1],l:h.P.lay,t:h.room.time+20};h.send({k:'tp',x:p[0],y:p[1],l:h.P.lay})}
    else return'시험판에서는 아직 쓸 수 없어요';
    C[k]--;h.ch.touch('use',POT[k]?{k,at:Date.now()}:{k});h.changed();h.send({k:'drank',i:k});return''}
  /* ---------- 맞기: 방어 스킬까지 셈한 피해 ---------- */
  hurt(d){const h=this.h,P=h.P,t=h.room.time;let m=1;if(h.stat.br()){if(this.on('j2wall'))m*=.8;if(this.on('j2mist'))m*=.85;const S=this.SA;if(S&&S.lay===P.lay&&hyp(P.x-S.x,P.y-S.y)<2.4)m*=.75;d=Math.max(1,Math.round(d*m));if(this.on('j2void')&&this.mp>0){const q=Math.min(Math.floor(d*.5),Math.floor(this.mp));if(q>0){this.mp-=q;d-=q}}d=Math.max(1,d)}
    if(this.EV){this.EV=null;return 0}let k=1;if(this.SH&&!this.SH.hit){k*=.3;this.SH.hit=.001}if(this.pas('iron')&&this.hp<=this.max()[0]*.3)k*=.85;if(k<1)d=Math.max(1,Math.round(d*k));if(!(d=h.kn5.block(d,h.kn5E('block'))))return 0;this.hp-=d;this.last=t;if(this.hp<=0){this.hp=0;h.fall();h.room.dirty.add(h)}return d}
  dealt(q,d){this.atk=this.h.room.time;if(q.x===1.4&&!q.k&&d>0)this.heal(Math.max(1,Math.round(d*.2)))}
  kill(){if(this.pas('flow'))this.mp=Math.min(this.max()[1],this.mp+4)}
  /* 부활: 경험치 10%(레벨 10부터. 시험값은 grow.js), HP와 MP는 셋에 하나 */
  rise(){const h=this.h,d=h.ch.d,[X,Y]=this.max(),lost=Math.floor(d.xp*GROW.loss(d.lv)),m=Math.ceil(Y/3);if(lost){d.xp-=lost;h.ch.touch('down',{n:lost})}this.hp=Math.max(1,Math.ceil(X/3));this.mp=d.lv<10?Math.min(m,this.mp):m;this.dot=this.SH=this.EV=this.SA=null;this.tk.length=0;h.changed()}
  /* ---------- 한 틱 ---------- */
  step(dt){const h=this.h,P=h.P,t=h.room.time,[X,Y]=this.max();if(this.hp>X)this.hp=X;if(this.mp>Y)this.mp=Y;if(h.dead){this.pq=null;return this.tell()}if(this.pq&&this.potLeft()<=0){const k=this.pq;this.pq=null;this.use(k,1)}const G=h.stat.gearSum,town=h.F.town(P.x,P.y);
    /* 자연 회복 (regenTick) */const[con,wis]=RGST[P.cls]||RGST.squire,fight=t-this.atk<1.2||t-this.last<1.2,mv=hyp(P.x-(this.px??P.x),P.y-(this.py??P.y))>.004;this.px=P.x;this.py=P.y;const pt=(fight?1:mv?2:4)*dt;this.rgH+=pt;this.rgM+=pt;const hm=RGLV[P.lv>=30&&P.cls==='knight'?10:Math.min(10,P.lv)-1]*4;
    if(this.rgH>=hm){this.rgH-=hm;if(this.rgH>hm)this.rgH=0;const b=P.lv>11&&con>=14?Math.min(14,con-12):1;this.heal(Math.round((Math.floor(R()*b)+1+Math.max(1,con-10)+(town?5:0))*(1+G('hpr')/100)))}
    if(this.rgM>=64){this.rgM-=64;if(this.rgM>64)this.rgM=0;this.mp=Math.min(Y,this.mp+Math.round((wisMp(wis)+(town?1:0)+(this.on('mana')?potMp(P.cls,wis):0))*(1+G('mpr')/100)*(P.cls==='mage'&&this.on('star')?1.5:1)))}
    this.hp=Math.min(X,this.hp+G('hpf')*dt);this.mp=Math.min(Y,this.mp+G('mpf')*dt);
    if(this.SH){this.SH.t+=dt;if(this.SH.hit)this.SH.hit+=dt;if(this.SH.t>1.5||this.SH.hit>.3)this.SH=null}if(this.EV&&(this.EV-=dt)<=0)this.EV=null;
    const S=this.SA;if(S){S.t-=dt;S.k+=dt;if(S.k>=1){S.k-=1;if(S.lay===P.lay&&hyp(P.x-S.x,P.y-S.y)<2.4)this.heal(Math.max(2,Math.round(X*.04)));this.near({P:S},2.4,null,Math.round(X*.03))}if(S.t<=0)this.SA=null}
    const D=this.dot;if(D){if(town)this.dot=null;else{const s=Math.min(dt,D.t);D.t-=s;D.a+=s;const n=Math.floor(D.a+1e-9);if(n>0){D.a-=n;this.hp=Math.max(1,this.hp-n*D.dps);this.last=t}if(D.t<=1e-9)this.dot=null}}
    this.tell()}
  poison(t,dps){this.dot={t,dps,a:0}}
  /* 화면의 숫자가 달라질 때만 알린다. n: 여기까지 들은 스킬 번호 (기기가 미리 뺀 MP를 거기까지 지운다) */
  tell(){const h=this.h,a=h.dead?0:Math.ceil(this.hp),b=Math.floor(this.mp),s=a+'/'+b+'/'+this.n;if(s===this.sent)return;this.sent=s;h.send({k:'vit',h:a,m:b,n:this.n});const p=Math.max(0,Math.min(100,Math.round(this.hp/this.max()[0]*100)));h.hpP=p}
};
module.exports.CAST=CAST;module.exports.OF=OF;
