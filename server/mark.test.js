'use strict';
/* 우두머리 증표를 함께 잡은 유저에게 나누기 (reward.js의 mark, 시험값). node mark.test.js [--table: 방식 비교표도] */
const fs=require('fs'),path=require('path'),os=require('os'),Room=require('./room'),RW=require('./reward'),W=require('./world'),Char=require('./char'),T=require('./gen/char'),Store=require('./store'),audit=require('./audit');
let n=0,bad=0;const ok=(s,c,d)=>{n++;if(!c)bad++;console.log((c?'통과 ':'실패 ')+s+(c||d===undefined?'':' '+JSON.stringify(d)))};
const boss=require('./gen/boss')(W.MT),now0=boss.bNow;/* 8시간 구간을 넘기려고 시계를 앞으로 돌린다 */
const real=Date.now;let shift=0;Date.now=()=>real()+shift;const next=()=>{shift+=8*3600e3};
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mark')),st=new Store(path.join(dir,'a.db'));
const room=()=>{const R=new Room({test:true,store:st});R.place({x:415,y:255,n:0,clear:60});return R};
const add=(R,u,lv=30,x=416,cls='knight')=>{if(!st.account(u))st.addAccount(u,Buffer.alloc(16),Buffer.alloc(16));let d=st.load(u,0);if(!d){d=Char.fresh({nm:u,lv,cls,eq:{w:'w_knight'}});d.pos={x,y:256,lay:0};st.save([{uid:u,slot:0,data:d,log:[['new',Char.assets(d)]]}])}const h=R.join(u,null,new Char(u,0,d));h.sent=[];const s=h.send.bind(h);h.send=e=>{h.sent.push(e);s(e)};h.conn={};h.P.x=x;h.P.y=256;return h};
const party=(R,H)=>{for(const h of H.slice(1)){R.social(H[0],{pi:h.uid,pit:1});R.social(h,{pa:H[0].uid})}};
/* 쓰러져 있는 파티원이 몫을 받아 레벨이 올라도 HP 0과 남은 MP 그대로다. 부활하거나 다시 들어온 결과가 레벨이 오르지 않은 때와 같은 규칙이다 (GPT 검수 GR-04 R1) */
for(const lv of[8,9,12,20,30])for(const back of[0,1]){const R=room(),u='쓰'+lv+'_'+back,a=add(R,u+'기',lv),b=add(R,u+'법',lv,417,'mage');party(R,[a,b]);const need=T.XPN[lv],d=b.ch.d;d.xp=need-1;b.V.mp=2;b.V.hp=1;b.V.hurt(99);const n0=b.sent.length;
  const id=R.place({x:415,y:255,n:1,type:'ogre',clear:0,r0:.1}).ids[0],m=R.byId.get(id);m.manual=1;m.dmT=R.time;m.dm=new Map([[a.dk,100],[b.dk,100]]);m.dm.lv={[a.dk]:lv,[b.dk]:lv};for(const h of[a,b]){h.part=30;h.partT=h.act=R.time}m.dead=true;R.killed(m,a,[]);b.V.step(1/30);R.persist();const vit=b.sent.slice(n0).filter(e=>e.k==='vit'),sv=st.load(u+'법',0);
  ok('쓰러진 채 '+lv+'에서 '+(lv+1)+'이 됨: HP 0, MP 2 그대로 (소식, 저장)',b.dead&&d.lv===lv+1&&b.V.hp===0&&b.V.mp===2&&vit.every(e=>e.h===0&&e.m===2)&&sv.hp===0&&sv.mp===2,[b.dead,d.lv,b.V.hp,b.V.mp,vit,sv.hp,sv.mp]);
  let q=b;if(back){R.leave(b,true);q=R.join(u+'법',null,new Char(u+'법',0,st.load(u+'법',0)))}else b.V.rise();const[X,Y]=q.V.max(),M=Math.ceil(Y/3);ok('   '+(back?'다시 들어오면':'부활하면')+' 최대 HP의 3분의 1',q.V.hp===Math.ceil(X/3)&&q.V.mp===(lv+1<10?Math.min(M,2):M),[q.V.hp,q.V.mp,X,Y])}
