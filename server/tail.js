'use strict';
/* 이어 적기: 백업과 백업 사이의 일을 잃지 않게, 저장할 때마다 같은 내용을 다른 파일에 한 줄씩 더 적는다 (다른 디스크를 가리키게 한다).
   함께 적기(need, 기본): 저장소가 확정하기 전에 여기에 먼저 적고 디스크까지 내린다. 적지 못하면 저장도 되지 않는다. 그래서 유저가 "됐다"고 들은 것은 언제나 두 곳에 모두 있다: 저장소를 통째로 잃어도 백업과 이 파일로 되살아난다.
   나중에 적기(need:false): 저장소에 먼저 확정하고 여기 적는 것은 실패해도 넘어간다. 게임은 멈추지 않지만, 고장 난 동안의 일은 저장소까지 잃으면 되찾을 수 없다. 그 줄로 되살린 저장소는 끝을 확인할 수 없다고 말한다.
   복원은 마지막 백업 위에 이 줄들을 차례로 얹는다. 줄마다 어디서 어디까지인지와 앞줄까지의 지문이 있어, 빠지거나 바뀐 줄부터는 얹지 않고 어디서 멈췄는지 말한다.
   줄마다 저장소의 표식(d)이 있어 다른 저장소의 파일이나 복원하기 전의 파일은 붙지도 얹히지도 않는다.
   줄: {d:표식, a:이전 번호, b:이 줄의 번호, t, s:1 함께 적은 줄, c:[[uid,slot,캐릭터]...], l:[장부 줄...], u:[계정...], x:{d:[특성 문서...], l:[특성 장부...], r:[새로 명부에 올린 캐릭터 번호...], x:[지운 캐릭터...], g:{a:[땅에 떨어진 물건...], d:[사라진 번호...], b:{우두머리:차례}, w:1 통째로, hi:가장 큰 번호}}, h:지문}
   밀린 것이 많으면 여러 줄로 나눠 적는다: p:1, p:2 ... 마지막 줄에 P:모두 몇 줄. 마지막 줄까지 있어야 한 묶음이고, 없으면 그 묶음은 없던 것이다.
   여러 프로그램이 한 파일에: 게임 서버가 켜져 있는 동안 운영자 복구(recover.js)도 이 파일에 함께 적는다(Tail.join). 저장소의 쓰기 잠금(BEGIN IMMEDIATE)을 잡은 쪽만 이 파일을 만지고,
   적기 전마다 저장소에 적힌 "함께 확정한 마지막 줄의 지문"(meta tail)까지 따라간다. 그 뒤에 남은 것은 확정하지 못하고 꺼진 프로그램의 것이라 지운다.
   적기 전마다 확정한 마지막 줄과 끝 표시를 파일에서 다시 읽어 견준다: 이름과 크기가 그대로여도 내용이 상했으면 그 저장은 되지 않는다. 그보다 앞의 줄은 서버가 도는 동안 조금씩 처음부터 끝까지 되풀이해 읽는다(sweep).
   얹기 전에 이 파일이 백업과 같은 갈래인지 본다(find): 백업에 적힌 확정한 줄의 지문이 파일에 그대로 있어야 한다. 번호와 표식이 같아도 지문이 없으면 다른 갈래다.
   끝 표시(파일이름.end): {v:2, d:저장소의 표식, b:번호, h:지문, s:함께 적기, n:[지금 적으려는 번호, 지문]}. 마지막 줄을 적기 바로 앞에 n을 먼저 적으므로, 줄을 적자마자 꺼져도 그 줄까지인 것을 안다. 마지막으로 다 적은 줄의 번호와 지문. 옮기다 끝이 잘린 파일은 줄이 모두 성해 보여도 이것과 달라 드러난다 */
