'use strict';
/* 1단계와 2단계: 로그인, 세션, 소유권, 서버가 가진 캐릭터. 진짜 서버를 띄우고 진짜 연결로 시험한다. node own.test.js */
const fs=require('fs'),os=require('os'),path=require('path'),C=require('crypto'),{spawn}=require('child_process'),WS=require('ws');
const start=require('./server'),Store=require('./store'),Char=require('./char'),{Auth,firebaseVerifier}=require('./auth'),GT=require('./gen/char');
let ok=0,bad=0;const T=(n,v,x)=>{if(v)ok++;else{bad++;console.log('실패',n,x===undefined?'':JSON.stringify(x))}},wait=ms=>new Promise(r=>setTimeout(r,ms)),b64=o=>Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sonmat-own-')),rnd=()=>C.randomBytes(9).toString('hex');
/* 연결 하나: me에는 서버가 알려 준 캐릭터가 쌓인다 */
const open=(port,hello)=>new Promise(r=>{const w=new WS('ws://127.0.0.1:'+port),q={w,me:{},ev:[],code:0,hi:null,send:o=>w.send(JSON.stringify(o)),close(){w.close()}};
  const beat=setInterval(()=>{if(w.readyState===1&&q.hi)w.send('{"t":"ping","c":1}')},500);w.on('error',()=>{});w.on('open',()=>{w.send(JSON.stringify(Object.assign({t:'hello',ver:1,slot:0,c:{},v:{}},hello)))});
  w.on('message',(d,bin)=>{if(bin)return;const j=JSON.parse(d);if(j.k==='hi'){q.hi=j;Object.assign(q.me,j.me);r(q)}else if(j.k==='e')for(const e of j.e){q.ev.push(e);if(e.k==='me')Object.assign(q.me,e.v)}});w.on('close',c=>{clearInterval(beat);q.code=c;r(q)})});
