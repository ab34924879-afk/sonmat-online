'use strict';
/* 부하와 오래 켜 두기 시험. 게임 서버와 가짜 유저를 다른 프로세스로 나눠서, 여기서 나오는 메모리와 CPU는 게임 서버만의 것이다.
   쓰기: node server/load.js --users 100 --party 4 --sec 60            네 명씩 흩어져 보통 사냥
         node server/load.js --users 50 --gather 1 --mobs 150 --sec 60  한곳에 모여 몰이
         --db 파일   저장소 파일 (없으면 임시 파일),  --every 60  중간 기록 간격(초),  --prof 폴더  CPU 기록,  --json 파일  결과를 한 줄씩 */
const{fork}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const A=process.argv,arg=(k,d)=>{const i=A.indexOf('--'+k);return i>0?A[i+1]:d},zz=ms=>new Promise(r=>setTimeout(r,ms));
const N=+arg('users',50),G=+arg('party',4),GATHER=!!+arg('gather',0),MOBS=+arg('mobs',0),SEC=+arg('sec',60),EVERY=+arg('every',0),CLS=['knight','elf','mage'],WEP={knight:'w_knight',elf:'bw_elven',mage:'st_star'};
/* 틱 시간은 0.01ms 칸에 세기만 한다: 오래 재도 시험 도구가 메모리를 늘리지 않는다 */
class Bins{constructor(){this.b=new Uint32Array(100001);this.n=0;this.max=0}push(v){this.b[Math.min(100000,Math.floor(v*100))]++;this.n++;if(v>this.max)this.max=v}at(p){let c=0;const k=Math.min(this.n-1,Math.floor(this.n*p));for(let i=0;i<this.b.length;i++)if((c+=this.b[i])>k)return i/100;return 0}over(v){let c=0;for(let i=Math.ceil(v*100);i<this.b.length;i++)c+=this.b[i];return c}}
const pct=a=>({p50:a.at(.5),p95:a.at(.95),p99:a.at(.99),max:+a.max.toFixed(2)});

