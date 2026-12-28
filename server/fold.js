'use strict';
/* 특성 장부 접기: 오래된 재료 획득 줄을 캐릭터마다 하루 한 줄로 묶고, 원래 줄은 보관 파일로 옮긴다.
   새기기, 무기가 사라짐, 복구, 캐릭터 삭제의 줄은 접지 않고 장부에 영원히 둔다: 운영자 복구와 감사가 그 줄을 쓴다.
   줄이 몇백만 개라도 한 번에 조금씩만 읽는다. 보관 파일 하나(최대 FILE줄)마다 이 순서로 한다:
     ① 임시 파일에 조금씩 눌러 쓰고 디스크까지 내린다 ② 다시 읽어 줄마다 견준다 ③ 정식 이름으로 바꾸고 목록(.json)과 폴더까지 디스크에 내린다
     ④ 그 다음에만 장부를 짧은 거래(최대 TX줄)로 나눠 접는다. 거래마다 원래 줄이 보관한 것과 똑같은지 다시 본다.
     거래가 길어지면(50ms) 줄 수를 줄이고, 거래마다 쉰다. 줄 하나를 지우는 데 디스크에 9KB쯤 쓰므로, 쉬지 않으면 디스크가 밀려 게임의 저장이 가끔 0.2초를 넘는다 (500만 줄에서 확인)
   어디서 꺼져도 원래 줄이나 확인을 마친 보관 파일 가운데 하나는 반드시 남는다. 덜 접힌 것은 다음번에 이어서 접는다.
   한 저장소를 두 프로그램이 함께 접지 않는다: 열쇠 파일을 쥔 쪽만 하고, 꺼지면 운영체제가 열쇠를 놓아 준다.
   게임 서버를 멈추지 않게 다른 프로그램으로 돌린다 (start).
   node server/fold.js fold 게임.db 보관폴더 며칠지난것    node server/fold.js check 게임.db 보관폴더   (TRAIT=1)
   한 번에 DAILY줄까지만 접는다. 밀린 것을 모두 접으려면 점검 시간에 FOLD_ALL=1 */
const fs=require('node:fs'),P=require('node:path'),Z=require('node:zlib'),C=require('node:crypto');
const DAY=864e5,KST=9*36e5,K=['b','u','g','h'],day=t=>Math.floor((t+KST)/DAY),FILE=100000,PART=2000,TX=1000,ONE=500,DAILY=300000;
const nap=ms=>{if(ms>0)Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms)};
const text=r=>[r.id,r.t,r.cid,r.kind,r.v,r.n].join('|'),sha=L=>C.createHash('sha256').update(L.map(text).join('\n')).digest('hex').slice(0,32);
/* 며칠 지난 것까지 접을지: 한국 시간의 하루가 통째로 지난 날만 고른다. 30이면 오늘을 뺀 최근 30일의 줄은 그대로 남는다 */
const cut=(days,now=Date.now())=>(day(now)-days)*DAY-KST;
/* 접을 줄들을 묶음으로 하나씩: 같은 캐릭터, 같은 날, 사이에 다른 종류의 줄이 없는 재료 획득만 (셈의 순서가 바뀌지 않는다). 한 묶음은 ONE줄까지.
   읽는 동안 저장소를 붙잡지 않게 PART줄씩 끊어 읽는다 */
function*groups(db,before){const top=edge(db,before),next=db.prepare('SELECT min(cid) c FROM tled WHERE cid>?'),page=db.prepare('SELECT * FROM tled WHERE cid=? AND id>? AND id<? ORDER BY id LIMIT '+PART);let cid='';
  while((cid=next.get(cid).c)!=null){let at=-1,g=null,L;const out=function*(){if(g&&g.length>1)yield g;g=null};
    do{L=page.all(cid,at,top);for(const r of L){at=r.id;if(r.kind!=='mat'||r.t>=before){yield*out();continue}if(g&&(day(g[0].t)!==day(r.t)||g.length>=ONE))yield*out();(g=g||[]).push(r)}}while(L.length===PART);yield*out()}}