let sid=0;const slay=(R,H,k='orcl',who=H)=>{const id=R.place({x:415,y:255,n:1,type:k,clear:0,r0:.1}).ids[0],m=R.byId.get(id);m.manual=1;for(const h of H){h.part=30;h.partT=h.act=R.time;h.sent.length=0}m.dmT=R.time;m.dm=new Map(who.map(h=>[h.dk,100]));m.dm.lv=Object.fromEntries(who.map(h=>[h.dk,h.P.lv]));m.dead=true;R.killed(m,who[0],[]);const L=R.logs.filter(e=>e.k==='mark'&&e.m===id);return L.length===1?L[0].u:L.length?L:null};
const cnt=h=>h.ch.d.bmk.n.orcl,bal=u=>audit(st.db.prepare('SELECT id,kind,v FROM ledger WHERE uid=? ORDER BY id').all(u),new Char(u,0,st.load(u,0)).d);
{const R=room(),a=add(R,'혼자');ok('혼자 잡으면 언제나 받음 (게임과 같음)',slay(R,[a])==='혼자'&&cnt(a)===1);ok('같은 8시간 구간에 또 잡으면 받지 않음',slay(R,[a])===null&&cnt(a)===1);next();ok('다음 구간에는 받음',slay(R,[a])==='혼자'&&cnt(a)===2);ok('증표가 없는 우두머리는 주지 않음',slay(R,[a],Object.keys(W.MT).find(k=>W.MT[k].boss&&!T.MARK_NEED[k]))===null)}
{const R=room(),H=['가','나','다','라'].map((u,i)=>add(R,u,30,414+i));party(R,H);const got=[];for(let i=0;i<20;i++){next();got.push(slay(R,H))}ok('넷이 20마리: 한 마리에 하나씩, 모두 다섯 개',H.every(h=>cnt(h)===5),H.map(cnt));ok('네 마리마다 모두 한 번씩',[0,1,2,3,4].every(i=>new Set(got.slice(i*4,i*4+4)).size===4),got);
  ok('받은 유저와 차례를 네 명 모두에게 알림',H.every(h=>h.sent.filter(e=>e.k==='mark').length===1));
  {next();const s=[];for(let i=0;i<6;i++)s.push(slay(R,H));ok('한 구간에 여러 번 잡으면 아직 안 받은 유저에게, 모두 받으면 나오지 않음',new Set(s.slice(0,4)).size===4&&s[4]===null&&s[5]===null,s)}
  /* 바꾸기 */const h=H[0],npc=W.npcs.find(x=>x[0]==='hunt'),g=()=>h.ch.d.bag.length;const tr=o=>h.ch.trade(Object.assign({n:'mk'+Math.random().toString(36).slice(2,10),s:h.ch.d.ts+1,op:'mark',b:'orcl',k:T.BOSSGEAR.orcl[0]},o),R.shops(h));ok('게시판에서 멀면 바꿀 수 없음',!!tr({}).why);h.P.x=npc[1]+1;h.P.y=npc[2];
  const b=g(),c=cnt(h);ok('다른 우두머리의 장비나 없는 이름은 안 됨',!!tr({k:'r_life'}).why&&!!tr({b:'constructor'}).why&&!!tr({b:'bogel',k:'r_life'}).why&&cnt(h)===c);const n1='mk-same-number',q={n:n1,s:h.ch.d.ts+1},r=tr(q),r2=tr(q);ok('증표 5개로 장비 하나',!r.why&&cnt(h)===c-5&&g()===b+1,r);ok('같은 요청이 두 번 와도 한 번만',r2.again===1&&cnt(h)===c-5&&g()===b+1);ok('모자라면 안 됨',!!tr({}).why);ok('게시판 곁에서 물건을 팔 수는 없음',!!h.ch.trade({n:'sell-1234',s:h.ch.d.ts+1,op:'sell',L:[h.ch.d.bid[0]]},[['hunt',0]]).why);h.changed();
  while(h.ch.d.bag.length<T.BAG_MAX)h.ch.put('a_mail');h.ch.d.bmk.n.orcl+=5;ok('가방이 가득 차면 증표를 쓰지 않음',!!tr({}).why&&cnt(h)===c);h.ch.d.bmk.n.orcl-=5;while(h.ch.d.bag.length>b+1)h.ch.take(h.ch.d.bag.length-1);
  R.persist();ok('장부를 다시 셈해도 같음',['가','나','다','라'].every(u=>!bal(u).length),['가','나','다','라'].map(bal));
  /* 끄고 켜기: 저장소에서 다시 읽는다 */const o=H.map(x=>x.ch.d.bmk.o.orcl),R2=room(),H2=['가','나','다','라'].map((u,i)=>add(R2,u,30,414+i));ok('서버를 껐다 켜도 가진 수, 이번 구간, 차례가 그대로',H2.every((x,i)=>Math.abs(x.ch.d.bmk.o.orcl-o[i])<1e-9&&cnt(x)===cnt(H[i]))&&slay(R2,H2)===null)}
{/* 차례 직전에 나갔다 들어오기, 가만히 있기 */const R=room(),H=['ㄱ','ㄴ','ㄷ'].map((u,i)=>add(R,u,30,414+i));party(R,H);next();const a=slay(R,H),z=H.find(h=>h.uid===a);R.social(z,{pa:''});const lead=H.find(h=>h.pty&&h!==z);R.social(lead,{pi:z.uid,pit:1});R.social(z,{pa:lead.pty});next();const b=slay(R,H);ok('받고 나서 파티를 나갔다 들어와도 차례가 앞당겨지지 않음',b!==a,[a,b]);
  next();const i=H.find(h=>h.uid!==a&&h.uid!==b);i.P.x+=60;ok('멀리 있는 파티원은 차례가 와도 받지 않음',slay(R,H,'orcl',H.filter(h=>h!==i))!==i.uid);i.P.x-=60;}
{const old=new Char('x',0,Char.fresh({lv:20,cls:'elf'}));ok('이상한 저장은 0으로 읽음',JSON.stringify(Char.marks({n:{orcl:-3,wwalpha:1.5},w:'x',o:{orcl:'9'}}).n)===JSON.stringify(old.d.bmk.n))}
{const m=require('./migrate'),d=Char.fresh({nm:'옮김',lv:20,cls:'knight'}),s={v:1,lv:20,xp:0,gold:5,cls:'knight',clsLv:10,nm:'옮김',gender:'m',hpA:d.hpA,learn:d.learn,inv:{bag:[],eq:{}},bmk:{n:{orcl:3},w:{orcl:77}}},r=m(s);ok('게임 저장본의 증표가 그대로 옮겨짐',r.d&&r.d.bmk.n.orcl===3&&r.d.bmk.w.orcl===77,r.why)}
{const R=room(),H=['끔1','끔2'].map((u,i)=>add(R,u,30,414+i));party(R,H);const was=RW.RULES.mark;RW.RULES.mark='';next();ok("mark:''이면 주지 않음",slay(R,H)===null);RW.RULES.mark=was}
if(process.argv.includes('--table')){/* 방식 비교: 한 구간에 한 마리. 규칙 함수(pickMark) 그대로 */
  const q=(A,p)=>A.sort((a,b)=>a-b)[Math.floor(A.length*p)],P=(o={})=>Object.assign({o:0,g:0},o),run=(mode,mk,stop,N=4000)=>{const out=[];for(let i=0;i<N;i++){const S=mk();let k=0;for(;k<5000&&!stop(S,k);k++)S.step?S.step(mode,k):RW.pickMark(S.L,mode);out.push(k)}return[q(out,.5),q(out,.9),q(out,.99)]};
  const res={};for(const mode of['turn','least','draw']){const g0=s=>s.L[0].g-(s.b||0);res[mode]={
    '넷이 늘 함께, 한 사람이 5개 모을 때까지':run(mode,()=>({L:[P(),P(),P(),P()]}),s=>g0(s)>=5),
    '이미 10개 받은 유저가 처음 온 셋과 함께, 1개 받을 때까지':run(mode,()=>({b:10,L:[P({g:10}),P(),P(),P()]}),s=>g0(s)>=1),
    '10개 받은 유저가 매번 처음 온 셋과 함께, 5개 받을 때까지':run(mode,()=>({b:10,L:[P({g:10})],step(m){RW.pickMark([this.L[0],P(),P(),P()],m)}}),s=>g0(s)>=5,1000)}}
  console.log('잡은 마리 수 [중간, 열에 하나, 백에 하나]');console.log(JSON.stringify(res,null,1))}
st.close();fs.rmSync(dir,{recursive:true,force:true});console.log(`${n-bad}/${n} 통과`);process.exit(bad?1:0);
