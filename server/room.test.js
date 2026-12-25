'use strict';
/* 서버만 시험한다: 가짜 유저를 방에 넣고 틱을 돌린다. node room.test.js */
const Room=require('./room'),RW=require('./reward'),W=require('./world');
let ok=0,bad=0;const T=(n,v,x)=>{if(v)ok++;else{bad++;console.log('실패',n,x===undefined?'':JSON.stringify(x))}};
const X=415,Y=255,K={lv:35,cls:'knight',clsLv:30,hpA:[],eq:{w:'w_knight',a:'a_mail'}};
const mk=(n,lv=[])=>{const R=new Room({test:true}),H=[];for(let i=0;i<n;i++){const h=R.join('u'+i,Object.assign({},K,{lv:lv[i]||35,x:X+i*1.2,y:Y+6}));h.conn={};h.sq=0;H.push(h)}return[R,H]};
const full=(h,R)=>{h.part=30;h.partT=h.act=R.time};
const run=(R,s)=>{for(let i=0;i<s*30;i++)R.tick()};
const party=(R,H,id=H[0].uid)=>{for(const h of H.slice(1)){R.social(H[0],{pi:h.uid,pit:1});R.social(h,{pa:id})}};
/* hp를 1로 두고 마지막 한 방을 때리게 한다 */
const slay=(R,m,by,dealt)=>{m.dm=new Map(dealt.map(([h,d])=>[h.uid,d]));const l=m.life;for(let k=0;k<60&&!m.dead;k++){m.hp=1;by.P.x=m.x+1;by.P.y=m.y;by.hit({s:++by.sq,m:m.sid,x:1,l:m.life&255});by.tk.clear()}const L=R.logs.filter(e=>e.m===m.sid&&e.l===l);return{xp:Object.fromEntries(L.filter(e=>e.k==='xp').map(e=>[e.u,e.v])),sum:L.filter(e=>e.k==='xp').reduce((s,e)=>s+e.v,0),drops:L.filter(e=>e.k==='drop').length,die:L.filter(e=>e.k==='die').length,us:(L.find(e=>e.k==='drop')||{}).us}};
const put=(R,type='orc',x=X,y=Y)=>R.byId.get(R.place({x,y,n:1,type,clear:20,r0:.1}).ids[0]);
/* ---------- 보상 규칙 ---------- */
{const xp=W.MT.orc.xp;
  {const[R,H]=mk(1);const m=put(R),r=slay(R,m,H[0],[]);T('혼자: 경험치 총량',r.sum===xp,r);T('한 번만 죽음',r.die===1);T('죽은 몬스터는 못 때림',(H[0].hit({s:++H[0].sq,m:m.sid,x:1,l:0}),R.stat.rej.hit>0))}
  for(const n of[2,3,4]){const[R,H]=mk(n);party(R,H);for(const h of H)full(h,R);const m=put(R),r=slay(R,m,H[0],H.map(h=>[h,10]));const v=Object.values(r.xp);T(n+'인 파티: 총량 그대로',r.sum===xp,r);T(n+'인 파티: 똑같이',v.length===n&&Math.max(...v)-Math.min(...v)<=1,r)}
  {const[R,H]=mk(3);party(R,H);const m=put(R);full(H[1],R);H[2].part=0;const r=slay(R,m,H[0],[[H[0],10]]);T('기여 없는 파티원은 제외',r.sum===xp&&r.xp.u1>0&&!r.xp.u2,r)}
  /* 회복: 몬스터에게 잃은 HP를 채운 만큼만 참여 */
  {const[R,H]=mk(2);party(R,H);const heal=()=>{for(let i=0;i<8;i++){H[1].tk.clear();R.social(H[1],{hl:{u:'u0',n:50}});for(let k=0;k<33;k++)R.time+=1/30}};heal();T('가득 찬 파티원 되풀이 회복은 참여가 아님',H[1].joined()===0,H[1].joined());
    H[0].lost=1e3;H[0].hpP=100;heal();T('기기가 HP 100%라고 한 파티원도 마찬가지',H[1].joined()===0);H[0].hpP=60;H[0].lost=1e3;heal();T('도움이 된 회복은 참여',H[1].joined()>=5,H[1].joined());const m=put(R),r=slay(R,m,H[0],[[H[0],10]]);T('회복만 한 법사도 똑같은 몫',r.sum===xp&&Math.abs(r.xp.u0-r.xp.u1)<=1,r)}
  /* 툭 치기, 잠수, 쉬기 */
  {const[R,H]=mk(2);party(R,H);H[1].joinIn();T('한 번 친 것으로는 참여가 아님',H[1].joined()<RW.RULES.enough);let m=put(R),r=slay(R,m,H[0],[[H[0],1000],[H[1],1]]);T('몬스터마다 한 번 툭 친 파티원 제외',r.sum===xp&&!r.xp.u1,r);
    for(let i=0;i<20;i++){R.time+=1.1;H[1].joinIn()}R.time+=20;m=put(R);r=slay(R,m,H[0],[[H[0],10]]);T('싸우다 20초 쉰 파티원은 그대로 받음',r.sum===xp&&r.xp.u1>0,r);R.time+=15;m=put(R);r=slay(R,m,H[0],[[H[0],10]]);T('오래 쉬면 제외',r.sum===xp&&!r.xp.u1,r);
    m=put(R);r=slay(R,m,H[0],[[H[0],50],[H[1],50]]);T('오랜만에 와서 제대로 싸우면 바로 받음',r.xp.u1>0&&r.sum===xp,r)}
  {const[R,H]=mk(2);party(R,H);const m=put(R,'orc');for(let i=0;i<30;i++){R.time+=1.1;H[1].hurt(m)}T('서서 맞기만 하면 참여가 아님',H[1].joined()===0);H[1].joinIn();for(let i=0;i<8;i++){R.time+=1.1;H[1].hurt(m)}T('싸우면서 맞아 주면 참여',H[1].joined()>=5)}
  /* 죽기 직전 가입, 탈퇴, 끊었다 오기 */
  {const[R,H]=mk(3);const m=put(R);m.dm=new Map([['u0',10]]);m.dmT=R.time;R.time+=5;party(R,H.slice(0,2));full(H[0],R);full(H[1],R);const r=slay(R,m,H[0],[[H[0],10]]);T('싸움 뒤에 들어온 파티원 제외',r.sum===xp&&!r.xp.u1&&r.us.join()==='u0'||r.sum===xp&&!r.xp.u1&&!r.us,r)}
  {const[R,H]=mk(3);party(R,H.slice(0,2));for(const h of H)full(h,R);let m=put(R),tot=0;for(let i=0;i<6;i++){R.social(H[1],{pa:''});R.social(H[0],{pi:'u1',pit:1});R.social(H[1],{pa:H[0].pty||'u0'})}let r=slay(R,m,H[0],[[H[0],10],[H[1],10]]);T('들락거려도 총량 그대로',r.sum===xp&&r.die===1,r);
    m=put(R);R.social(H[1],{pa:''});r=slay(R,m,H[0],[[H[0],30],[H[1],10]]);T('나간 유저는 자기 피해만큼',r.sum===xp&&Math.abs(r.xp.u1-xp/4)<=2,r)}
  {const[R,H]=mk(4);party(R,H.slice(0,2));party(R,H.slice(2));for(const h of H)full(h,R);let ok=1;for(let i=0;i<40;i++){for(const h of H)full(h,R);const m=put(R),r=slay(R,m,H[0],[[H[0],10],[H[1],10],[H[2],5],[H[3],35]]);if(r.sum!==xp||r.us&&r.us.join()!=='u2,u3'&&r.us.join()!=='u3,u2')ok=0;R.erase(m)}T('두 파티의 경쟁: 많이 때린 파티가 물건을 먼저, 경험치는 피해만큼',ok)}
  {const[R,H]=mk(1);const m=put(R);R.drops.set(1,{id:1,lay:0,x:X,y:Y,k:'gold',n:5,us:['u0'],t:R.time});H[0].P.x=X;H[0].P.y=Y;R.pick(H[0],1);R.drop(H[0]);R.time+=6;R.tick();const b=R.join('u0',K);R.pick(b,1);T('주운 뒤 끊었다 와도 한 번',b.awards.length===1&&R.logs.filter(e=>e.k==='pick').length===1)}
  {const[R,H]=mk(2);party(R,H);const m=put(R);full(H[1],R);H[1].P.x=X+60;const r=slay(R,m,H[0],[[H[0],10],[H[1],10]]);T('먼 파티원 제외, 총량은 그대로',r.sum===xp&&!r.xp.u1,r)}
  {const[R,H]=mk(3);party(R,H.slice(0,2));for(const h of H)full(h,R);const m=put(R),r=slay(R,m,H[0],[[H[0],30],[H[1],0],[H[2],10]]);T('파티와 혼자인 유저: 준 피해만큼',r.sum===xp&&Math.abs(r.xp.u2-xp/4)<=2,r)}
  {const[R,H]=mk(4);party(R,H);for(const h of H)h.owed=0;const S=new Map(H.map(h=>[h,0]));let tot=0;for(let i=0;i<100;i++)for(const{h,v}of RW.split(5,RW.groups([[H[0],1]],()=>H))){S.set(h,S.get(h)+v);tot+=v}const v=[...S.values()];T('끝자리도 오래 보면 똑같이',tot===500&&Math.max(...v)-Math.min(...v)<=1,v)}
  {const[R,H]=mk(9);party(R,H);T('기본 4명까지',R.mates(H[0]).length===4,R.mates(H[0]).length);RW.RULES.partyMax=99;const[R2,G]=mk(9);party(R2,G);T('늘려도 8명까지',R2.mates(G[0]).length===8,R2.mates(G[0]).length);for(const h of G)full(h,R2);const m=put(R2),r=slay(R2,m,G[0],[[G[0],1]]);T('8인도 총량 그대로',r.sum===xp&&Object.keys(r.xp).length===8,r);RW.RULES.partyMax=4}
  /* ---------- 파티 소식: 파티원에게만, 파티장 승계 ---------- */
  {const[R,H]=mk(4);for(const h of H){h.conn={};h.look.n='이'+h.uid}party(R,H.slice(0,3));const got=(h,f=()=>1)=>h.events.splice(0).filter(e=>e.k==='pm'&&f(e)),run=n=>{for(let i=0;i<n;i++){R.time+=1/30;R.tickN++;if(R.lead.size&&R.tickN%6===0)R.partyTick()}};run(6);const e=got(H[1])[0];
    T('파티 소식: 들어온 순서, 파티장',e&&e.ld==='u0'&&e.m.map(q=>q.u).join()==='u0,u1,u2'&&e.m[0].h===100&&e.m[0].n==='이u0',e);T('파티 밖에는 안 감',!got(H[3]).length);run(300);T('바뀐 것이 없으면 안 보냄',!got(H[1]).length);
    let n=0;for(let i=0;i<90;i++){H[0].hpP=30+i%40;run(1)}n=got(H[1]).length;T('1초에 다섯 번까지',n>=12&&n<=16,n);H[0].P.buffs=[{kind:'boost',mul:1,t:300}];run(6);T('버프',got(H[1]).at(-1).m[0].b==='boost:300');
    H[2].P.lay=1;T('회복 거절: 다른 곳',R.noHeal(H[0],'u2',10)==='zone');H[2].P.lay=0;H[2].P.x+=40;T('회복 거절: 멀다',R.noHeal(H[0],'u2',10)==='far');H[2].dead=true;T('회복 거절: 쓰러짐',R.noHeal(H[0],'u2',10)==='dead');T('회복 거절: 남',R.noHeal(H[0],'u3',10)==='party'&&R.noHeal(H[0],'없음',10)==='party');run(30);T('쓰러짐 표시',got(H[1]).at(-1).m[2].s===2);
    /* 끊김은 나간 것이 아니다 */R.drop(H[0]);H[0].conn=null;T('회복 거절: 끊김',R.noHeal(H[1],'u0',10)==='off');run(30);R.leave(H[0]);run(30);const g=got(H[1]).at(-1);T('끊긴 파티장은 자리를 지킴',g.ld==='u0'&&g.m[0].s===1&&g.m[0].n==='이u0',g);R.people.get('u0').t-=601e3;run(6);const l=got(H[1]).at(-1);T('10분 뒤 먼저 들어온 유저가 이음, 번호는 그대로',l.ld==='u1'&&l.pa==='u0'&&l.m.length===2,l);
    H[1].events.length=0;R.social(H[1],{pa:''});T('혼자 남으면 해산',!H[1].pty&&!H[2].pty&&got(H[1]).at(-1).pa===''&&got(H[2]).at(-1).m.length===0&&!R.lead.size);run(60);T('해산 뒤에는 안 보냄',!got(H[1]).length&&!got(H[2]).length)}
  {const[R,H]=mk(3);party(R,H);R.social(H[0],{pa:''});T('파티장이 나가면 다음 유저가 이음',R.lead.get('u0')==='u1'&&H[1].pty==='u0'&&!H[0].pty)}
  {const R=new Room({test:true}),S=require('./world').start,H=Array.from({length:120},(_,i)=>{const h=R.join('u'+i,{lv:10,x:S[0],y:S[1]});h.conn={};return h});let m=9;for(const a of H)for(const b of H)if(a!==b)m=Math.min(m,Math.hypot(a.P.x-b.P.x,a.P.y-b.P.y));T('120명이 한꺼번에 와도 겹치지 않음',m>=.8,m)}
  {const[R,H]=mk(2);const v={pa:'u0'};R.social(H[1],v);T('신청 없이 남의 파티에 못 들어감',!H[1].pty&&!v.pa)}
  {/* 드롭 수: 혼자와 4인이 같은 확률 */const n=p=>{const[R,H]=mk(4);if(p)party(R,H);let c=0;for(let i=0;i<600;i++){for(const h of H)full(h,R);const m=put(R);c+=slay(R,m,H[0],[[H[0],1]]).drops;R.erase(m);R.drops.clear()}return c};const a=n(0),b=n(1);T('파티라고 더 떨어지지 않음',Math.abs(a-b)<4.5*Math.sqrt(a+b),[a,b])}
  {const[R,H]=mk(3);party(R,H.slice(0,2));for(const h of H)full(h,R);R.drops.set(1,{id:1,lay:0,x:X,y:Y,k:'gold',n:5,us:['u0','u1'],t:R.time});for(const h of H){h.P.x=X;h.P.y=Y}R.pick(H[2],1);T('남의 물건은 15초 동안 못 주움',R.drops.has(1));R.pick(H[1],1);R.pick(H[0],1);T('물건은 한 번만',R.logs.filter(e=>e.k==='pick').length===1)}}