/* before 보다 앞선 줄이 어디까지인지 어림한다: 번호는 시간 순서로 커진다. 최근 줄을 다 읽지 않으려는 것일 뿐이고, 접을지는 줄마다 시각을 보고 정한다 */
function edge(db,before){const m=db.prepare('SELECT max(id) m FROM tled').get().m;if(m==null)return 0;const q=db.prepare('SELECT id,t FROM tled WHERE id>=? ORDER BY id LIMIT 1');let a=0,b=m+1;while(a<b){const c=Math.floor((a+b)/2),r=q.get(c);if(!r||r.t>=before)b=c;else a=r.id+1}return a}
const flush=d=>{const h=fs.openSync(d,'r');try{fs.fsyncSync(h)}finally{fs.closeSync(h)}};
const all=(h,b)=>{let k=0;while(k<b.length)k+=fs.writeSync(h,b,k)};
/* 임시 이름으로 다 쓰고 디스크까지 내린 다음 이름을 바꾼다: 정식 이름의 파일은 늘 다 써진 것이다 */
function put(f,b){const h=fs.openSync(f+'.tmp','w');try{all(h,b);fs.fsyncSync(h)}finally{fs.closeSync(h)}fs.renameSync(f+'.tmp',f);flush(P.dirname(f))}
/* 파일의 지문 (조금씩 읽는다) */
function print(f){const h=fs.openSync(f,'r'),b=Buffer.alloc(1<<20),s=C.createHash('sha256');try{let k;while((k=fs.readSync(h,b,0,b.length,null))>0)s.update(b.subarray(0,k))}finally{fs.closeSync(h)}return s.digest('hex')}
/* 보관 파일 하나를 쓰고 다시 읽어 확인한다. 돌려주는 것: 목록에 적을 것과 묶음들 */
function archive(dir,it,first){const tmp=P.join(dir,`fold-${process.pid}.tmp`),G=[],parts=[],key=C.createHash('sha256');let h=fs.openSync(tmp,'w'),rows=0,off=0,min=Infinity,max=-Infinity,buf=[],n=0;
  const out=()=>{if(!n)return;const b=Z.gzipSync(buf.join(''),{level:6});all(h,b);parts.push([off,b.length,n]);off+=b.length;buf=[];n=0};
  try{let g=first;while(g){const a=g[0],z=g[g.length-1],q={cid:a.cid,uid:z.uid,slot:z.slot,t:z.t,a:a.id,z:z.id,c:g.length,s:sha(g),b:0,u:0,g:0,h:0};for(const r of g){const v=JSON.parse(r.v);q[v.k]+=v.n;if(r.id<min)min=r.id;if(r.id>max)max=r.id;buf.push(JSON.stringify(r)+'\n')}n+=g.length;rows+=g.length;key.update(q.s);G.push(q);if(n>=PART)out();if(rows>=FILE)break;const x=it.next();g=x.done?null:x.value}
    out();fs.fsyncSync(h);fs.closeSync(h);h=null;if(fold.stop==='write')process.kill(process.pid,'SIGKILL');
    /* 디스크에서 다시 읽어 묶음마다 견준다 */let i=0,L=[],cnt=0;for(const r of read(tmp,parts)){cnt++;L.push(r);if(L.length===G[i].c){if(sha(L)!==G[i].s||L[0].id!==G[i].a||r.cid!==G[i].cid)throw new Error('보관 파일이 원래 줄과 달라요');i++;L=[]}}if(i!==G.length||cnt!==rows)throw new Error('보관 파일의 줄 수가 달라요');
    /* 이름에 내용의 지문이 있다: 접기 전에 꺼져서 같은 줄을 다시 보관하면 같은 파일이 된다 */const name=`mat-${min}-${max}-${key.digest('hex').slice(0,16)}.jsonl.gz`,m={v:1,f:name,rows,runs:G.length,min,max,bytes:off,sha256:print(tmp),parts};fs.renameSync(tmp,P.join(dir,name));flush(dir);put(P.join(dir,name+'.json'),JSON.stringify(m));return{m,G}
  }catch(e){if(h!=null)try{fs.closeSync(h)}catch(x){}fs.rmSync(tmp,{force:true});throw e}}