const fs=require('node:fs'),P=require('node:path'),C=require('node:crypto'),LINE=require('./lineage'),PART=2000,BIG=4e6;
// Keep the append-only descriptor for all writes. Windows requires a separate
// writable handle for truncation. Never create a missing file or extend it.
function trimTail(t,size){
  if(process.platform!=='win32')return fs.ftruncateSync(t.fd,size)
  const f=fs.openSync(t.f,'r+')
  try{
    const before=fs.fstatSync(t.fd,{bigint:true}),opened=fs.fstatSync(f,{bigint:true})
    if(!before.isFile()||!opened.isFile()||before.ino===0n||before.ino!==opened.ino||before.dev!==opened.dev)
      throw new Error('이어 적는 파일이 다른 파일로 바뀌었어요')
    if(!Number.isSafeInteger(size)||size<0||opened.size<BigInt(size))
      throw new Error('이어 적는 파일이 짧아졌어요')
    fs.ftruncateSync(f,size)
  }finally{fs.closeSync(f)}
}
const mark=(h,s)=>C.createHash('sha256').update(h).update(s).digest('hex').slice(0,24),b64=x=>x&&Buffer.from(x).toString('base64');
/* 성한 줄까지만 차례로 읽어 줄마다 f(o)를 부른다. 파일이 며칠치로 커져도 한 번에 조금씩만 읽는다. f가 false를 주면 멈춘다.
   n: 성한 묶음 수(보통 한 줄이 한 묶음), first와 last: 첫 줄과 마지막 묶음의 {d,a,b,t,s}, h: 거기까지의 지문, h0: 그 앞 묶음까지의 지문과 크기, bad: 멈춘 까닭 */
/* from: {d,b,h,bytes} 이미 확인한 묶음의 다음부터 이어서 읽는다 */
function scan(file,f,size=1<<20,from=null){const r={n:0,first:null,last:null,h:'',h0:'',bytes:0,bytes0:0,prev:null,bad:''};if(!fs.existsSync(file))return r;const fd=fs.openSync(file,'r'),buf=Buffer.alloc(size);let rest=[],len=0,k,h='',at=0,line$=0,g=0,pos=null;r.ln=0;if(from){line$=r.ln=from.ln||0;r.first=from.d?{d:from.d}:null;r.last={d:from.d,b:from.b};r.h=h=from.h;r.bytes=at=pos=from.bytes}
  const line=b=>{const s=b.toString('utf8'),k=s.lastIndexOf('\t'),no=w=>{r.bad=`${line$+1}번째 줄${w}`;return false};if(k<0||mark(h,s.slice(0,k))!==s.slice(k+1))return no('이 처음과 달라요');const o=JSON.parse(s.slice(0,k));if(r.first&&o.d!==r.first.d)return no('은 다른 저장소의 것이에요');if((r.n||from&&from.b>=0)&&o.a!==r.last.b)return no(' 앞이 빠졌어요');if((o.p||o.P||1)!==g+1)return no(' 앞의 묶음이 덜 적혔어요');
    const q={d:o.d,a:o.a,b:o.b,t:o.t,s:o.s||0};line$++;h=s.slice(k+1);at+=b.length+1;r.first=r.first||q;if(o.p)g=o.p;else{g=0;r.prev=r.last;r.last=q;r.n++;r.h0=r.h;r.bytes0=r.bytes;r.h=h;r.bytes=at;r.ln=line$}return!f||f(o,h)!==false};
  try{while((k=fs.readSync(fd,buf,0,size,pos))>0){if(pos!=null)pos+=k;let i=0,e;const c=buf.subarray(0,k);while((e=c.indexOf(10,i))>=0){const b=rest.length?Buffer.concat([...rest,c.subarray(i,e)]):c.subarray(i,e);rest=[];len=0;i=e+1;if(!line(b))return r}if(i<k){rest.push(Buffer.from(c.subarray(i)));len+=k-i}}if(len)r.bad='쓰다 만 마지막 줄';else if(g)r.bad='쓰다 만 마지막 묶음';return r}finally{fs.closeSync(fd)}}
