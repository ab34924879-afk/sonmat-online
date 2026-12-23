/* 서버 심장부 시험. 화면 없이 시간을 빨리 돌린다: node gameserver/test_core.js */
'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),core=require('./core.js'),stat=require('../functions/duelstat.js'),reg=require('./region.json'),H=require('./chars.js');
let ok=0,bad=0;const t=(n,c,x)=>{c?ok++:bad++;console.log((c?'ok   ':'FAIL ')+n+(x!=null?'  '+x:''))};
const mem=()=>{const L=new Map();return{L,load:u=>{if(!L.has(u)){const c=H.make(u);if(!c)return null;L.set(u,c)}return L.get(u)},save(){}}};
const seed=s=>()=>{s=s+0x6D2B79F5|0;let v=Math.imul(s^s>>>15,1|s);v=v+Math.imul(v^v>>>7,61|v)^v;return((v^v>>>14)>>>0)/4294967296};
function world(o={}){const st=mem(),W=core.create(reg,stat,Object.assign({store:st,rnd:seed(7)},o));return Object.assign(W,{st,run(s){for(let i=0;i<Math.round(s/W.TICK);i++)W.tick()}})}
/* 화면 흉내: 받은 것만으로 자기 표를 만든다 */
function cli(W,u){const c={u,q:0,m:new Map(),ev:[],my:[],no:[],in:0,other:new Map(),drops:new Map(),pos:null};
  c.link=W.join(u,s=>{const o=JSON.parse(JSON.stringify(s));c.in+=JSON.stringify(o).length;if(o.t=='hi'){c.hi=o;c.pos=[o.x,o.y];for(const r of o.mobs)c.m.set(r[0],{x:r[2],y:r[3],hp:r[4],st:r[5]});for(const d of o.drops)c.drops.set(d.id,d)}
    if(o.t=='no')c.no.push(o.why);if(o.t=='bye')c.bye=1;if(o.t=='out')c.other.delete(o.u);if(o.t=='back')c.back=[o.x,o.y];if(o.t!='s')return;for(const r of o.m||[])c.m.set(r[0],{x:r[1],y:r[2],hp:r[3],st:r[4]});for(const e of o.e||[]){c.ev.push(e);if(e[0]=='drop')c.drops.set(e[1].id,e[1]);if(e[0]=='take')c.drops.delete(e[1])}for(const e of o.my||[])c.my.push(e);for(const[k,v]of o.p||[])v?c.other.set(k,Object.assign(c.other.get(k)||{},v)):c.other.delete(k)});
  if(!c.link)return c;const P=()=>W.pl.get(u);Object.assign(c,{P,act:o=>c.link.msg(Object.assign({q:++c.q},o)),hit:(i,k='atk')=>c.act({t:'hit',i,k}),put(x,y){Object.assign(P(),{x,y,bud:5})},move:(x,y)=>c.link.msg({t:'pos',v:{x,y,fx:1,fy:0,t:1}}),lastNo:()=>c.no[c.no.length-1]});return c}