/* ---------- 게임 서버 쪽 ---------- */
async function host(){const start=require('./server'),Room=require('./room'),Hero=require('./hero'),Store=require('./store'),{Auth}=require('./auth'),Char=require('./char'),W=require('./world');
  const file=arg('db'),st=new Store(file),_t=arg('tail')&&(st.tail=new(require('./tail').Tail)(st,arg('tail'))),au=new Auth(st),spots=[];const now=()=>performance.now();
  /* 비용을 나눠 잰다. 바깥쪽 이름이 안쪽 것을 빼고 센다 */
  const C={};let cur=0,turn=new Bins(),stack=[];const wrap=(o,k,name,top)=>{const f=o[k];o[k]=function(...a){const t=now(),s={in:0};stack.push(s);try{return f.apply(this,a)}finally{const d=now()-t;stack.pop();C[name]=(C[name]||0)+d-s.in;if(stack.length)stack[stack.length-1].in+=d;else cur+=d}}};
  {const f=Room.prototype.tick;Room.prototype.tick=function(){if(cur){turn.push(cur);cur=0}return f.call(this)}}
  wrap(Room.prototype,'tick','틱의 나머지');wrap(Room.prototype,'assign','몬스터 맡기기');wrap(Hero.prototype,'step','몬스터 판단과 이동');wrap(Hero.prototype,'hit','공격 판정');wrap(Hero.prototype,'claim','유저 걷기');wrap(Room.prototype,'snapshot','보낼 꾸러미 만들기');wrap(Room.prototype,'persist','저장');wrap(Room.prototype,'partyTick','파티 소식');
  const s=await start({port:0,host:'127.0.0.1',store:st}),R=s.room;
  if(GATHER){spots.push([415,255]);if(MOBS){const L=['orcw','wolf','orc'].filter(t=>W.MT[t]);for(let k=0;k<MOBS;k+=100)R.place({x:415,y:255,n:Math.min(100,MOBS-k),type:L,clear:k?0:34,r0:2+k*.03,resp:4,aggro:1,hp:4})}}
  else{const cand=R.mobs.filter(m=>!m.lay&&!m.t.boss&&!m.t.guard&&m.t.lv>8&&m.t.lv<33);for(let k=0,t=0;spots.length<Math.ceil(N/G)&&t<3e4;t++){const m=cand[(k+=977)%cand.length];if(R.nearMobs(0,m.x,m.y,10).length>=5&&!spots.some(p=>Math.hypot(p[0]-m.x,p[1]-m.y)<25))spots.push([m.x,m.y])}}
  const U=[];for(let i=0;i<N;i++){const id='load'+i,cls=CLS[i%3],[x,y]=spots[GATHER?0:Math.floor(i/G)%spots.length],d=Char.fresh({nm:'시험'+i,cls,lv:39,eq:{w:WEP[cls],a:'a_mail'},cons:{hp3:1e5,mp:1000}});d.pos={x:x+(GATHER?i%8*1.2-4:i%G),y:y+(GATHER?Math.floor(i/8)*1.2-4:0),lay:0};st.addAccount('t_'+id,Buffer.alloc(16),Buffer.alloc(16));st.save([{uid:'t_'+id,slot:0,data:d,log:[['new',Char.assets(d)]]}]);U.push({tok:au.issue('t_'+id),cls,at:[d.pos.x,d.pos.y],i})}
  /* 쓰러지면 제자리에서 일으킨다: 부하가 줄지 않게 하려는 시험용 */
  setInterval(()=>{for(const h of R.heroes.values())if(h.dead){const u=U[+h.uid.slice(6)];h.wake();R.warp({uid:h.uid,x:u.at[0],y:u.at[1],lay:0})}},1000).unref();
  let t0=now(),cpu=process.cpuUsage();const reset=()=>{for(const k in C)delete C[k];turn=new Bins();cur=0;s.net.in=s.net.out=0;s.net.t=Date.now();t0=now();cpu=process.cpuUsage();R.stat.kills=0;R.stat.rej={}};
  const look=()=>{if(global.gc)global.gc();const ms=now()-t0,c=process.cpuUsage(cpu),m=process.memoryUsage(),T=pct(turn),n=turn.n||1;const size=f=>{try{return fs.statSync(f).size}catch(e){return 0}};
    return{users:R.heroes.size,sec:Math.round(ms/1000),live:R.live.size,chase:[...R.live].filter(m=>m.st==='chase').length,ms:Object.assign(T,{over:+(turn.over(1000*R.dt)/n*100).toFixed(3),rate:+(n/ms*1000).toFixed(1)}),cpu:+((c.user+c.system)/10/ms).toFixed(1),part:Object.fromEntries(Object.entries(C).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,+(v/n).toFixed(3)])),outKBs:+(s.net.out/ms/R.heroes.size).toFixed(2),inKBs:+(s.net.in/ms/R.heroes.size).toFixed(2),kills:R.stat.kills,rej:R.stat.rej,err:R.stat.err||0,
      rss:+(m.rss/1e6).toFixed(1),heap:+(m.heapUsed/1e6).toFixed(1),ext:+(m.external/1e6).toFixed(1),count:{몬스터:R.mobs.length,쓰러진:R.deadL.size,물건:R.drops.size,떠난유저:R.people.size,기록:R.logs.length,저장대기:R.dirty.size},ledger:st.db.prepare('SELECT COUNT(*) n FROM ledger').get().n,db:+((size(file)+size(file+'-wal'))/1e6).toFixed(1)}};
  process.on('message',async m=>{if(m==='reset'){reset();process.send({ok:1})}else if(m==='look')process.send({look:look()});else if(m==='end'){const bad=[];for(const u of R.heroes.values())R.dirty.add(u);R.persist();for(const r of require('./audit').all(st))if(r.bad.length)bad.push([r.uid,r.bad.slice(0,3)]);process.send({end:{bad:bad.length,why:bad.slice(0,3)}});await s.close();st.close();setTimeout(()=>process.exit(),100)}});
  process.send({port:s.port,U})}

