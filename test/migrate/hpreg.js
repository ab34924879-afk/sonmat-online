// HP 등록부: 이전할 때 확정한 HP를 캐릭터마다 적어 두고, 저장본에 HP가 없을 때 그 값을 다시 쓴다
// 도구가 채운 값(by 자동)뿐 아니라 기존 게임이 저장본에 적어 온 값(by 게임)도 확정값으로 적는다. 바뀌면 앞의 값은 hist에 남는다
// 씨앗은 등록부를 만들 때 한 번만 뽑는 비밀 값(salt)과 계정, 칸, 이름, 고유 ID로 정한다. 내려받은 묶음의 내용, 순서, 날짜는 쓰지 않는다
// 여러 작업이 함께 써도 앞선 기록을 잃지 않는다: 쓸 때마다 판 번호(rev)가 하나 오르고, 내가 읽은 뒤에 남이 썼으면 쓰지 않고 멈춘다
// 등록부는 저장소와 따로 백업한다. 잃어버리면 새로 만들지 않고 멈춘다: 새로 만들면 HP가 달라지기 때문이다
// 쓰기: node hpreg.js new 등록부.json   (있는 파일은 덮어쓰지 않는다)
const fs=require('fs'),C=require('crypto'),S=require('./safe'),{sha}=S,J=JSON.stringify,NM='HP 등록부';
const make=()=>({v:2,id:C.randomBytes(8).toString('hex'),rev:0,made:new Date().toISOString(),salt:C.randomBytes(32).toString('hex'),rows:[]});
const key=x=>J([x.uid,x.slot,x.nm,x.mid||'',x.gone||0]);
/* 5차까지의 등록부(v1)는 그대로 읽어 새 모양으로 바꾼다. 확정한 값은 바뀌지 않는다 */
const up=r=>r&&r.v===1?{v:2,id:sha(r.salt||'').slice(0,16),rev:0,made:r.made,salt:r.salt,rows:(r.rows||[]).map(x=>({...x,mid:'',rs:x.slot,by:'자동',at:null,hist:[]}))}:r;
function check(r){if(!r||r.v!==2||!/^[0-9a-f]{64}$/.test(r.salt||'')||!/^[0-9a-f]{16}$/.test(r.id||'')||!Number.isSafeInteger(r.rev)||!Array.isArray(r.rows))throw new Error('HP 등록부의 모양이 이상함');const K=new Set();for(const x of r.rows){const k=key(x);if(K.has(k)||!Array.isArray(x.hpA)||x.hpA.length!==x.lv-1||x.hpA.some(v=>!Number.isInteger(v)||v<1||v>39))throw new Error('HP 등록부의 줄이 이상함: '+k);K.add(k)}return r}
function read(file){if(!fs.existsSync(file))throw new Error('HP 등록부가 없음: '+file+' (처음이면 node hpreg.js new 로 만든다. 잃어버렸으면 백업을 되살린다)');return check(up(S.get(file,NM)))}
/* 읽은 판(rev) 그대로일 때만 쓴다. 돌려주는 것: 새 판 */
function write(file,r,{fresh=false}={}){return S.lock(file,()=>{if(fresh){if(fs.existsSync(file))throw new Error('이미 있는 등록부는 덮어쓰지 않음: '+file);check(r);S.put(file,r,NM);return r}
  const now=read(file);if(now.id!==r.id)throw new Error('다른 HP 등록부임: 쓰지 않음');if(now.rev!==r.rev)throw new Error(`HP 등록부의 판이 다름: 읽은 것 ${r.rev}, 지금 ${now.rev}. 그 사이에 다른 작업이 적었으므로 쓰지 않음`);const n={...r,rev:r.rev+1};check(n);S.put(file,n,NM);return n})}
/* 읽고 고쳐 쓰는 일을 한 번에: 여러 작업이 함께 해도 차례대로 된다 */
const update=(file,fn)=>S.lock(file,()=>{const r=read(file),n=fn(r);return n&&J(n)!==J(r)?write(file,n):r});
const seed=(r,uid,slot,nm,mid)=>C.createHmac('sha256',r.salt).update(J(['hp',uid,slot,nm,...(mid?[mid]:[])])).digest('hex').slice(0,32);
const by=new WeakMap(),rowsOf=(r,uid)=>{let m=by.get(r.rows);if(!m){m=new Map();for(const x of r.rows)if(!x.gone)m.set(x.uid,[...(m.get(x.uid)||[]),x]);by.set(r.rows,m)}return m.get(uid)||[]};
/* 이 캐릭터의 확정 기록을 찾는다. here: 지금 저장의 세 칸. who: {mid 무기 숙련의 고유 ID, gone 지운 캐릭터들의 고유 ID, del 지운 캐릭터들의 [이름, 지운 때]}
   고유 ID가 같으면 칸이나 이름이 달라도 같은 캐릭터다. ID가 다르거나 이미 지운 캐릭터의 것이면, 이름과 칸이 같아도 다른 캐릭터다
   ID로 가릴 수 없으면 {unsure:까닭}을 돌려준다 */
function find(r,uid,slot,nm,here,who={}){const{mid='',gone=new Set(),del=[]}=who,all=rowsOf(r,uid);if(mid){const m=all.find(x=>x.mid===mid);if(m)return m}
 const L=all.filter(x=>x.nm===nm&&!gone.has(x.mid)&&!(mid&&x.mid)&&!(!x.mid&&x.at!=null&&del.some(([n,end])=>n===nm&&end>x.at))),a=L.find(x=>x.slot===slot);let got=a||null;if(!a){/* 같은 칸에 없으면 다른 칸으로 되살린 같은 캐릭터인지: 이름이 같은 기록이 하나뿐이고 원래 칸에는 그 이름이 없을 때만 */const b=L.filter(x=>!(here[x.slot]&&here[x.slot].nm===nm));got=b.length===1&&here.filter(h=>h&&h.nm===nm).length===1?b[0]:null}
 if(got&&got.mid&&!mid)return{unsure:`확정 기록에는 고유 ID ${got.mid}가 있는데 지금 저장본에서는 확인할 수 없음`,row:got};return got}
module.exports={make,read,write,update,seed,find,sha,key,lock:S.lock};
if(require.main===module){const[,,op,f]=process.argv;if(op!=='new'||!f){console.error('쓰기: node hpreg.js new 등록부.json');process.exit(2)}try{write(f,make(),{fresh:true})}catch(e){console.error(e.message);process.exit(1)}console.log('새 HP 등록부를 만듦: '+f+' (저장소와 다른 곳에 백업하세요)')}