const pick=(W,type,n=0)=>W.mobs.filter(m=>m.type==type&&!m.dead)[n],stand=(W,c,m,d=.9)=>{for(let a=0;a<6.3;a+=.3){const x=m.x+Math.cos(a)*d,y=m.y+Math.sin(a)*d;if(W._.free(x,y,.25)&&W._.los(x,y,m.x,m.y)){c.put(x,y);return}}};
const sum=(c,e,f='n')=>c.my.filter(q=>q.e==e).reduce((s,q)=>s+q[f],0);
{ // 두 사람이 한 마리
  const W=world(),A=cli(W,'t-knight-A'),B=cli(W,'t-knight-B'),m=pick(W,'orcw');stand(W,A,m);stand(W,B,m);W.run(.2);let n=0;const wr=m.t.resp;
  while(!m.dead&&n++<60){stand(W,A,m);A.hit(m.id);W.run(.05);stand(W,B,m);B.hit(m.id);W.run(1);if(!m.dead){const a=A.m.get(m.id),b=B.m.get(m.id);if(a.hp!==b.hp||a.x!==b.x||a.y!==b.y||a.hp!==Math.ceil(m.hp)){n=999}}}
  t('두 화면의 몬스터 위치와 HP가 서버와 같음',n<999);const xa=sum(A,'xp'),xb=sum(B,'xp');t('피해가 합쳐져 한 번 죽음',m.dead&&W.stats.kills==1&&A.ev.filter(e=>e[0]=='die'&&e[1]==m.id).length==1&&B.ev.filter(e=>e[0]=='die'&&e[1]==m.id).length==1);
  t('경험치 합이 한 마리 몫과 같음',xa+xb==m.t.xp&&xa>0&&xb>0,`${xa}+${xb}=${m.t.xp}`);t('드롭 목록이 두 화면에서 같음',A.drops.size>0&&[...A.drops.keys()].join()==[...B.drops.keys()].join(),A.drops.size+'개');
  const d=[...A.drops.values()][0],own=d.own==A.hi.n?A:B,oth=own==A?B:A;const g0=A.P().ch.gold+B.P().ch.gold;oth.put(d.x,d.y);oth.act({t:'take',d:d.id});t('15초 동안은 많이 때린 사람만 주움',oth.lastNo()=='dropown');
  own.put(d.x,d.y);for(let i=0;i<5;i++)own.act({t:'take',d:d.id});W.run(.1);oth.act({t:'take',d:d.id});W.run(.1);t('같은 드롭을 여러 번 주워도 한 번만',own.my.filter(q=>q.e=='got').length==1&&oth.my.filter(q=>q.e=='got').length==0);t('금화도 한 번만 늘어남',d.k!='gold'||A.P().ch.gold+B.P().ch.gold==g0+d.n);
  A.put(m.hx+12,m.hy);B.put(m.hx+12,m.hy);W.run(wr+1);t('부활이 두 화면에 함께',A.ev.some(e=>e[0]=='born'&&e[1]==m.id)&&B.ev.some(e=>e[0]=='born'&&e[1]==m.id)&&!m.dead&&m.hp==m.t.hp)}
{ // 조작
  const W=world(),A=cli(W,'t-knight-A'),m=pick(W,'orcw');stand(W,A,m);W.run(.1);
  for(let i=0;i<200;i++)A.hit(m.id);t('공격 200번을 한꺼번에 보내도 한 번',W.stats.hits==1,W.stats.hits+'번');W.run(1);const h0=W.stats.hits;for(let i=0;i<100;i++){A.hit(m.id);W.run(.1);stand(W,A,m);if(m.dead)break}const cd=A.P().S.atkCdP();t('빠르게 눌러도 무기 속도만큼만',W.stats.hits-h0<=10/(cd*.95)+2,`10초에 ${W.stats.hits-h0}번, 무기 속도로는 ${(10/cd).toFixed(1)}번`);
  const m2=pick(W,'orcw',3);stand(W,A,m2,5);A.hit(m2.id);t('먼 거리 공격 거절',A.lastNo()=='far');A.hit(m2.id,'thunder');t('다른 직업 기술 거절',A.lastNo()=='skill');A.hit(m2.id,'__proto__');t('없는 기술 거절',A.lastNo()=='skill');A.act({t:'hit',i:m2.id,k:'atk',d:99999,dmg:99999});t('피해량을 적어 보내도 무시',m2.hp==m2.t.hp);
  stand(W,A,m2);W.run(2);const q=A.q+1;A.link.msg({t:'hit',i:m2.id,k:'atk',q});const h=W.stats.hits;W.run(2);A.link.msg({t:'hit',i:m2.id,k:'atk',q});t('같은 요청 다시 보내기 거절',A.lastNo()=='order'&&W.stats.hits==h);A.link.msg({t:'hit',i:m2.id,k:'atk',q:q-1});t('순서가 뒤바뀐 요청 거절',A.lastNo()=='order');A.q=q;
  const x0=A.P().x,y0=A.P().y;A.move(x0+30,y0);t('순간이동 거절하고 되돌림',A.lastNo()!=null&&A.P().x==x0&&A.back&&A.back[0]==Math.round(x0*100)/100);
  let dir=null;for(let a=0;a<6.3&&!dir;a+=.1){let f=1;for(let r=.3;r<14;r+=.3)if(!W._.free(436+Math.cos(a)*r,272+Math.sin(a)*r,.25))f=0;if(f)dir=a}const go=v=>{const C=cli(W,'t-knight-v'+v*10);C.put(436,272);const s0=[436,272];let x=436,y=272;for(let i=0;i<30;i++){x+=Math.cos(dir)*v/10;y+=Math.sin(dir)*v/10;C.move(x,y);W.run(.1);if(C.back){[x,y]=C.back;C.back=null}}return Math.hypot(C.P().x-s0[0],C.P().y-s0[1])/3};
  if(dir!=null){const n=go(1.5),f=go(4.5);t('보통 걸음은 그대로 통과',Math.abs(n-1.5)<.05,n.toFixed(2)+'칸/초');t('3배 속도 조작은 막힘',f<3.6,`4.5칸/초로 보냄, 실제 ${f.toFixed(2)}칸/초 (짧은 여유분 포함)`)}
  A.link.msg({t:'me',me:{eq:{w:'w_dragon+15',a:'a_plate+3'},lv:49}});t('없는 무기 끼기 거절',A.no.includes('gear')&&A.P().ch.eq.w=='w_knight+5'&&A.P().ch.lv==20);
  A.link.msg({t:'me',me:{eq:{w:'w_knight+5',a:'w_knight+5'}}});t('다른 칸에 끼기 거절',A.P().ch.eq.a=='a_plate+3');A.link.msg({t:'me',me:{eq:{w:'w_knight+5'}}});t('벗은 장비는 가방으로',A.P().ch.bag.includes('a_plate+3'));A.link.msg({t:'me',me:{bf:['star','x']}});t('배우지 않은 버프 무시',A.P().bf.length==0);
  for(const v of[null,1,'x',[],{t:'hit'},{t:'pos',v:{x:NaN,y:1/0}},{t:'pos',v:{x:'a'}},{t:'constructor',q:1e6},{t:'take',d:{},q:1e6+1},{t:'hit',i:{},k:{},q:1e6+2}])A.link.msg(v);W.run(.2);t('이상한 메시지에도 멈추지 않음',Number.isFinite(A.P().x))
  const hp=A.P();hp.hp=5;for(let i=0;i<50;i++)A.link.msg({t:'drink',g:2,q:2e6+i});W.run(.05);t('물약을 한꺼번에 50번 보내도 한 병',A.P().ch.pot2==19);t('등록 안 된 계정은 못 들어옴',W.join('peaceofage',()=>{},{})===null)}
{ // 같은 계정 두 번
  const W=world(),A=cli(W,'t-knight-A'),A2=cli(W,'t-knight-A'),m=pick(W,'orcw');stand(W,A2,m);A.act({t:'hit',i:m.id,k:'atk'});t('같은 계정 중복 접속: 먼저 화면은 끊기고 공격도 무시',A.bye&&W.stats.hits==0&&W.pl.size==1);A2.hit(m.id);t('나중 화면은 정상',W.stats.hits==1)}
{ // 보스
  const W=world(),C=['A','B','C'].map(k=>cli(W,'t-knight-'+k)),b=pick(W,'orcl');let n=0,mini=0,flip=0,same=true;const seen=new Set();while(!b.dead&&n++<900){for(const c of C){const p=c.P();if(p.dead){c.act({t:'revive'})}p.hp=p.S.maxHp();stand(W,c,b);c.hit(b.id)}W.run(.95);for(const m of W.mobs)if(m.owner)seen.add(m.id);const v=C.map(c=>c.m.get(b.id));if(!b.dead&&(v[0].hp!=v[1].hp||v[1].x!=v[2].x))same=false}
  t('보스 공동 전투: 세 화면이 같은 HP와 위치',b.dead&&same,n+'초');const xs=C.map(c=>c.my.filter(q=>q.e=='xp'&&q.i==b.id));t('보스 보상은 한 사람에 한 번, 합은 보스 몫',xs.every(x=>x.length==1)&&xs.flat().reduce((s,x)=>s+x.n,0)==b.t.xp,xs.flat().map(x=>x.s+'%').join(' '));t('소환된 부하도 번호가 모두 다름',seen.size==[...seen].filter(i=>i>=1e5).length,seen.size+'마리');
  const k=W.stats.kills;for(const c of C)c.hit(b.id);t('죽은 보스를 때려도 보상 없음',W.stats.kills==k&&C[0].lastNo()=='gone');W.run(5);t('보스가 죽으면 부하도 사라짐',!W.mobs.some(m=>m.owner));for(const c of C)c.put(b.hx+20,b.hy);W.run(45);t('보스 부활',!b.dead&&b.hp==b.t.hp)}
{ // 끊김
  const W=world(),A=cli(W,'t-knight-A'),B=cli(W,'t-knight-B'),m=pick(W,'orcw');stand(W,A,m);stand(W,B,m);let n=0;while(n++<20&&(m.th.get('t-knight-A')||0)<5&&!m.dead){stand(W,A,m);A.hit(m.id);W.run(1)}const hp=m.hp;A.link.leave();W.run(3);t('한 사람이 끊겨도 몬스터는 남은 사람에게 그대로',!m.dead);
  stand(W,B,m);B.hit(m.id);const A2=cli(W,'t-knight-A');t('다시 접속하면 지금 HP와 상태를 그대로 받음',A2.m.get(m.id).hp==Math.ceil(m.hp)&&A2.hi.ch.lv==20&&Math.hypot(A2.hi.x-A.P().x,A2.hi.y-A.P().y)<.1);while(!m.dead&&n++<80){stand(W,B,m);B.hit(m.id);W.run(1)}W.run(.1);W.run(.3);t('돌아온 사람의 이름과 모습도 다시 보임',(B.other.get('t-knight-A')||{}).n=='은성A');t('돌아온 사람도 앞서 때린 몫을 받음',sum(A2,'xp')>0&&sum(A2,'xp')+sum(B,'xp')==m.t.xp,`${sum(A2,'xp')}+${sum(B,'xp')} / ${m.t.xp}, 죽음 ${m.dead}`)}
{ // 관심 영역
  const W=world(),A=cli(W,'t-knight-A'),B=cli(W,'t-knight-B');A.put(436,272);B.put(436+25,272);W.run(.2);B.move(461.1,272);W.run(.3);t('26칸 안에서 서로 보임',A.other.has('t-knight-B')&&!!A.other.get('t-knight-B').n);B.put(464.5,272);B.move(464.6,272);W.run(.2);t('경계에서 깜빡이지 않음 (30칸까지 유지)',A.other.has('t-knight-B'));B.put(468,272);B.move(468.1,272);W.run(.2);t('30칸 밖이면 전송 멈춤',!A.other.has('t-knight-B'));
  let worst=99;for(const m of W.mobs)if(!A.m.has(m.id))worst=0;t('기술 사거리(11칸)보다 넓은 26칸',worst>0)}
{ // 강제 종료: 저장 파일
  const f=path.join(os.tmpdir(),'mmo-'+process.pid+'.jsonl'),mk=()=>{const L=new Map();if(fs.existsSync(f))for(const l of fs.readFileSync(f,'utf8').split('\n'))try{const[u,c]=JSON.parse(l);L.set(u,c)}catch(e){}return{load:u=>{if(!L.has(u))L.set(u,H.make(u));return L.get(u)},save:D=>fs.appendFileSync(f,D.map(e=>JSON.stringify(e)+'\n').join(''))}};
  let W=world({store:mk()}),A=cli(W,'t-knight-A');for(let k=0;k<4;k++){const m=pick(W,'orcw',k);let n=0;while(!m.dead&&n++<80){A.P().hp=200;stand(W,A,m);A.hit(m.id);W.run(1)}}for(const d of[...A.drops.values()]){A.put(d.x,d.y);A.act({t:'take',d:d.id});W.run(.05)}const got=sum(A,'xp'),g=A.P().ch.gold,xp=A.P().ch.xp;fs.appendFileSync(f,'["t-knight-A",{"lv":2');/* 마지막 줄이 반만 쓰인 채 죽음 */
  W=world({store:mk()});A=cli(W,'t-knight-A');t('서버가 갑자기 죽어도 받은 경험치와 금화가 그대로',got>0&&A.hi.ch.xp==xp&&A.hi.ch.gold==g&&A.hi.ch.lv==20,`xp ${xp}, 금화 ${g}`);fs.unlinkSync(f)}
console.log(`\n${ok} 통과, ${bad} 실패`);process.exitCode=bad?1:0;