/* ---------- 가짜 유저 쪽: 진짜 기기처럼 서버가 보낸 꾸러미만 보고 움직인다 ---------- */
function bot(WS,port,u){const ws=new WS('ws://127.0.0.1:'+port),M=new Map(),b={ws,hp:0,max:1,x:u.at[0],y:u.at[1],seq:0,hit:0,ci:0,fix:0,kn:0,n:u.i,got:0,closed:null,sk:0};const send=o=>ws.readyState===1&&ws.send(JSON.stringify(o));
  ws.on('open',()=>send({t:'hello',ver:1,tok:u.tok,slot:0,v:{n:'시험',g:'m'}}));ws.on('close',c=>b.closed=c);ws.on('error',()=>{});
  ws.on('message',(d,bin)=>{if(!bin){const m=JSON.parse(d);if(m.k==='hi'){b.up=1;b.x=m.x;b.y=m.y;b.fix=m.i;b.kn=m.kn;b.types=m.types;b.hit=m.s}else if(m.k==='e')for(const e of m.e){if(e.k==='pos'){b.fix=e.i;b.x=e.x;b.y=e.y}else if(e.k==='kn'){b.kn=e.i;b.x+=e.dx;b.y+=e.dy}else if(e.k==='vit')b.hp=e.h}return}
    let p=0;const anew=d[1];if(anew)M.clear();p=17;const n=d.readUInt16LE(p),g=d.readUInt16LE(p+2);p+=4;b.got++;for(let i=0;i<n;i++){const s=d.readUInt16LE(p),f=d[p+2],o=M.get(s)||{s};o.x=d.readUInt16LE(p+3)/96;o.y=d.readUInt16LE(p+5)/96;o.dead=f&8;o.f=f;p+=10;if(f&1){o.type=b.types&&b.types[d[p]];o.l=d[p+1];p+=8}if(f&16)p++;M.set(s,o)}for(let i=0;i<g;i++){M.delete(d.readUInt16LE(p));p+=2}});
  const reach=u.cls==='knight'?1.4:6,aoe={knight:['sk:whirl',.9,2.4],elf:['sk:rain',.6,3]}[u.cls];
  b.step=()=>{if(!b.up||b.closed)return;b.n++;let t=null,bd=99;for(const m of M.values()){if(m.dead||m.type==='vguard')continue;const d=Math.hypot(m.x-b.x,m.y-b.y);if(d<bd){bd=d;t=m}}
    if(t&&bd>reach){const v=Math.min(.26,bd-reach+.1);b.x+=(t.x-b.x)/bd*v;b.y+=(t.y-b.y)/bd*v}const q=Buffer.alloc(16);q[0]=2;q.writeUInt16LE(b.seq=b.seq+1&65535,1);q.writeFloatLE(b.x,3);q.writeFloatLE(b.y,7);q[13]=b.fix;q.writeUInt16LE(b.kn&65535,14);ws.send(q);
    if(t&&bd<reach+.6&&b.n%12===0){if(u.cls==='mage')send({t:'cast',k:'sk:main',i:++b.ci});send({t:'h',a:[Object.assign({s:++b.hit,m:t.s,l:t.l,x:1},u.cls==='mage'?{k:'bolt'}:{})]})}
    if(t&&aoe&&b.n%120===0){send({t:'cast',k:aoe[0],i:++b.ci,x:t.x,y:t.y});const L=[...M.values()].filter(m=>!m.dead&&Math.hypot(m.x-(aoe[2]>2.5?t.x:b.x),m.y-(aoe[2]>2.5?t.y:b.y))<aoe[2]).slice(0,12);send({t:'h',a:L.map(m=>({s:++b.hit,m:m.s,l:m.l,x:aoe[1]}))})}
    if(b.hp<300&&b.n%9===0)send({t:'use',k:'hp3'});if(b.n%600===0)send({t:'use',k:'mp'});if(b.n%30===0)send({t:'ping',c:1});if(b.n%8===0)send({t:'pr',v:{ak:b.n&255,a:'atk'}})};return b}
async function main(){const tmp=arg('db')?null:fs.mkdtempSync(path.join(os.tmpdir(),'load-')),db=arg('db')||path.join(tmp,'load.db'),prof=arg('prof'),kid=fork(__filename,[...A.slice(2),...(arg('db')?[]:['--db',db]),'--host-side'],{execArgv:['--expose-gc','--no-warnings',...(prof?['--cpu-prof','--cpu-prof-dir='+prof]:[])]}),ask=(m,k)=>new Promise(r=>{const f=v=>{if(v[k]!==undefined){kid.off('message',f);r(v[k])}};kid.on('message',f);if(m)kid.send(m)});let gone=null;kid.on('exit',c=>{gone=c});
  const port=ask(null,'port'),U=await ask(null,'U'),WS=require('ws'),B=[];for(const u of U){B.push(bot(WS,await port,u));if(B.length%10===0)await zz(60)}await zz(3000);const iv=setInterval(()=>{for(const b of B)b.step()},66);await zz(5000);await ask('reset','ok');
  const put=o=>{const l=JSON.stringify(o);console.log(l);if(arg('json'))fs.appendFileSync(arg('json'),l+'\n')},end=Date.now()+SEC*1000;while(Date.now()<end&&gone==null){await zz(Math.min(EVERY*1000||SEC*1000,Math.max(1,end-Date.now())));if(gone==null)put(Object.assign({who:{users:N,party:G,gather:GATHER,mobs:MOBS},t:new Date().toISOString()},await ask('look','look'),{끊긴유저:B.filter(b=>b.closed).length}))}
  clearInterval(iv);if(gone!=null)throw new Error('서버가 꺼짐 '+gone);const e=await ask('end','end');console.log('장부 대조: 어긋난 캐릭터',e.bad,e.bad?JSON.stringify(e.why):'');for(const b of B)b.ws.terminate();await zz(prof?1500:400);if(tmp)fs.rmSync(tmp,{recursive:true,force:true});process.exit(e.bad?1:0)}
if(require.main===module)(A.includes('--host-side')?host():main()).catch(e=>{console.error(e);process.exit(1)});
