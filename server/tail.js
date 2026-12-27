'use strict';
/* 이어 적기: 백업과 백업 사이의 일을 잃지 않게, 저장할 때마다 같은 내용을 다른 파일에 한 줄씩 더 적는다 (다른 디스크를 가리키게 한다).
   복원은 마지막 백업 위에 이 줄들을 차례로 얹는다. 줄마다 어디서 어디까지인지와 앞줄까지의 지문이 있어, 빠지거나 바뀐 줄부터는 얹지 않고 어디서 멈췄는지 말한다.
   줄마다 저장소의 표식(d)이 있어 다른 저장소의 파일이나 복원하기 전의 파일은 붙지도 얹히지도 않는다.
   줄: {d:표식, a:이전 번호, b:이 줄의 번호, t, c:[[uid,slot,캐릭터]...], l:[장부 줄...], u:[계정...], h:지문} */
const fs=require('node:fs'),C=require('node:crypto');
const mark=(h,s)=>C.createHash('sha256').update(h).update(s).digest('hex').slice(0,24),b64=x=>x&&Buffer.from(x).toString('base64');
/* 성한 줄까지만 차례로 읽어 줄마다 f(o)를 부른다. 파일이 며칠치로 커져도 한 번에 조금씩만 읽는다. f가 false를 주면 멈춘다.
   n: 성한 줄 수, first와 last: 첫 줄과 마지막 줄의 {d,b,t}, bad: 멈춘 까닭 */
function scan(file,f,size=1<<20){const r={n:0,first:null,last:null,h:'',bytes:0,bad:''};if(!fs.existsSync(file))return r;const fd=fs.openSync(file,'r'),buf=Buffer.alloc(size);let rest=[],len=0,k;
  const line=b=>{const s=b.toString('utf8'),k=s.lastIndexOf('\t');if(k<0||mark(r.h,s.slice(0,k))!==s.slice(k+1)){r.bad=`${r.n+1}번째 줄이 처음과 달라요`;return false}const o=JSON.parse(s.slice(0,k));if(r.n&&o.d!==r.first.d){r.bad=`${r.n+1}번째 줄은 다른 저장소의 것이에요`;return false}if(r.n&&o.a!==r.last.b){r.bad=`${r.n+1}번째 줄 앞이 빠졌어요`;return false}
    const q={d:o.d,b:o.b,t:o.t};r.first=r.first||q;r.last=q;r.n++;r.h=s.slice(k+1);r.bytes+=b.length+1;return!f||f(o)!==false};
  try{while((k=fs.readSync(fd,buf,0,size,null))>0){let i=0,e;const c=buf.subarray(0,k);while((e=c.indexOf(10,i))>=0){const b=rest.length?Buffer.concat([...rest,c.subarray(i,e)]):c.subarray(i,e);rest=[];len=0;i=e+1;if(!line(b))return r}if(i<k){rest.push(Buffer.from(c.subarray(i)));len+=k-i}}if(len)r.bad='쓰다 만 마지막 줄';return r}finally{fs.closeSync(fd)}}