/* 보관 파일을 줄마다. parts 가 있으면 한 덩이씩만 푼다. 없으면 옛 방식의 파일이라 통째로 푼다 */
function*read(f,parts){const rows=function*(b){for(const s of Z.gunzipSync(b).toString().split('\n'))if(s)yield JSON.parse(s)};if(!parts){yield*rows(fs.readFileSync(f));return}const h=fs.openSync(f,'r');try{for(const[off,len]of parts){const b=Buffer.alloc(len);let k=0,r;while(k<len&&(r=fs.readSync(h,b,k,len-k,off+k))>0)k+=r;if(k<len)throw new Error('보관 파일이 짧아요');yield*rows(b)}}finally{fs.closeSync(h)}}
/* 접는 열쇠: 저장소 옆의 작은 파일을 잠근다. 다른 프로그램이 접는 중이면 null */
function lock(db){/* 둘이 똑같은 순간에 잠그려 하면 둘 다 거절당할 수 있다: 저마다 다른 만큼 쉬었다가 몇 번 더 해 본다. 진짜로 접는 중이면 끝까지 잠겨 있다 */for(let i=0;;i++){const l=lock1(db);if(l||i>=6)return l;nap(15+Math.random()*60)}}
function lock1(db){const f=(db.prepare('PRAGMA database_list').all().find(r=>r.name==='main')||{}).file;if(!f)return{close(){}};const l=new(require('node:sqlite').DatabaseSync)(f+'.foldlock');try{l.exec('PRAGMA busy_timeout=0;PRAGMA locking_mode=EXCLUSIVE;BEGIN EXCLUSIVE');return l}catch(e){l.close();if(/locked|busy/i.test(e.message))return null;throw e}}
/* 바쁘면 조금 쉬었다가 다시 한다 */
const BUSY=e=>/locked|busy/i.test(e.message);
/* o: file, tx 한 파일과 한 거래의 줄 수 / rest 거래 사이에 쉬는 시간(ms). 다른 프로그램일 때만 쉰다 / mirror 보관 파일을 한 벌 더 둘 폴더 / tries 저장소가 바쁠 때 다시 해 볼 횟수
   max 이만큼 접으면 멈추고 나머지는 다음에 한다: 처음에 밀린 몇백만 줄을 게임이 도는 동안 몰아서 접지 않게. 0이면 끝까지 (점검 시간에)
   돌려주는 것: runs 접은 묶음, rows 접은 줄, files 보관 파일, skip 그 사이에 달라져 건너뛴 묶음, busy 다른 프로그램이 접는 중, most 가장 오래 걸린 거래(ms), slow 0.2초를 넘은 거래의 수 */