/* ---------- 속임수 ---------- */
{const[R,H]=mk(1),h=H[0];const m=put(R);m.t=Object.assign({},m.t,{hp:1e6});m.hp=1e6;const rej=(n,q,why)=>{const a=R.logs.length;h.hit(q);const e=R.logs.slice(a);T(n,e.some(x=>x.k==='rej'&&(!why||x.why.includes(why)))&&!e.some(x=>x.k==='dmg'),e)};h.P.x=m.x+12;h.P.y=m.y;rej('먼 공격',{s:++h.sq,m:m.sid,x:1,l:0},'너무 먼');h.P.x=m.x+1;
  rej('부풀린 피해',{s:++h.sq,m:m.sid,x:50,l:0},'없는 공격');rej('숫자가 아닌 피해',{s:++h.sq,m:m.sid,x:{},l:0});rej('모르는 스킬',{s:++h.sq,m:m.sid,x:1,k:'zzz',l:0},'없는 공격');rej('번호가 이상함',{s:'1e9',m:m.sid,x:1,l:0});rej('없는 몬스터',{s:++h.sq,m:64999,x:1,l:0});rej('지난번에 죽은 그 몬스터',{s:++h.sq,m:m.sid,x:1,l:7});
  h.hit({s:++h.sq,m:m.sid,x:1,l:0});rej('같은 공격 두 번',{s:h.sq,m:m.sid,x:1,l:0},'이미 받은');const n0=R.logs.filter(e=>e.k==='dmg'||e.k==='miss').length;for(let i=0;i<100;i++){h.P.x=m.x+1;h.P.y=m.y;h.hit({s:++h.sq,m:m.sid,x:1,l:0});if(i%5===4)R.tick()}const n=R.logs.filter(e=>e.k==='dmg'||e.k==='miss').length-n0;T('너무 빠른 공격: 20틱에 100번',n<=4,n);
  h.dead=true;rej('쓰러진 채 공격',{s:++h.sq,m:m.sid,x:1,l:0});h.dead=false;
  h.P.x=X;h.P.y=Y+6;const x0=h.P.x;let q=0;for(let i=0;i<60;i++){h.claim(h.P.x+(q=i%2?6:20),h.P.y,h.kn,h.fix);R.tick()}T('순간이동과 과속: 2초 동안 갈 수 있는 만큼만',Math.hypot(h.P.x-x0,h.P.y-Y-6)<=h.speed()*1.12*2+h.speed()*1.12*1.5+.5,h.P.x-x0);T('순간이동은 되돌림',R.stat.fix>0);T('마을 아닌 곳으로 층 이동 거절',!h.jump(X+40,Y,0));
  h.claim(NaN,1,0,h.fix);R.tick();T('NaN 위치',isFinite(h.P.x));h.setChar({lv:9999,buffs:[{kind:'atk',mul:999,t:1e9}],hpA:'x',eq:null});T('레벨 범위',h.P.lv<=49);T('버프 범위',h.P.buffs.every(b=>b.mul<=3),h.P.buffs)}