/* 작은 파일을 통째로 (시험용) */
function read(file){const L=[],r=scan(file,o=>{L.push(o)});return{L,h:r.h,bytes:r.bytes,bad:r.bad}}
class Tail{
  /* sync: 줄마다 디스크까지 내려간 것을 확인한다 (전기가 끊겨도 남는다) */
  constructor(store,file,{sync=true}={}){this.s=store;this.sync=sync;this.err=0;this.n=0;this.off=this.next=0;this.d=store.id();const r=scan(file);if(r.n&&r.first.d!==this.d)throw new Error('다른 저장소에서 이어 적던 파일이에요. 새 파일 이름을 쓰세요');if(r.bad&&!/^쓰다/.test(r.bad))throw new Error('이어 적던 파일이 이상해요: '+r.bad);this.fd=fs.openSync(file,'a');if(r.bad)fs.ftruncateSync(this.fd,r.bytes);/* 강제 종료로 반만 적힌 줄은 저장소에서 다시 가져온다 */
    this.h=r.h;this.at=r.n?r.last.b:-1;this.t=r.n?r.last.t:0;this.size=r.bytes;if(this.at>store.seq())throw new Error('이어 적던 파일이 저장소보다 앞서 있어요. 다른 저장소의 파일이 아닌지 보세요');if(this.at!==store.seq())this.catch()}
  put(o){const s=JSON.stringify(Object.assign({d:this.d},o)),h=mark(this.h,s),b=Buffer.from(s+'\t'+h+'\n');try{let k=0;while(k<b.length)k+=fs.writeSync(this.fd,b,k);if(this.sync)fs.fdatasyncSync(this.fd)}catch(e){try{fs.ftruncateSync(this.fd,this.size)}catch(x){}throw e}this.h=h;this.size+=b.length;this.at=o.b;this.t=o.t;this.n++}
  /* 저장소에는 있는데 여기 없는 것을 한 줄로 */
  catch(){const d=this.s.db,q=(s,...a)=>d.prepare(s).all(...a),from=this.at;let o;/* 읽는 동안 다른 프로그램이 적어도 한 순간의 모습으로 */d.exec('BEGIN');try{o={a:from,b:this.s.seq(),t:Date.now(),c:q('SELECT uid,slot,data,t FROM chars WHERE n>?',from).map(r=>[r.uid,r.slot,JSON.parse(r.data),r.t]),l:q('SELECT * FROM ledger WHERE n>?',from).map(r=>[r.id,r.t,r.uid,r.slot,r.kind,r.v]),u:q('SELECT * FROM accounts WHERE n>?',from).map(r=>[r.uid,b64(r.salt),b64(r.hash),r.made])}}finally{d.exec('COMMIT')}this.put(o)}
  /* 저장이 확정된 바로 뒤에 부른다. 여기 적지 못해도 게임의 저장은 이미 된 것이다: 다음 번에 밀린 것까지 적는다 */
  /* 적지 못하는 동안에는 0.1초에서 5초까지 점점 뜸하게 다시 해 본다: 저장할 때마다 밀린 것을 처음부터 모으면 고장이 길수록 게임이 느려진다 */
  add(b,t,c,l,u){if(this.off&&Date.now()<this.next)return;try{if(this.at!==b-1)this.catch();else this.put({a:b-1,b,t,c,l,u});this.off=0}catch(e){this.off=Math.min(5000,this.off*2||100);this.next=Date.now()+this.off;if(!this.err++)console.error('이어 적기',e.message)}}
  close(){try{if(this.at!==this.s.seq())this.catch()}catch(e){console.error('이어 적기: 마지막 것을 적지 못함',e.message)}fs.closeSync(this.fd)}
}
/* 복원한 저장소에 얹기. 돌려주는 것: 얹은 줄 수, 어디까지인지, 멈춘 까닭 */
function replay(store,file){const d=store.db,me=store.id();let at=store.seq(),n=0,why='',T=0;d.exec('BEGIN IMMEDIATE');try{const r=scan(file,o=>{if(o.d!==me){why='이 백업의 저장소에서 이어 적은 파일이 아니에요';return false}if(o.b<=at)return;if(o.a>at){why='백업과 이어 적은 파일 사이가 비어 있어요';return false}
      for(const[uid,s,h,made]of o.u||[])d.prepare('INSERT OR IGNORE INTO accounts(uid,salt,hash,made,n) VALUES(?,?,?,?,?)').run(uid,Buffer.from(s||'','base64'),Buffer.from(h||'','base64'),made,o.b);for(const[uid,slot,data,t]of o.c)store.put(uid,slot,data,t??o.t,o.b);for(const l of o.l)d.prepare('INSERT OR IGNORE INTO ledger(id,t,uid,slot,kind,v,n) VALUES(?,?,?,?,?,?,?)').run(...l,o.b);at=o.b;T=o.t;n++});why=why||r.bad;
    store.seq(at);d.exec('COMMIT')}catch(e){d.exec('ROLLBACK');throw e}return{n,at,t:T,why}}
module.exports={Tail,read,scan,replay};
