/* 게임 서버 시험판의 화면 쪽 (B-105). mk.js가 만든 시험용 사본에만 들어간다. 게임 스크립트 안쪽에 끼워 넣어서 P, mobs, hit 등을 바로 쓴다.
   몬스터 위치·HP·죽음·보상은 서버가 알려 준 대로 그리고, 공격은 "몇 번 몬스터를 무슨 기술로"만 보낸다. */
window.MMO=(()=>{
  let link=null,on=false,me=0,off=null,sig='',sigT=0,lastErr='';const by=new Map(),uidOf=new Map(),dl=new Map(),rej={},LATE=.16;let q=0,lat=[],bye=false;const act=o=>{o.q=++q;link.send(o)};
  /* 레벨, 경험치, 장비, 금화, 물약, HP는 서버가 가진 값으로 맞춘다 */
  const COUNT=['gold','pot0','pot','pot2','pot3','mpot','spot','anti','wsafe','asafe'];
  function sheet(c){Object.assign(P,{lv:c.lv,xp:c.xp,cls:c.cls,clsLv:c.clsLv,hpA:c.hpA.slice(),learn:c.learn.slice(),hp:c.hp});for(const k of COUNT)P[k]=c[k]||0;INV.eq=Object.assign({},c.eq);INV.bag=c.bag.slice();renderHot()}
  const go=(x,y)=>{P.x=x;P.y=y;P.mv=null;P.pend=null};
  const first=mobs.slice(),now=()=>performance.now()/1000,ST=['idle','chase','return','idle'];
  const mine=()=>({eq:Object.fromEntries(Object.entries(INV.eq).filter(e=>e[1])),bf:(P.buffs||[]).filter(b=>b.t>0).map(b=>b.kind)});
  const sync=t=>{const d=now()-t;off=off==null?d:Math.min(off+.0005,d)},srvNow=()=>now()-off;
  const who=n=>{const u=uidOf.get(n);return u&&NET.list().find(r=>r.uid===u)||null};
  /* 이 번호의 사람이 서 있는 곳 (나 또는 다른 모험가) */
  const at=n=>{if(n===me)return P;const r=who(n);return r&&r.dx!=null?{x:r.dx,y:r.dy}:null};
  function clearAct(m){m.act=null;m.jz=0;for(let i=TELE.length-1;i>=0;i--)if(TELE[i].m===m)TELE.splice(i,1)}
  function rise(m,x,y,fx){Object.assign(m,{dead:false,x,y,hp:m.t.hp,st:'idle',aggro:false,fl:0,die:0,enr:false,bossUp:true,ak:0,lunge:0,nb:[{t:srvNow(),x,y}]});clearAct(m);if(window.HITFEEL)HITFEEL.reset(m);
    if(fx)for(let k=0;k<10;k++)parts.push({x,y,vx:(R()-.5)*2,vy:(R()-.5)*2,z:2,vz:40,t:0,life:.6,col:'#cfe8ff'})}
  function mini(id,type,x,y,owner){const t=MT[type],m={type,t,x,y,hx:x,hy:y,hp:t.hp,st:'chase',wt:0,tx:x,ty:y,cd:1,fl:0,dead:false,die:0,resp:0,face:1,ph:R()*6,aggro:true,lunge:0,tmp:true,owner:by.get(owner)||{},lay:0,net:1,nid:id,nb:[{t:srvNow(),x,y}]};mobs.push(m);by.set(id,m);return m}
  function row(r,t){const[id,x,y,hp,st,tg,enr]=r,m=by.get(id);if(!m)return;if(st==3){if(!m.dead){m.dead=true;m.die=0;clearAct(m)}m.hp=0;return}if(m.dead)rise(m,x,y);
    const b=m.nb,l=b[b.length-1];const slow=st==0&&m.st=='idle',gap=slow?.6:.15;if(l&&t-l.t>gap)b.push({t:t-(slow?.4:.1),x:l.x,y:l.y});b.push({t,x,y});if(b.length>12)b.shift();m.hp=hp;m.st=ST[st];m.tn=tg;m.aggro=tg===me;m.enr=!!enr}
  function addDrop(d){if(dl.has(d.id))return;const o={x:d.x,y:d.y,k:d.k,n:d.n,g:d.g,it:d.it,t:0,nid:d.id,own:d.own,free:now()+d.left,lay:0};dl.set(d.id,o);drops.push(o)}
  function gone(id){const d=dl.get(id);if(!d)return;dl.delete(id);const i=drops.indexOf(d);if(i>=0)drops.splice(i,1)}
  const near=(m,r)=>Math.hypot(P.x-m.x,P.y-m.y)<r;
  const KIND={fire:'fire',farrow:'flame',thunder:'bolt',brain:'storm'},DICE={fire:'bolt',farrow:'farrow',thunder:'thunder',brain:'brain'};
  const EV={
    hit(m,n,d,f,k,hp,pr){m.st='chase';if(n===me){hit(m,1,DICE[k]?SPDICE[DICE[k]]:null,null,{d,c:f===1,miss:f===2,hp,pr});return}m.hp=hp;if(f===2)return;m.fl=.12;const a=at(n);if(a&&window.HITFEEL){const r=who(n),w=r&&r.v.eq&&r.v.eq.w||'';HITFEEL.hit(m,{ax:a.x,ay:a.y,kind:KIND[k]||(w.startsWith('bw')?'pierce':w.startsWith('st')?'blunt':'slash'),crit:f===1,boss:!!m.t.boss,cs:0,lq:LQ,iso,wp:''})}},
    atk(m){m.am=m.am==null?Math.floor(Math.random()*3):(m.am+1+Math.floor(Math.random()*2))%3;m.ak=1;m.lunge=m.am==0?1:m.am==1?.5:.2;if(m.t.ranged)m.shot=.4;else if(m.t.boss&&near(m,9))shake=Math.max(shake||0,.14)},
    shot(m,n,fx,fy){const k=m.t.fire?'fbolt':m.t.bolt?'bolt':'arrow',o={x:m.x,y:m.y,m,t:0,k,vx:0,vy:0};m.shot=.4;if(near(m,14))SND.play(m.t.bolt?'zap':'bow',{mob:m});
      if(!n){eproj.push(Object.assign(o,{fx,fy}));return}if(n===me){eproj.push(o);return}const q=at(n);if(!q)return;const dx=q.x-m.x,dy=q.y-m.y,L=Math.hypot(dx,dy)||1;eproj.push(Object.assign(o,{fx:dx/L,fy:dy/L,t:Math.max(0,1.1-L/9)}))},
    cast(m,k,x,y,tx,ty,wind,air,r){clearAct(m);m.st='chase';m.act={k,t:0,wind,air,r,sx:x,sy:y,tx,ty};m.ak=1;m.am=k=='slam'||k=='nova'||k=='leap'?1:2;
      if(k=='charge')TELE.push({m,k:'line',x,y,x1:tx,y1:ty,w:.55,t:0,dur:wind});else if(k=='leap')TELE.push({m,k:'circ',x:tx,y:ty,r,t:0,dur:wind+air});
      else if(k=='mark')TELE.push({m,k:'circ',x:tx,y:ty,r,t:0,dur:wind,col:'150,110,255'});else if(k=='slam'||k=='nova')TELE.push({m,k:'circ',x,y,r,t:0,dur:wind,follow:true})},
    boom(m,x,y,r,k){clearAct(m);const nv=k=='nova';if(near({x,y},12)){if(k!='mark'){shake=Math.max(shake||0,nv?.24:m.t.boss?.22:.12);if(window.HITFEEL)HITFEEL.quake(x,y,r,iso,!!m.t.boss||nv)}SND.play(k=='mark'?'zap':'die',{big:true,mob:m})}ring(x,y,r,nv?'#f0b878':k=='mark'?'#c4b4f0':'#c8b090',nv?22:13);m.lunge=1},
    enr(m){m.enr=true;float(m.x,m.y,'분노!','#ff5040',true);ring(m.x,m.y,2,'#ff6040',24)},
    call(m){clearAct(m);float(m.x,m.y,'부하 소환!','#ffd080',true)},
    die(m,n,gx){if(m.dead)return;clearAct(m);m.gx=gx?gx.n:0;kill(m);if(m.t.boss&&near(m,30))toast(m.t.name+'을(를) 쓰러뜨렸다!',true);if(gx&&gx.of>1)log(`${gx.of}명이 함께 잡았어요. 내 몫 ${gx.s}%`,'#9ff0b0')},
    born(m,x,y){rise(m,x,y,true);if(m.t.boss){log(`보스 ${m.t.name}이(가) 나타났습니다!`,'#ffb070');toast(`보스 ${m.t.name} 출현`)}}
  };
  const MY={
    hp(o){if(P.dead)return;P.hp=o.hp;if(o.f){P[o.f]=o.left;SND.play('potion');renderHot()}},
    spd(o){P.spot=o.left;addBuff('speed',1.33,o.t);SND.play('potion');renderHot()},
    back(o){go(o.x,o.y);P.hp=o.hp;P.xp=o.xp},
    xp(o){P.lv=o.lv;P.xp=o.xp;P.hpA=o.hpA.slice();if(!P.dead)P.hp=o.hp},
    blow(o){const m=by.get(o.i);if(!m||P.dead)return;P.hp=o.hp+o.d;hurt(m,1,0,{d:o.d});if(o.kn)knock(m,o.kn);if(o.curse&&!P.dead)addBuff('curse',.7,3)},
    got(o){const d=o.d;gone(d.id);drops.push({x:P.x,y:P.y,k:d.k,n:d.n,g:d.g,it:d.it,t:0})}
  };
  function hello(o){me=o.n;q=0;sheet(o.ch);go(o.x,o.y);if(o.dead){P.hp=0;act({t:'revive'})}uidOf.clear();for(const[n,u]of o.names)uidOf.set(n,u);for(const d of dl.values()){const i=drops.indexOf(d);if(i>=0)drops.splice(i,1)}dl.clear();by.clear();
    for(let i=mobs.length-1;i>=0;i--)if(mobs[i].tmp)mobs.splice(i,1);off=null;sync(o.now);
    for(const[id,type,x,y,hp,st]of o.mobs){if(type)continue;const m=first[id];if(!m||!m.t||m.pk){lastErr='몬스터 목록이 서버와 달라요';throw new Error(lastErr)}m.net=1;m.nid=id;by.set(id,m);rise(m,x,y);m.hp=hp;m.st=ST[st];if(st==3){m.dead=true;m.die=0}}
    for(const[id,type,x,y,hp,st,ow]of o.mobs)if(type&&st!=3)mini(id,type,x,y,ow).hp=hp;
    /* 시험판은 이 사냥터의 몬스터만 둔다 */for(let i=mobs.length-1;i>=0;i--)if(!mobs[i].net&&!mobs[i].t.guard)mobs.splice(i,1);
    for(const d of o.drops)addDrop(d);on=true;target=null;api.on=true}
  function snap(o){sync(o.now);if(o.m)for(const r of o.m)row(r,o.now);if(o.p)for(const[u,v]of o.p)NET.feed(u,v&&v.n?Object.assign({},v,{t:Date.now()}):v);const xp={};if(o.my)for(const q of o.my)if(q.e=='xp')xp[q.i]=q;
    if(o.e)for(const[e,id,...a]of o.e){if(e=='drop'){addDrop(id);continue}if(e=='take'){gone(id);continue}if(e=='mini'){if(!by.has(id))mini(id,...a);continue}const m=by.get(id);if(!m)continue;if(e=='die')EV.die(m,a[0],xp[id]);else if(EV[e])EV[e](m,...a)}
    if(o.my)for(const q of o.my)if(MY[q.e])MY[q.e](q)}
  const api={on:false,rej,by,get n(){return me},get err(){return lastErr},get off(){return off},
    start(l){link=l;l.open(o=>{if(o.t=='hi')hello(o);else if(o.t=='s'){if(on)snap(o)}else if(o.t=='name')uidOf.set(o.n,o.u);else if(o.t=='out')NET.feed(o.u,null);else if(o.t=='back')go(o.x,o.y);else if(o.t=='ch')sheet(o.ch);else if(o.t=='pong'){lat.push(performance.now()-o.c);if(lat.length>300)lat.shift()}else if(o.t=='bye'){bye=true;on=api.on=false;link.stop();toast('같은 계정이 다른 곳에서 접속해서 연결을 끝냈어요',true)}else if(o.t=='no'){rej[o.why]=(rej[o.why]||0)+1;if(o.d&&dl.get(o.d))dl.get(o.d).ask=0}},
      up=>{if(up){sig=JSON.stringify(mine());link.send({t:'join',u:CLOUD.S.uid,me:{bf:mine().bf}});NET.again()}else{if(on&&!bye)log('게임 서버 연결이 끊겼어요. 다시 연결하는 중이에요.','#ffb070');on=api.on=false}})},
    /* 게임이 다른 모험가에게 보내던 내 모습과 위치를 서버로 */
    pres(b){if(on&&b)link.send({t:'pos',v:b})},
    hit(m,mult,sp){if(!on)return;if(!los(P.x,P.y,m.x,m.y)){blockedMsg();return}const k=sp?({9:'fire',12:'farrow',10:'thunder',30:'brain'})[sp[0]]:({1:'atk',1.25:'chop',1.6:'dash',.9:wKind()=='bow'?'multi':'whirl',.7:'whirl2',.6:'rain'})[mult];if(k)act({t:'hit',i:m.nid,k})},
    step(m,dt){if(m.dead){m.die=Math.max(0,m.die-dt/(m.dk||1));return}
      m.fl-=dt;m.ph+=dt;m.lunge=Math.max(0,m.lunge-dt*4);if(m.shot)m.shot=Math.max(0,m.shot-dt);if(m.ak>0){const pk=m.ak;m.ak=Math.max(0,m.ak-dt/.5);if(m.am==2&&pk>.62&&m.ak<=.62)m.lunge=1}
      if(on){const b=m.nb,t=srvNow()-(m.late=(m.late||.5)+((m.st=='idle'?.55:LATE)-(m.late||.5))*Math.min(1,dt*6));while(b.length>2&&b[1].t<=t)b.shift();const A=b[0],B=b[1]||A,u=B===A?1:Math.max(0,Math.min(1,(t-A.t)/(B.t-A.t)));m.x=A.x+(B.x-A.x)*u;m.y=A.y+(B.y-A.y)*u;
        const T2=m.st=='chase'?at(m.tn):null,ex=T2?T2.x-m.x:B.x-A.x,ey=T2?T2.y-m.y:B.y-A.y;if(Math.abs(ex)+Math.abs(ey)>.01)m.face=ex-ey>=0?1:-1;m.fx2=ex;m.fy2=ey}
      const a=m.act;if(a){a.t+=dt;if(a.k=='charge')m.lunge=a.t<a.wind?.3:1;else if(a.k=='volley'&&a.t<a.wind)m.shot=.4;if(a.k=='leap'&&a.t>=a.wind)m.jz=Math.sin(Math.min(1,(a.t-a.wind)/a.air)*Math.PI)*(m.t.boss?60:42);if(a.t>a.wind+(a.k=='charge'?.9:a.air)+.4)clearAct(m)}},
    face:m=>m.net&&m.tn!==me&&(m.fx2||m.fy2)?Math.atan2(m.fy2,m.fx2):Math.atan2(P.y-m.y,P.x-m.x),
    drop(d){if(!on||P.dead||d.ask>now()||Math.hypot(P.x-d.x,P.y-d.y)>=.65)return;if(d.own!==me&&now()<d.free){if(!d.warn){d.warn=1;float(P.x,P.y,'더 많이 때린 사람 몫이에요','#ddd','sm')}return}
      if(d.k=='item'&&!CONS[d.it]&&INV.bag.length>=BAG_MAX){if(!d.warn){d.warn=1;toast('가방이 가득 찼어요')}return}d.ask=now()+1;act({t:'take',d:d.nid})},
    drink(g){if(g==1&&!(P.pot>0)&&P.pot0>0)g=0;if(!(P[POTG[g][0]]>0))return log(`${POTG[g][3]} 체력 물약이 없습니다.`,'#e9a');if(P.hp>=maxHp())return float(P.x,P.y,'체력 가득','#bdf');act({t:'drink',g})},
    haste(){act({t:'haste'})},revive(){act({t:'revive'})},
    get lat(){return lat},
    tick(dt){if(!on)return;link.send({t:'ping',c:performance.now()});sigT-=dt;if(sigT>0)return;sigT=.5;const m=mine(),s=JSON.stringify(m);if(s!==sig){sig=s;link.send({t:'me',me:m})}}};
  return api})();