/* 독립 검증에서 나온 것: 배와 쓰러짐 표시, 층 옮기기, 두 배로 걷기, 강화 숫자, 직업 바꾸기, 아주 큰 HP */
{const at=(h,x,y)=>Math.hypot(h.P.x-x,h.P.y-y)<1.6,F=W.floors[0];let[R,H]=mk(1),h=H[0],x=h.P.x,y=h.P.y;h.state(false,true,330,300,h.fix);h.state(false,false,330,300,h.fix);T('선착장이 아닌 곳에서 배: 순간이동 못 함',at(h,x,y)&&!h.voy&&h.alive);h.jump(300,300,1);T('계단 없이 층 옮기기',h.P.lay===0&&at(h,x,y));
  const d=W.doors[0];h.P.x=d.x+1;h.P.y=d.y+1;T('계단으로는 옮김',h.jump(d.tx,d.ty,d.tl)&&h.P.lay===d.tl);T('던전에서 엉뚱한 지상으로',!h.jump(430,330,0));T('마을 귀환',h.jump(...W.start,0)&&h.P.lay===0&&at(h,...W.start));
  const[A,B]=W.docks[0];R.time+=2;h.P.x=A[0][0]-1;h.P.y=A[0][1];h.state(false,true,h.P.x,h.P.y,h.fix);T('선착장에서는 배에 탐',h.voy);R.time+=3;h.state(false,true,A[0][0]+20,A[0][1],h.fix);h.state(false,false,...B[0],h.fix);T('3초 만에 건너편',!h.voy&&at(h,A[0][0]-1,A[0][1]));h.state(false,true,h.P.x,h.P.y,h.fix);R.time+=20;h.state(false,true,A[0][0]+20,A[0][1],h.fix);T('배 위에서 나가면 자리는 탄 선착장',Math.hypot(h.spot().x-A[0][0],h.spot().y-A[0][1])<3);h.state(false,false,B[0][0]-.9,B[0][1],h.fix);T('배로 건너감',!h.voy&&at(h,...B[0]),h.P.x);
  [R,H]=mk(1);h=H[0];h.state(true,false,h.P.x,h.P.y,h.fix);for(let i=0;i<20;i++){h.state(i%2>0,false,h.P.x,h.P.y,h.fix);R.time+=.1}T('쓰러짐 표시를 깜빡여도 그 자리에서 못 일어남',h.dead);R.time+=2;for(let i=0;i<30;i++){h.state(false,false,h.P.x,h.P.y,h.fix);R.time+=.1}T('마을에서 일어남',h.alive&&F.town(h.P.x,h.P.y));h.fall();R.time+=3;T('부활은 마을로만',!h.jump(415,255,0)&&h.jump(...W.start,0)&&h.alive);
  for(const k of[1,2,5]){[R,H]=mk(1);h=H[0];R.place({x:X,y:Y,n:0,clear:34});const v=W.speed*k/30;let dir=1,g=0,px=h.P.x;const x0=px;let bx=px;for(let i=0;i<30*20;i++){bx+=dir*v;if(bx>x0+4)dir=-1;if(bx<x0-4)dir=1;h.claim(bx,h.P.y,h.kn,h.fix);R.tick();g+=Math.abs(h.P.x-px);px=h.P.x;if(Math.abs(bx-px)>3)bx=px}const r=g/20/W.speed;T(k+'배로 걷기: 20초 평균',k===1?r>.97:r<1.12,r)}
  h.setChar({cls:'mage',eq:{w:'w_iron+999',a:'a_mail+9',h:'x+1e9'}});T('직업은 그대로',h.P.cls==='knight');T('강화 숫자 한도',h.INV.eq.w==='w_iron'&&h.INV.eq.a==='a_mail+9'&&h.INV.eq.h==='x',h.INV.eq);
  const m=put(R);m.t=Object.assign({},m.t,{hp:1e6});m.hp=1e6;h.P.x=X;h.P.y=Y+3;let e=0;try{R.snapshot(h)}catch(x){e=x.message}T('HP 백만 몬스터',!e,e)}