/* 이 지문의 줄까지: {d,b,s,h,bytes,ln}. 없으면 null. 돌려준 것을 scan 과 replay 의 from 에 주면 그 다음 줄부터 읽는다 */
function find(file,h){let hit=false;const r=scan(file,(o,k)=>!(hit=k===h&&!o.p));return hit?{d:r.last.d,b:r.last.b,s:r.last.s,h:r.h,bytes:r.bytes,ln:r.ln}:null}
/* 첫 묶음의 앞 번호와 표식. -1 이면 저장소를 통째로 담고 시작하는 파일이다 (이어 적는 파일을 새로 만들면 늘 그렇다) */
function head(file){let q=null;scan(file,o=>{q={d:o.d,a:o.a};return false});return q}
/* 작은 파일을 통째로 (시험용) */
function read(file){const L=[],r=scan(file,o=>{L.push(o)});return{L,h:r.h,bytes:r.bytes,bad:r.bad}}
/* 끝 표시. 없거나 읽을 수 없으면 null */
function end(file){try{const e=JSON.parse(fs.readFileSync(file+'.end','utf8'));return e&&typeof e==='object'?e:null}catch(e){return null}}
/* 끝 표시의 모양이 맞는가. 맞지 않으면 까닭 */
const odd=(e,d)=>e.v!==2||typeof e.d!=='string'||!Number.isSafeInteger(e.b)||typeof e.h!=='string'||![0,1].includes(e.s)||e.n&&!(Array.isArray(e.n)&&Number.isSafeInteger(e.n[0])&&typeof e.n[1]==='string')?'모양이 다름':e.d!==d?'다른 저장소의 것':'';
/* 파일이 놓인 진짜 디스크들의 이름 (Linux). 파티션과 LVM은 그 아래의 디스크까지 내려간다. 알 수 없으면 null */
function disks(file){try{const n=fs.statSync(file).dev,M=((n>>>8)&0xfff),m=(n&0xff)|((n>>>12)&0xfff00);if(!M)return null;const out=new Set(),go=d=>{let r=fs.realpathSync(d);if(fs.existsSync(r+'/partition'))r=P.dirname(r);const S=fs.existsSync(r+'/slaves')?fs.readdirSync(r+'/slaves'):[];if(S.length)for(const x of S)go(r+'/slaves/'+x);else out.add(P.basename(r))};go(`/sys/dev/block/${M}:${m}`);return out}catch(e){return null}}
/* 두 파일이 같은 디스크에 있는가. true, false, null 알 수 없음 */
const shared=(a,b)=>{if(fs.statSync(a).dev===fs.statSync(b).dev)return true;const x=disks(a),y=disks(b);return x&&y?[...x].some(d=>y.has(d)):null};
class Tail{
  /* sync: 줄마다 디스크까지 내려간 것을 확인한다 (전기가 끊겨도 남는다). need: 함께 적기 */
  constructor(store,file,{sync=true,need=true,join=false}={}){this.s=store;this.f=P.resolve(file);this.sync=sync;this.need=need;this.err=0;this.n=0;this.wait=0;this.off=0;this.last='';this.old=null;this.torn=null;this.seen=null/* 확정한 마지막 줄의 자리와 앞줄의 지문 */;this.rot=''/* 배경 점검에서 찾은 상한 곳 */;this.sw=null;this.d=store.id();if(join)return this.enter(file);
    /* 다른 프로그램(운영자 복구)이 적는 도중에 켜지지 않게 저장소의 쓰기 잠금 안에서 맞춘다 */const d=store.db;d.exec('BEGIN IMMEDIATE');let free=null;try{free=LINE.hold(store)/* 맡은 저장소가 아니면 파일을 건드리기 전에 그만둔다 */;this.open(file,need);{const w=LINE.behind(store,0);if(w)throw new Error(w)}LINE.mark(store,store.seq(),need?this.h:'');d.exec('COMMIT');free();free=null;LINE.tell(store,need?fs.realpathSync(this.f):'')/* 새 파일에 첫 저장을 하기 전에 책에 적는다. 적지 못하면 켜지 않는다 */}catch(e){try{d.exec('ROLLBACK')}catch(x){}for(const k of['fd','ef','rd'])if(this[k]!=null)try{fs.closeSync(this[k])}catch(x){}throw e}finally{if(free)free()}}
  /* 이미 도는 이어 적기에 끼어든다 (운영자 복구). 파일을 고쳐 맞추지 않는다: 저장소가 확정한 지문이 있는 곳까지만 읽어 두고, 나머지는 적을 때 잠금 안에서 따라간다. 찾지 못하면 적지 않는다 */
  enter(file){const m=this.s.meta('tail');if(!m)throw new Error('이 저장소는 두 곳에 함께 적는 저장소가 아니에요');if(!fs.existsSync(file))throw new Error('이어 적는 파일이 없어요: '+file);let hit=false;const r=scan(file,(o,h)=>!(hit=h===m&&!o.p));if(r.first&&r.first.d!==this.d)throw new Error('다른 저장소에서 이어 적던 파일이에요');if(!hit)throw new Error('이어 적는 파일에서 저장소가 확정한 줄을 찾지 못했어요'+(r.bad?': '+r.bad:''));
    this.fd=fs.openSync(file,fs.constants.O_WRONLY|fs.constants.O_APPEND);this.ef=fs.openSync(file+'.end',fs.constants.O_RDWR|fs.constants.O_CREAT);const f=this.s.file();{const q=fs.fstatSync(this.fd);this.no=q.ino;this.dev=q.dev}this.rd=fs.openSync(file,'r')/* 다시 읽어 확인하는 자리 */;this.near=f?shared(f,file):true;this.same=this.near===true;this.h=r.h;this.at=r.last.b;this.t=r.last.t;this.size=r.bytes;this.seen=null}
  open(file,need){const store=this.s;let r=scan(file);if(r.first&&r.first.d!==this.d)throw new Error('다른 저장소에서 이어 적던 파일이에요. 새 파일 이름을 쓰세요');if(r.bad&&!/^쓰다/.test(r.bad))throw new Error('이어 적던 파일이 이상해요: '+r.bad);
    /* 저장소에 적힌 "함께 확정한 마지막 줄의 지문"과 견준다. 파일에 딱 한 줄이 더 있으면 확정하기 직전에 꺼진 것이다: 유저는 답을 듣지 못했다.
       그 번호가 비어 있으면 저장소에도 얹어 두 곳을 맞추고(같은 요청이 다시 와도 한 번만 된다), 그 사이에 다른 프로그램(장부 접기)이 그 번호를 썼으면 그 줄을 버린다 */
    /* 전원이 끊기는 순간에는 "확정하지 못했다"고 들은 저장이 저장소의 디스크에는 남아 있을 수 있다. 그 사이에 이 파일에서는 그 줄이 지워졌거나, 다른 프로그램이 같은 번호로 다른 줄을 적었을 수 있다.
       번호만 견주면 둘이 같아 보인다. 그래서 확정한 줄의 바로 앞 지문(meta tail0)까지 견준다: 거기서 갈라졌으면 파일의 그 줄은 저장소가 확정한 적이 없는 것(아무도 답을 듣지 못함)이므로 버리고, 저장소의 것을 다시 적는다. 어디서 갈라졌는지 모르면 켜지 않는다 */
    const was=store.meta('tail'),was0=store.meta('tail0');let cut=r.bytes;if(was&&r.n&&was!==r.h){if(was===r.h0&&r.last.b>store.seq()&&r.last.a<=store.seq())replay(store,file,{inside:true});else if(was===r.h0&&store.seq()>=r.last.b)cut=r.bytes0;else if(was0&&was0===(r.h0||'-'))cut=r.bytes0;else if(was0&&was0===r.h);else if(r.last.b>store.seq())throw new Error('이어 적던 파일이 저장소보다 앞서 있어요. 다른 저장소의 파일이 아닌지 보세요');else throw new Error('이어 적던 파일에 저장소가 확정한 줄이 없어요. 새 파일 이름으로 이어 적고 백업을 새로 뜨세요')}
    const born=!fs.existsSync(file)||!fs.existsSync(file+'.end');this.fd=fs.openSync(file,'a');if(r.bad||cut!==r.bytes)trimTail(this,cut);/* 강제 종료로 반만 적힌 줄은 저장소에서 다시 가져온다 */if(cut!==r.bytes)r=scan(file);
    this.ef=fs.openSync(file+'.end',fs.constants.O_RDWR|fs.constants.O_CREAT);if(born){/* 새 파일의 이름도 디스크까지: 전기가 끊겨도 파일이 통째로 없어지지 않게 */const h=fs.openSync(P.dirname(P.resolve(file)),'r');try{fs.fsyncSync(h)}catch(e){}finally{fs.closeSync(h)}}/* 같은 디스크면 디스크 하나의 고장으로 둘 다 잃는다 */const f=store.file();{const q=fs.fstatSync(this.fd);this.no=q.ino;this.dev=q.dev}this.rd=fs.openSync(file,'r')/* 다시 읽어 확인하는 자리 */;this.near=f?shared(f,file):true;this.same=this.near===true;
    this.h=r.h;this.at=r.n?r.last.b:-1;this.t=r.n?r.last.t:0;this.size=r.bytes;if(this.at>store.seq())throw new Error('이어 적던 파일이 저장소보다 앞서 있어요. 다른 저장소의 파일이 아닌지 보세요');if(this.at!==store.seq()){this.gather();r={h0:this.old.h}}else this.sign();store.meta('tail',need?this.h:null);store.meta('tail0',need?r.h0||'-':null);store.meta('tailfile',need?this.f:null)}
  /* 끝 표시를 고쳐 쓴다. 디스크까지 내리지는 않는다: 전기가 끊기면 실제보다 앞의 것을 가리킬 수 있고, 뒤를 가리키는 일은 없다 */
  sign(n){const b=this.mark=Buffer.from(JSON.stringify({v:2,d:this.d,b:this.at,h:this.h,s:this.need?1:0,...(n?{n}:{})}).padEnd(223)+'\n');fs.writeSync(this.ef,b,0,b.length,0)}
  /* 한 묶음을 적는다. L: 줄들을 하나씩 (두 줄이 넘으면 p, P를 붙인다). 하나라도 적지 못하면 묶음의 처음으로 되돌린다 */
  group(L,a,b,t){this.mend();const o0={h:this.h,size:this.size,at:this.at,t:this.t},base={d:this.d,a,b,t};if(this.need)base.s=1;let h=this.h,size=this.size,k=0;
    let lo=0,ph='';const line=(o,z)=>{lo=size;ph=h;const s=JSON.stringify(Object.assign({},base,o)),m=mark(h,s),B=Buffer.from(s+'\t'+m+'\n');if(z)this.sign([b,m]);let i=0;while(i<B.length)i+=fs.writeSync(this.fd,B,i);h=m;size+=B.length};
    try{let q=null;for(const o of L){if(q)line(Object.assign({p:++k},q));q=o}line(Object.assign(k?{P:k+1}:{},q),true);if(this.sync)fs.fdatasyncSync(this.fd)}catch(e){this.torn=o0;try{this.mend()}catch(x){}throw e}
    this.old=o0;this.h=h;this.size=size;this.at=b;this.t=t;this.n++;this.seen={lo,ph};this.sign()}
  /* 적다가 실패한 자리를 되돌린다. 되돌리지 못했으면 되돌릴 수 있을 때까지 아무것도 더 적지 않는다 */
  mend(){const o=this.torn;if(!o)return;trimTail(this,o.size);Object.assign(this,{h:o.h,size:o.size,at:o.at,t:o.t,torn:null,seen:null})}
  /* 확정한 마지막 줄을 파일에서 다시 읽는다. '' 성함. 크기와 이름이 그대로여도 내용이 바뀐 것을 찾는다.  */
  sound(){if(!this.size)return'';if(!this.seen){/* 바로 앞줄의 끝을 뒤에서부터 찾는다 */let lo=this.size-1,b=Buffer.alloc(65536);for(let e;lo>0;lo=e){e=Math.max(0,lo-b.length);const k=fs.readSync(this.rd,b,0,lo-e,e),q=b.subarray(0,k).lastIndexOf(10);if(q>=0){lo=e+q+1;break}}const q=Buffer.alloc(24);if(lo>25)fs.readSync(this.rd,q,0,24,lo-25);this.seen={lo,ph:lo?q.toString('latin1'):''}}
    const{lo,ph}=this.seen,b=Buffer.alloc(this.size-lo);let i=0,k;while(i<b.length&&(k=fs.readSync(this.rd,b,i,b.length-i,lo+i))>0)i+=k;if(i<b.length||b[i-1]!==10)return'확정한 마지막 줄의 끝이 달라요';const t=b.lastIndexOf(9);return t>=0&&b.toString('latin1',t+1,i-1)===this.h&&mark(ph,b.subarray(0,t))===this.h?'':'확정한 마지막 줄이 적은 때와 달라요'}
  /* 끝 표시가 확정한 줄을 가리키는가. ahead: 확정하지 못하고 꺼진 다른 프로그램의 줄이 뒤에 더 있음 (끝 표시도 그 줄을 가리킬 수 있다) */
  signed(ahead){const b=Buffer.alloc(224);let k=0;try{k=fs.readSync(this.ef,b,0,224,0)}catch(e){return e.message}try{if(fs.statSync(this.f+'.end',{bigint:true}).ino!==fs.fstatSync(this.ef,{bigint:true}).ino)return'끝 표시(.end)가 다른 파일로 바뀌었어요'}catch(e){return'끝 표시(.end)가 없어졌어요'}let e;try{e=JSON.parse(b.toString('utf8',0,k))}catch(x){return'끝 표시(.end)가 깨졌어요'}const w=!e||typeof e!=='object'?'모양이 다름':odd(e,this.d);if(w)return'끝 표시(.end)가 이 파일의 것이 아니에요: '+w;
    return e.b===this.at&&e.h===this.h||ahead&&e.b>this.at||e.n&&e.n[0]===this.at&&e.n[1]===this.h?'':'끝 표시(.end)가 확정한 줄과 달라요'}
  /* 배경 점검: 부를 때마다 조금씩(size) 처음부터 확정한 끝까지 읽어 줄마다 지문을 다시 셈하고, 끝나면 처음부터 다시 한다. 돌려주는 것: 까닭 ('' 성함). 한 번 상한 것을 찾으면 그 뒤로는 저장하지 않는다 */
  sweep(size=1<<18){if(this.rot||!this.size||this.torn/* 확정하지 못한 것을 아직 지우지 못함 */)return this.rot||'';let w=this.sw;if(!w||w.pos>=w.end||w.end>this.size)w=this.sw={pos:0,end:this.size,h:'',want:this.h,rest:[]};const b=Buffer.alloc(Math.min(size,w.end-w.pos));let k;try{k=fs.readSync(this.rd,b,0,b.length,w.pos)}catch(e){return this.rot='읽지 못함: '+e.message}if(k<=0)return this.rot='파일이 짧아졌어요';w.pos+=k;let i=0,e;const c=b.subarray(0,k);
    while((e=c.indexOf(10,i))>=0){const l=Buffer.concat([...w.rest,c.subarray(i,e)]),t=l.lastIndexOf(9),h=t<0?'':mark(w.h,l.subarray(0,t));w.rest=[];i=e+1;if(!h||l.toString('latin1',t+1)!==h)return this.rot='앞에 적은 줄이 적은 때와 달라요';w.h=h}if(i<k)w.rest.push(Buffer.from(c.subarray(i)));if(w.pos>=w.end){if(w.h!==w.want||w.rest.length)return this.rot='확정한 끝과 맞지 않아요';this.swept=(this.swept||0)+1}return''}
  /* 저장소의 쓰기 잠금 안에서, 적기 전에: 다른 프로그램이 그 사이에 함께 적은 줄을 따라가고, 확정하지 못한 채 남은 것을 지운다. 파일이 바뀌어 확정한 줄이 없으면 오류(저장하지 않음) */
  pull(){if(this.rot)throw new Error('이어 적은 파일이 상했어요. 새 파일로 바꾸고 백업을 새로 떠야 해요: '+this.rot);const o=this.torn,mine=!!o;if(o){Object.assign(this,{h:o.h,size:o.size,at:o.at,t:o.t,torn:null,seen:null});this.old=null}const m=this.s.meta('tail');try{if(m!==this.h){let hit=false;const r=scan(this.f,(q,h)=>!(hit=h===m&&!q.p),1<<20,this.size?{d:this.d,b:this.at,h:this.h,bytes:this.size}:null);if(!hit)throw new Error('이어 적는 파일에 저장소가 확정한 줄이 없어요'+(r.bad?': '+r.bad:''));this.h=r.h;this.size=r.bytes;this.at=r.last.b;this.t=r.last.t;this.old=null;this.seen=null}
      const w=fs.statSync(this.f),z=w.size;if(w.ino!==this.no||w.dev!==this.dev)throw new Error('이어 적는 파일이 다른 파일로 바뀌었어요');if(z<this.size)throw new Error('이어 적는 파일이 짧아졌어요');const bad=this.sound()||(mine?'':this.signed(z>this.size));if(bad)throw new Error('이어 적은 파일의 내용이 상했어요: '+bad);if(z>this.size){/* 확정하지 못하고 꺼진 것의 기준부터 되돌리고 지운다 */LINE.mark(this.s,this.at,this.h,{back:true});trimTail(this,this.size)}}catch(e){if(o)this.torn={h:this.h,size:this.size,at:this.at,t:this.t};throw e}}
  /* 확정하는 거래 안에 이 줄의 지문과 그 앞줄까지의 지문을 함께 적는다 */
  keep(){this.s.meta('tail',this.h);this.s.meta('tail0',this.old.h||'-')}
  put({a,b,t,...o}){this.group([o],a,b,t)}
  /* 저장소에는 있는데 여기 없는 것을 한 묶음으로. 읽는 동안 다른 프로그램(장부 접기)이 적어도 한 순간의 모습만 담는다.
     그 사이에 만들고 지운 캐릭터는 어디에도 살아 있지 않으므로 번호 명부(x.r)로 나른다 */
  catch(){const d=this.s.db;d.exec('BEGIN');try{this.gather()}finally{d.exec('COMMIT')}}
  gather(){this.group(this.pack(this.at),this.at,this.s.seq(),Date.now())}
  /* 밀린 것을 조금씩 (한 줄에 PART개, 또는 4MB쯤까지): 몇백만 줄이 밀려도 한꺼번에 메모리에 올리지 않는다. 지운 것이 가장 먼저 온다 */
  *pack(from){const d=this.s.db,x=d.prepare("SELECT DISTINCT uid,slot FROM ledger l WHERE n>? AND kind='del' AND NOT EXISTS(SELECT 1 FROM chars c WHERE c.uid=l.uid AND c.slot=l.slot)").all(from).map(r=>[r.uid,r.slot]);yield{c:[],l:[],u:[],x:{d:[],l:[],x}};
    const part=function*(it,f,wrap){let b=[],z=0;for(const r of it){const v=f(r);b.push(v[0]);z+=v[1];if(b.length>=PART||z>=BIG){yield wrap(b);b=[];z=0}}if(b.length)yield wrap(b)};
    let low=null;for(const r of d.prepare('SELECT id,n FROM ledger ORDER BY id DESC').iterate()){if(r.n<=from)break;low=r.id}
    if(low!=null)yield*part(d.prepare('SELECT * FROM ledger WHERE id>=? AND n>? ORDER BY id').iterate(low,from),r=>[[r.id,r.t,r.uid,r.slot,r.kind,r.v],r.v.length],l=>({c:[],l}));
    if(this.s.tr)for(const x of this.s.tr.late(from,PART))yield{c:[],l:[],x};
    yield*part(d.prepare('SELECT uid,slot,data,t FROM chars WHERE n>?').iterate(from),r=>[[r.uid,r.slot,JSON.parse(r.data),r.t],r.data.length],c=>({c,l:[]}));
    yield*part(d.prepare('SELECT * FROM accounts WHERE n>?').iterate(from),r=>[[r.uid,b64(r.salt),b64(r.hash),r.made],200],u=>({c:[],l:[],u}));
    /* 땅의 물건은 언제나 통째로: 무엇이 사라졌는지는 저장소에 남아 있지 않다 */const g=this.s.ground();if(g.a.length||g.hi||Object.keys(g.b).length)yield{c:[],l:[],x:{d:[],l:[],g:Object.assign(g,{w:1})}}}
  /* 함께 적기: 저장소의 거래 안에서, 확정하기 바로 앞에 부른다. 실패하면 오류(tail:true)이고 저장소도 되돌린다 */
  first(b,t,c,l,u,x){try{if(Date.now()<this.wait)throw new Error(this.last||'기다리는 중');this.pull();if(this.at!==b-1)this.gather();/* 밀린 것과 이번 것을 한 묶음으로 (이번 것도 이미 이 거래 안에 적혀 있다) */else this.put({a:b-1,b,t,c,l,u,x});this.wait=this.off=0;this.last='';this.keep()}
    catch(e){if(Date.now()>=this.wait){this.off=Math.min(1000,this.off*2||100);this.wait=Date.now()+this.off;this.last=this.last||e.message;if(!this.err++)console.error('이어 적기',e.message)}const q=new Error('이어 적지 못해 저장하지 않음: '+e.message);q.code=e.code;q.tail=true;if(this.old&&this.at>=b)this.undo();throw q}}
  /* 저장소가 확정하지 못했다: 방금 적은 것을 되돌린다 */
  undo(){if(!this.old)return;this.torn=this.old;this.old=null;/* 잠금을 이미 놓쳤으면 파일을 만지지 않는다: 다른 프로그램이 적는 중일 수 있다. 다음에 적을 때 잠금 안에서 지운다 */if(!this.s.db.isTransaction)return;try{this.mend();this.sign()}catch(e){this.err++;console.error('이어 적기',e.message)}}
  /* 나중에 적기: 저장이 확정된 바로 뒤에 부른다. 여기 적지 못해도 게임의 저장은 이미 된 것이다: 다음 번에 밀린 것까지 적는다.
     적지 못하면 0.1초에서 5초까지 점점 뜸하게 다시 해 본다: 밀린 것을 모으는 일이 저장할 때마다 되풀이되면 오래 고장 난 동안 게임이 느려진다 */
  add(b,t,c,l,u,x){try{if(this.at>=b)return;if(this.wait&&Date.now()<this.wait)return;/* 따라잡으면서 이미 적었다 */this.mend();if(this.at!==b-1)this.catch();else this.put({a:b-1,b,t,c,l,u,x});this.wait=this.off=0;this.last='';if(this.need)this.keep()}catch(e){this.last=this.last||e.message;this.off=Math.min(5000,this.off*2||100);this.wait=Date.now()+this.off;if(!this.err++)console.error('이어 적기',e.message)}}
  /* 끄기 전에 밀린 것이 있으면 한 번 더 */
  close(){try{if(this.need){const d=this.s.db;let free=null;d.exec('BEGIN IMMEDIATE');try{free=LINE.hold(this.s);this.pull();if(this.at<this.s.seq()){this.gather();this.keep();LINE.mark(this.s,this.at,this.h)}else this.sign();d.exec('COMMIT')}catch(e){try{d.exec('ROLLBACK')}catch(x){}throw e}finally{if(free)free()}}else{this.mend();if(this.at<this.s.seq())this.catch()}}catch(e){console.error('이어 적기',e.message)}for(const k of['fd','ef','rd'])fs.closeSync(this[k])}
}
/* 복원한 저장소에 얹기. 돌려주는 것: n 얹은 묶음 수, at 어디까지인지, t 그때, why 멈춘 까닭, s 마지막 묶음이 함께 적은 것인가, h 거기까지의 지문.
   덜 적힌 묶음은 하나도 얹지 않는다. 중간에 오류가 나면 저장소는 얹기 전 그대로다 */