function fold(st,dir,before,{rest=0,mirror='',tries=5,max=0}={}){const db=st.db,R={runs:0,rows:0,files:[],bytes:0,skip:0,again:0,most:0,slow:0},key=lock(db);let cap=300;if(!key)return Object.assign(R,{busy:true});
  try{fs.mkdirSync(dir,{recursive:true});if(mirror)fs.mkdirSync(mirror,{recursive:true});for(const f of fs.readdirSync(dir))if(f.endsWith('.tmp'))fs.rmSync(P.join(dir,f),{force:true});/* 쓰다가 꺼진 임시 파일. 정식 이름의 파일은 지우지 않는다 */
    const it=groups(db,before),now=db.prepare('SELECT * FROM tled WHERE cid=? AND id BETWEEN ? AND ? ORDER BY id'),del=db.prepare("DELETE FROM tled WHERE cid=? AND kind='mat' AND id BETWEEN ? AND ?"),ins=db.prepare('INSERT INTO tled(id,t,cid,uid,slot,kind,v,n) VALUES(?,?,?,?,?,?,?,?)');
    for(let x;!(max&&R.rows>=max)&&!(x=it.next()).done;){const{m,G}=archive(dir,it,x.value);R.files.push(m.f);R.bytes+=m.bytes;if(mirror){const to=P.join(mirror,m.f);fs.copyFileSync(P.join(dir,m.f),to+'.tmp');flush(to+'.tmp');if(print(to+'.tmp')!==m.sha256)throw new Error('한 벌 더 둔 보관 파일이 달라요');fs.renameSync(to+'.tmp',to);flush(mirror);put(to+'.json',JSON.stringify(m))}if(fold.stop==='file')process.kill(process.pid,'SIGKILL');
      for(let i=0;i<G.length;){let j=i,c=0;while(j<G.length&&(!c||c+G[j].c<=cap))c+=G[j++].c;for(let k=0;;k++)try{one(G.slice(i,j),m.f);break}catch(e){if(!BUSY(e)||k>=tries)throw e;R.again++;nap(50<<k)}i=j;if(R.last>50){cap=Math.max(100,cap>>1);if(R.last>200)R.slow++}else if(R.last<20)cap=Math.min(rest?ONE:TX,cap+50);if(rest){try{db.exec('PRAGMA wal_checkpoint(PASSIVE)')}catch(e){}nap(Math.max(rest,Math.min(2000,R.last*2)))}}}
    function one(B,name){const t=Date.now(),l=[],a0=performance.now();let n,rows=0,runs=0,skip=0;db.exec('BEGIN IMMEDIATE');try{n=Number(st.q.up.get().v);for(const g of B){const L=now.all(g.cid,g.a,g.z);if(L.length!==g.c||sha(L)!==g.s){skip++;continue}/* 보관한 것과 한 글자라도 다르면 건드리지 않는다 */if(Number(del.run(g.cid,g.a,g.z).changes)!==g.c)throw new Error('지운 줄 수가 달라요');
          const x=[g.z,g.t,g.cid,g.uid,g.slot,'sum',JSON.stringify({b:g.b,u:g.u,g:g.g,h:g.h,a:g.a,z:g.z,c:g.c,s:g.s,f:name})];ins.run(...x,n);l.push(x);rows+=g.c;runs++}
        if(fold.stop==='mid')process.kill(process.pid,'SIGKILL');if(l.length)st.commit();else db.exec('ROLLBACK')}catch(e){try{db.exec('ROLLBACK')}catch(x){}throw e}
      R.last=+(performance.now()-a0).toFixed(1);R.most=Math.max(R.most,R.last);R.rows+=rows;R.runs+=runs;R.skip+=skip;if(l.length&&st.tail)st.tail.add(n,t,[],[],undefined,{d:[],l});if(fold.stop==='part')process.kill(process.pid,'SIGKILL')}
    R.file=R.files[0];delete R.last;return R}finally{key.close()}}
/* 보관 파일 하나가 목록과 맞는가. '' 이면 맞음 */
const where=(dir,f)=>{const D=[].concat(dir);return D.length<2?D[0]:D.find(d=>fs.existsSync(P.join(d,f))&&!sound(d,f))||D.find(d=>fs.existsSync(P.join(d,f)))||D[0]};
function sound(dir,f){const p=P.join(dir,f);if(!fs.existsSync(p))return'없음';if(!f.startsWith('mat-'))return'';/* 목록이 생기기 전의 파일 */let m;try{m=JSON.parse(fs.readFileSync(p+'.json','utf8'))}catch(e){return'목록이 없거나 깨짐'}return m.sha256===print(p)?'':'쓴 때와 다름'}
/* dirs: 보관 폴더 하나 또는 여럿 (성한 것이 있는 곳에서 읽는다) */
/* 접은 줄마다 보관 파일의 원래 줄과 개수, 합, 지문을 맞춰 본다. 접은 줄과 보관 파일을 같은 순서로 나란히 읽어서 줄이 많아도 메모리를 더 쓰지 않는다 */
function check(st,dirs){let dir=[].concat(dirs)[0];const bad=[],F=new Set(),no=s=>{R.wrong++;R.badf.add(f);if(bad.length<200)bad.push(s)},R={n:0,files:0,rows:0,wrong:0,bad,badf:new Set()/* 확인되지 않는 파일의 이름 */};let f=null,it=null,cur=null,dead='';
  for(const r of st.db.prepare("SELECT id,cid,v,json_extract(v,'$.f') f FROM tled WHERE kind='sum' ORDER BY 4,2,1").iterate()){R.n++;const v=JSON.parse(r.v);
    if(r.f!==f){f=r.f;F.add(f);dir=where(dirs,f);dead=sound(dir,f);it=cur=null;if(dead!=='없음')try{let m=null;try{m=JSON.parse(fs.readFileSync(P.join(dir,f+'.json'),'utf8'))}catch(e){}it=read(P.join(dir,f),m&&!dead?m.parts:null);cur=it.next()}catch(e){it=null;dead='깨짐'}if(dead)no(`보관 파일 ${f}: ${dead}`)}
    if(!it){no(`${r.id}: 보관 파일 ${f}이 없거나 깨짐`);continue}
    const L=[],S={b:0,u:0,g:0,h:0};try{while(!cur.done&&(cur.value.cid<r.cid||cur.value.cid===r.cid&&cur.value.id<v.a))cur=it.next();while(!cur.done&&cur.value.cid===r.cid&&cur.value.id<=v.z){L.push(cur.value);const w=JSON.parse(cur.value.v);S[w.k]+=w.n;cur=it.next()}}catch(e){it=null;no(`보관 파일 ${f}: 깨짐`);continue}
    R.rows+=L.length;if(L.length!==v.c||sha(L)!==v.s||K.some(k=>S[k]!==v[k]))no(`${r.id}: 보관한 원래 줄과 다름`)}
  R.files=F.size;R.names=[...F];R.badf=[...R.badf];/* 접기 전에 꺼져서 아무 줄도 가리키지 않는 파일. 원래 줄이 장부에 있으므로 이상은 아니다 */R.spare=[].concat(dirs).reduce((a,d)=>a+(fs.existsSync(d)?fs.readdirSync(d).filter(x=>x.endsWith('.gz')&&!F.has(x)).length:0),0);return R}