/* ---------- 함께 싸우기: 겹침과 통과 ---------- */
for(const[lay,x,y,n]of[[0,415,255,4],[1,449.4,393.6,4]]){const R=new Room({test:true}),H=[];for(let i=0;i<n;i++){const a=i/n*6.283,h=R.join('u'+i,Object.assign({},K,{x:x+Math.cos(a)*1.3,y:y+Math.sin(a)*1.3,lay}));h.conn={};h.sq=0;H.push(h)}R.place({x,y,lay,n:40,type:['orc','gwolf','goblin','ogre'],hp:3});let over=0,hero=0,tele=0;const pv=new Map();
  for(let t=0;t<20*30;t++){H.forEach((h,i)=>{h.events.length=0;const L=R.nearMobs(lay,h.P.x,h.P.y,4);if(t%27===i&&L[0])h.hits.push({s:++h.sq,m:L[0].sid,x:1,l:L[0].life&255});if((t/30+i*1.3)%8>5&&t%2===0){const a=t/30+i;h.claim(h.P.x+Math.cos(a)*.1,h.P.y+Math.sin(a)*.1,h.kn,h.fix)}});R.tick();
    const L=R.nearMobs(lay,x,y,20).filter(m=>m._sp&&!(m.jz>4)),S=H[0].S;for(const m of L){const p=pv.get(m);if(p&&p[2]===t-1&&!m.act&&!m.push&&Math.hypot(m.x-p[0],m.y-p[1])>.45)tele++;pv.set(m,[m.x,m.y,t])}
    if(t%5===0)for(let i=0;i<L.length;i++){for(let j=0;j<i;j++)if(Math.abs(L[i].x-L[j].x)<3&&Math.abs(L[i].y-L[j].y)<3&&S.sep(L[i],L[j])<S.need(L[i],L[j])*.8)over++;for(const h of H)if(Math.hypot(h.P.x-L[i].x,h.P.y-L[i].y)<.35)hero++}}
  const D={};for(const e of R.logs)if(e.k==='die')D[e.m+'/'+e.l]=(D[e.m+'/'+e.l]||0)+1;T('층 '+lay+': 몬스터끼리 겹침',over===0,over);T('층 '+lay+': 유저 통과',hero===0,hero);T('층 '+lay+': 순간이동',tele===0,tele);T('층 '+lay+': 두 번 죽음',Object.values(D).every(v=>v===1))}
/* ---------- 끊김 ---------- */
{const[R,H]=mk(2);const m=put(R);R.drop(H[0]);run(R,1);T('끊긴 유저는 맞지 않음',!H[0].alive);slay(R,m,H[1],[[H[1],1]]);R.award(H[0],{x:7});run(R,6);T('5초 뒤 나감',!R.heroes.has('u0'));const b=R.join('u0',K);T('못 받은 보상이 남아 있음',b.awards.length===1&&b.awards[0].x===7);R.ack(b,b.awards[0].i);T('받았다고 하면 지움',!b.awards.length);T('공격 번호가 이어짐',b.hitSeq===H[0].hitSeq)}
console.log(`${ok}/${ok+bad} 통과`);process.exit(bad?1:0);