(async()=>{
/* ---------- 로그인과 세션 ---------- */
{const st=new Store(),A=new Auth(st),pw=rnd();A.create('hero1',pw);A.create('hero2',pw);const t=A.login('hero1',pw);T('맞는 세션',A.verify(t)==='t_hero1');
  const[b,s]=t.split('.'),j=JSON.parse(Buffer.from(b,'base64url'));T('계정 이름을 바꾼 세션',A.verify(b64(Object.assign({},j,{u:'t_hero2'}))+'.'+s)===null);T('기한을 늘린 세션',A.verify(b64(Object.assign({},j,{e:j.e+9e6}))+'.'+s)===null);
  T('서명 없는 세션',A.verify(b)===null&&A.verify(b+'.')===null&&A.verify(null)===null&&A.verify({})===null);T('기한이 지난 세션',A.verify(t,Date.now()+13*3600e3)===null);T('다른 서버의 세션',new Auth(new Store()).verify(t)===null);
  const t2=A.login('hero1',pw);T('새로 로그인하면 옛 세션은 끝',A.verify(t)===null&&A.verify(t2)==='t_hero1');
  const no=(n,f,w)=>{let e='';try{f()}catch(x){e=x.message}T(n,e&&(!w||e.includes(w)),e)};no('같은 계정 두 번 만들기',()=>A.create('hero1',pw));no('짧은 비밀번호',()=>A.create('hero3','1234'));no('이상한 계정 이름',()=>A.create("a';--",pw));no('없는 계정',()=>A.login('nobody',pw));
  for(let i=0;i<5;i++)no('틀린 비밀번호',()=>A.login('hero2','wrong-'+i),'맞지 않아요');no('다섯 번 틀리면 잠시 막음',()=>A.login('hero2',pw),'잠시 뒤');T('1분 뒤에는 됨',!!A.login('hero2',pw,Date.now()+61e3))}
/* Firebase 토큰 확인기: 이 자리에서 만든 시험용 열쇠로만 */
{const k=C.generateKeyPairSync('rsa',{modulusLength:2048}),k2=C.generateKeyPairSync('rsa',{modulusLength:2048}),now=Math.floor(Date.now()/1000),V=firebaseVerifier({project:'trial',keys:async i=>i==='k1'?k.publicKey:null});
  const mk=(p={},h={},key=k.privateKey)=>{const a=b64(Object.assign({alg:'RS256',kid:'k1'},h))+'.'+b64(Object.assign({aud:'trial',iss:'https://securetoken.google.com/trial',iat:now-5,auth_time:now-5,exp:now+3600,sub:'abc'},p));return a+'.'+C.sign('RSA-SHA256',Buffer.from(a),key).toString('base64url')};
  T('맞는 토큰',await V(mk())==='abc');for(const[n,t]of[['다른 게임',mk({aud:'x'})],['다른 발급자',mk({iss:'x'})],['지난 토큰',mk({exp:now-1})],['미래 토큰',mk({iat:now+999})],['모르는 열쇠',mk({},{kid:'k9'})],['다른 열쇠로 서명',mk({},{},k2.privateKey)],['주인 없음',mk({sub:''})],['서명 안 함',mk({},{alg:'none'})],['깨진 토큰','a.b.c']])T('Firebase '+n,await V(t)===null)}
/* ---------- 캐릭터 규칙 ---------- */
{const d=Char.fresh({lv:9,seed:'s'}),c=new Char('u',0,d);T('레벨 9는 전직 못 함',!!c.pickCls('knight'));c.gain(GT.XPN[9]);T('경험치로 레벨 10',d.lv===10&&d.xp===0&&d.hpA.length===9,d);T('없는 직업',!!c.pickCls('god'));T('전직',c.pickCls('knight')===''&&d.cls==='knight');T('전직 두 번',!!c.pickCls('mage'));
  for(const v of[-5,NaN,1e400,.5,'9'])T('이상한 경험치 '+v,c.gain(v)===0&&d.xp===0);c.gain(GT.XPN[10]+GT.XPN[11]+7);T('두 레벨 한 번에',d.lv===12&&d.xp===7,d);c.gain(1e17);T('레벨 끝',d.lv===GT.MAXLV&&d.xp===0&&d.hpA.length===GT.MAXLV-1);
  const e=new Char('u',0,Char.fresh({lv:20,cls:'knight',bag:['w_knight','a_mail','nothing']}));T('없는 물건은 가방에 없음',e.d.bag.length===2);T('안 가진 물건',!!e.equip(0,'a_mail'));T('이상한 자리',!!e.equip(1.5,'x')&&!!e.equip('0','w_knight')&&!!e.equip(-1,undefined)&&!!e.unequip('__proto__'));T('끼기',e.equip(0,'w_knight')===''&&e.d.eq.w==='w_knight'&&e.d.bag.length===1);T('벗기',e.unequip('w')===''&&!e.d.eq.w&&e.d.bag.length===2);
  while(e.d.bag.length<GT.BAG_MAX)e.d.bag.push('a_mail');T('가득 찬 가방: 못 주움',!e.pick({k:'item',it:'w_knight'})&&e.d.bag.length===GT.BAG_MAX);T('가득 차도 금화는 주움',e.pick({k:'gold',n:5})&&e.d.gold===5);T('안 배운 스킬북',!!e.study('nope')&&!!e.study('__proto__'))}
/* ---------- 진짜 연결 ---------- */
const db=path.join(dir,'a.db');let st=new Store(db),S=await start({port:0,test:true,store:st});const api=(p,b)=>fetch(`http://127.0.0.1:${S.port}/${p}`,{method:'POST',body:JSON.stringify(b)}).then(r=>r.json()),pw=rnd();
for(const[id,char]of[['kim',{nm:'가람',lv:20,cls:'knight',bag:['w_knight','a_mail']}],['lee',{nm:'나래',lv:12,cls:'elf'}]])await api('account',{id,pw,char});
let ka=(await api('login',{id:'kim',pw})).tok,la=(await api('login',{id:'lee',pw})).tok;
{T('세션 없이',(await open(S.port,{uid:'t_kim'})).code===4003);T('남의 이름 + 가짜 세션',(await open(S.port,{uid:'t_kim',tok:'x.y'})).code===4003);T('없는 캐릭터 칸',(await open(S.port,{tok:ka,slot:2})).code===4005);
  const a=await open(S.port,{tok:ka,uid:'t_lee',c:{lv:49,cls:'mage',learn:['bh'],hpA:[999],eq:{w:'w_knight+9'}},v:{n:'운영자',l:49,c:'mage',eq:{w:'w_knight+9'}}}),b=await open(S.port,{tok:la}),h=S.room.heroes.get('t_kim');
  T('세션의 주인으로 들어감',a.hi&&a.hi.uid==='t_kim'&&a.hi.own===1);T('기기가 말한 능력은 버림',h.P.lv===20&&h.P.cls==='knight'&&!h.INV.eq.w&&h.P.hpA.length===19&&h.look.n==='가람'&&h.look.l===20&&!h.look.eq.w,h.look);
  a.send({t:'c',c:{lv:49,cls:'mage',eq:{w:'w_knight+9'},learn:['bh'],gold:1e9}});a.send({t:'pr',v:{l:49,n:'운영자',eq:{w:'w_knight+9'}}});await wait(250);T('들어온 뒤 바꿔 말해도 버림',h.P.lv===20&&h.look.l===20&&h.look.n==='가람'&&!h.INV.eq.w&&h.ch.d.gold===0);
  T('다른 유저에게도 가짜가 안 보임',!b.ev.some(e=>e.k==='pr'&&(e.v.l||e.v.n||e.v.eq)),b.ev);
  const hp0=h.maxHp?h.maxHp():0;a.send({t:'eq',i:0,n:'w_knight'});await wait(200);T('서버가 장비를 끼움',h.INV.eq.w==='w_knight'&&a.me.eq.w==='w_knight'&&a.me.bag.length===1,a.me);T('다른 유저 화면에도 장비',b.ev.some(e=>e.k==='pr'&&e.v.eq&&e.v.eq.w==='w_knight'));T('바로 저장됨',st.load('t_kim',0).eq.w==='w_knight');
  a.send({t:'eq',i:0,n:'w_knight+9'});a.send({t:'eq',i:29,n:'x'});a.send({t:'cls',n:'mage'});a.send({t:'study',n:'zz'});a.send({t:'un',s:'__proto__'});await wait(200);T('안 되는 것은 까닭을 알림',a.ev.filter(e=>e.k==='say').length===5&&h.ch.d.bag.length===1&&h.P.cls==='knight',a.ev.filter(e=>e.k==='say'));
  /* 경험치와 줍기: 확인 답이 없어도 두 번 들어가지 않는다 */
  const x0=h.ch.d.xp;S.room.award(h,{x:7});await wait(200);T('경험치는 서버가 더함',h.ch.d.xp===x0+7&&a.me.xp===x0+7&&st.load('t_kim',0).xp===x0+7);a.send({t:'ack',i:0});a.w.terminate();await wait(100);
  const a2=await open(S.port,{tok:ka});T('끊었다 와도 한 번만',a2.me.xp===x0+7&&!a2.ev.some(e=>e.k==='award'),a2.me.xp);const P=h.P;S.room.drops.set(9001,{id:9001,lay:P.lay,x:P.x,y:P.y,k:'gold',n:50,us:['t_kim'],t:S.room.time});for(let i=0;i<6;i++)a2.send({t:'pick',id:9001});await wait(250);T('여섯 번 눌러도 한 번 주움',a2.me.gold===50&&st.ledger('t_kim').filter(l=>l.kind==='pick').length===1,a2.me.gold);
  h.ch.d.bag=Array(GT.BAG_MAX).fill('a_mail');S.room.drops.set(9002,{id:9002,lay:P.lay,x:P.x,y:P.y,k:'item',it:'w_knight',n:1,us:['t_kim'],t:S.room.time});a2.send({t:'pick',id:9002});await wait(200);T('가방이 가득 차면 땅에 남음',S.room.drops.has(9002)&&h.ch.d.bag.length===GT.BAG_MAX);
  /* 같은 계정 여러 기기: 다섯 대가 한꺼번에 */
  const D=await Promise.all([0,1,2,3,4].map(()=>open(S.port,{tok:ka})));await wait(300);T('다섯 기기 가운데 하나만 남음',D.filter(d=>d.w.readyState===1).length===1&&a2.code===4009&&[...S.room.heroes.values()].filter(q=>q.uid==='t_kim').length===1,D.map(d=>d.code));
  const k2=(await api('login',{id:'kim',pw})).tok;T('새 기기 로그인 뒤 옛 세션으로는 못 들어감',(await open(S.port,{tok:ka})).code===4003);ka=k2;
  /* 저장이 안 되면 알리지 않는다 */
  const c=await open(S.port,{tok:ka}),sv=st.save,g0=h.ch.d.gold;st.save=()=>{throw new Error('시험: 디스크 고장')};const er=console.error;console.error=()=>{};S.room.award(h,{d:{k:'gold',n:3}});await wait(250);T('저장 못 하면 받았다고 하지 않음',c.me.gold===g0&&!c.ev.some(e=>e.k==='award'),c.me.gold);c.w.terminate();await wait(50);T('저장 못 한 캐릭터로는 다시 못 들어옴',(await open(S.port,{tok:ka})).code===4013);st.save=sv;console.error=er;await wait(150);const c2=await open(S.port,{tok:ka});T('고쳐지면 그대로 이어짐',c2.me.gold===g0+3&&st.load('t_kim',0).gold===g0+3);
  c2.close();b.close();await S.close();st.close()}
/* ---------- 강제 종료: 싸우고 줍는 중에 SIGKILL, 다섯 번 ---------- */
{const f=path.join(dir,'b.db'),port=20000+C.randomInt(20000),up=async()=>{const p=spawn(process.execPath,[path.join(__dirname,'server.js'),'--test','--port',port,'--db',f],{stdio:'ignore'});for(let i=0;i<100;i++){await wait(100);try{await fetch(`http://127.0.0.1:${port}/`);return p}catch(e){}}throw new Error('서버가 안 켜짐')},call=(p,b)=>fetch(`http://127.0.0.1:${port}/${p}`,{method:'POST',body:JSON.stringify(b)}).then(r=>r.json());
  let p=await up(),lost=0,dbl=0,torn=0,seen=0,kills=0,picks=0;for(const id of['one','two'])await call('account',{id,pw,char:{nm:id,lv:30,cls:'knight',eq:{w:'w_knight',a:'a_mail'}}});const tok={};for(const id of['one','two'])tok[id]=(await call('login',{id,pw})).tok;
  const last={};for(let r=0;r<5;r++){const Q=[];for(const id of['one','two']){const q=await open(port,{tok:tok[id]});q.id=id;if(!q.hi){lost++;continue}if(last[id]&&(q.me.lv<last[id].lv||q.me.lv===last[id].lv&&q.me.xp<last[id].xp||q.me.gold<last[id].gold))lost++;Q.push(q)}
    await call('place',{x:415,y:255,n:16,type:'slime',clear:20});for(const q of Q)await call('warp',{uid:'t_'+q.id,x:415,y:255});
    const end=Date.now()+2500+C.randomInt(500);while(Date.now()<end){const s=await call('state',{});for(const q of Q){const h=(s.users||[]).find(h=>h.uid==='t_'+q.id);q.sq=q.sq??q.hi.s;const L=(s.mobs||[]).filter(m=>!m.dead&&(m.hp>0)).slice(0,60);if(h)L.sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y));if(L[0]&&h&&Math.hypot(L[0].x-h.x,L[0].y-h.y)>1.3)await call('warp',{uid:h.uid,x:L[0].x+.9,y:L[0].y});if(L[0])q.send({t:'h',a:[{s:++q.sq,m:L[0].id??L[0].sid,x:1,l:(L[0].l??L[0].life)&255}]});for(const d of s.drops||[])q.send({t:'pick',id:d.id})}await wait(60)}
    p.kill('SIGKILL');await new Promise(r=>p.on('exit',r));await wait(50);for(const q of Q){last[q.id]={lv:q.me.lv,xp:q.me.xp,gold:q.me.gold};q.w.terminate()}
    const s=new Store(f);for(const id of['one','two']){const u='t_'+id,d=s.load(u,0),L=s.ledger(u),xp=L.filter(l=>l.kind==='xp').map(l=>JSON.parse(l.v)),pk=L.filter(l=>l.kind==='pick').map(l=>JSON.parse(l.v));let have=d.xp;for(let l=30;l<d.lv;l++)have+=GT.XPN[l];if(have!==xp.reduce((a,x)=>a+x.n,0)||d.gold!==pk.filter(x=>x.k==='gold').reduce((a,x)=>a+x.n,0))torn++;seen+=xp.length;if(r===4){kills+=xp.length;picks+=pk.length}if(last[id]&&(d.lv<last[id].lv||d.lv===last[id].lv&&d.xp<last[id].xp||d.gold<last[id].gold))lost++}s.close();p=await up()}
  T('강제 종료: 유저가 본 것은 하나도 안 사라짐',lost===0,lost);T('강제 종료: 장부와 캐릭터가 꼭 맞음',torn===0,torn);T('강제 종료: 실제로 싸우고 주웠음',kills>5&&picks>0,{kills,picks});console.log(`강제 종료 5번: 받은 경험치 ${kills}번, 주운 것 ${picks}번, 잃은 것 ${lost}, 어긋난 것 ${torn}`);
  /* 곱게 끄기: 자리까지 남는다 */
  const q=await open(port,{tok:tok.one});await call('warp',{uid:'t_one',x:430,y:262});await wait(200);p.kill('SIGTERM');await new Promise(r=>p.on('exit',r));const s=new Store(f),d=s.load('t_one',0);T('서버를 끌 때 자리 저장',d.pos&&Math.hypot(d.pos.x-430,d.pos.y-262)<2,d.pos);s.close();q.w.terminate()}
fs.rmSync(dir,{recursive:true,force:true});console.log(`${ok}/${ok+bad} 통과`);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