/* inside: 이미 거래 안이면 그 안에서 */
function replay(store,file,{inside=false,from=null}={}){const d=store.db,me=store.id();let at=store.seq(),n=0,why='',T=0,s=from?from.s||0:0,h=from?from.h:'',b=from?from.b:null,open=false;d.exec(inside?'SAVEPOINT rep':'BEGIN IMMEDIATE');try{const r=scan(file,(o,k)=>{if(o.d!==me){why='이 백업의 저장소에서 이어 적은 파일이 아니에요';return false}if(o.b<=at){/* 백업이 확정한 줄의 다음 줄은 언제나 백업보다 뒤의 것이다 */if(from){why=FORK;return false}if(!o.p){s=o.s||0;h=k;b=o.b}return}if(o.a>at){why='백업과 이어 적은 파일 사이가 비어 있어요';return false}
      if((o.p||o.P)&&!open){d.exec('SAVEPOINT part');open=true}if(replay.stop&&replay.stop===n+1)process.kill(process.pid,'SIGKILL');/* 시험용: 얹는 도중에 꺼짐 */
      for(const[uid,s,h,made]of o.u||[])d.prepare('INSERT OR IGNORE INTO accounts(uid,salt,hash,made,n) VALUES(?,?,?,?,?)').run(uid,Buffer.from(s||'','base64'),Buffer.from(h||'','base64'),made,o.b);for(const[u,s]of o.x&&o.x.x||[])for(const T of['chars','names'])d.prepare(`DELETE FROM ${T} WHERE uid=? AND slot=?`).run(u,s);for(const l of o.l)if(l[4]==='del')d.prepare('DELETE FROM names WHERE uid=? AND slot=?').run(l[2],l[3]);/* 지우고 같은 칸에 다시 만든 캐릭터: 옛 이름을 놓아 준다 */if(o.x&&(o.x.d.length||o.x.l.length||o.x.r&&o.x.r.length)){if(!store.tr)throw new Error('특성 기록이 든 파일이에요. TRAIT=1 로 켜고 되살리세요');store.tr.replay(o.x,o.b)}if(store.tr)for(const l of o.l)if(l[4]==='del')store.tr.dead({uid:l[2],slot:l[3],t:l[1],v:l[5],n:o.b});for(const[uid,slot,data,t]of o.c)store.put(uid,slot,data,t??o.t,o.b);if(o.x&&o.x.g)store.lay(o.x.g);for(const l of o.l)d.prepare('INSERT OR IGNORE INTO ledger(id,t,uid,slot,kind,v,n) VALUES(?,?,?,?,?,?,?)').run(...l,o.b);
      if(o.p)return;if(open){d.exec('RELEASE part');open=false}at=b=o.b;T=o.t;s=o.s||0;h=k;n++;from=null},1<<20,from);if(open)d.exec('ROLLBACK TO part;RELEASE part');why=why||r.bad;
    store.seq(at);d.exec(inside?'RELEASE rep':'COMMIT')}catch(e){d.exec(inside?'ROLLBACK TO rep;RELEASE rep':'ROLLBACK');throw e}return{n,at,t:T,why,s,h,b:b??at}}
const FORK='이 백업과 다른 갈래의 파일이에요: 백업이 확정한 줄의 다음이 이어지지 않아요';
module.exports={Tail,read,scan,find,head,replay,end,odd,disks,shared};