/* 다른 프로그램으로 접는다. 앞선 것이 끝나지 않았으면 새로 시작하지 않는다. 어떤 잘못도 게임 서버로 번지지 않고 결과(done)로만 온다 */
let kid=null;function start(file,dir,days,done=()=>{},o={}){if(kid)return false;const t=Date.now();let fin=false;const end=r=>{if(fin)return;fin=true;kid=null;done(Object.assign({ms:Date.now()-t},r))};
  try{kid=require('node:child_process').execFile(process.execPath,['--no-warnings',__filename,o.ms?'fold-ms':'fold',file,dir,String(o.ms||days),...(o.mirror?[o.mirror]:[])],{env:Object.assign({},process.env,{TRAIT:'1'}),maxBuffer:1<<24,timeout:o.timeout||36e5},(e,out,err)=>{let r=null;try{r=JSON.parse(out.trim().split('\n').pop())}catch(x){}end(e||!r?{error:String((r&&r.error)||err||e&&e.message||'결과가 없음').slice(0,500)}:r)})}catch(e){end({error:e.message})}return true}
module.exports={fold,check,groups,start,cut,sound,print,TX,FILE};
if(require.main===module){const[,,op,f,dir,d,mirror]=process.argv;if(!f||!dir||!fs.existsSync(f)||!['fold','fold-ms','check'].includes(op)||op!=='check'&&!(+d>=1)){console.error('쓰기: node server/fold.js fold 게임.db 보관폴더 며칠지난것 [한 벌 더 둘 폴더] | check 게임.db 보관폴더');process.exit(2)}
  /* 게임 서버보다 뒤로 물러나 돈다 */try{require('node:os').setPriority(10)}catch(e){}const note=o=>{try{fs.mkdirSync(dir,{recursive:true});fs.appendFileSync(P.join(dir,'fold.log'),JSON.stringify(Object.assign({t:new Date().toISOString(),op},o))+'\n')}catch(e){}};let s,r,c=0;const t=Date.now();
  try{for(let k=0;;k++)try{s=new(require('./store'))(f);break}catch(e){if(!BUSY(e)||k>=5)throw e;nap(50<<k)}r=op==='check'?check(s,dir):fold(s,dir,op==='fold'?cut(+d):Date.now()-d,{rest:+(process.env.FOLD_REST||80),mirror,max:process.env.FOLD_ALL==='1'?0:+(process.env.FOLD_MAX||DAILY)});if(op==='check'&&r.wrong)c=1}catch(e){r={error:e.message};c=1}finally{if(s)try{s.close()}catch(e){}}
  const m=process.resourceUsage(),o=Object.assign({},r,r.files&&r.files.length>5?{files:r.files.length}:{},r.names?{names:undefined}:{},{sec:+((Date.now()-t)/1e3).toFixed(1),cpu:+((m.userCPUTime+m.systemCPUTime)/1e6).toFixed(1),rssMB:Math.round(m.maxRSS/1024)});note(o);console.log(JSON.stringify(o));process.exit(c)}
