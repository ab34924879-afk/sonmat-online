// 대조: 저장본 뭉치 = 옮긴 것 + 떼어 둔 물건 + 그대로 둔 캐릭터 인지 센다. 옮기는 도구의 셈을 믿지 않고 원본 글자에서 따로 센다
// 쓰기: SERVER=... node tally.js 저장본.json 새파일.db 격리.json
const fs=require('fs'),{slotsOf,tok,SV}=require('./move'),audit=require(SV+'/audit.js'),Store=require(SV+'/store.js');
const CN={pot:'hp',pot0:'hp0',pot2:'hp2',pot3:'hp3',mpot:'mp',spot:'spd',spot0:'spd0',bpot:'boost'},CK=['pot','pot0','pot2','pot3','mpot','tp','ret','spot','spot0','bpot','anti','enh','aenh','wsafe','asafe','benh','baenh','jenh','bjenh','jsafe','ticket','aticket'];
const add=(o,k,n)=>{o[k]=(o[k]||0)+n},num=v=>typeof v==='number'&&isFinite(v)?v:0;
const zero=()=>({캐릭터:0,금화:0,'맡긴 금화':0,'가방과 낀 장비':0,'창고 장비':0,경험치:0,'레벨 합':0,직업:{},장비:{},강화:{},소모품:{},'맡긴 소모품':{}});
const eqp=(T,k,store)=>{k=String(k);add(T,store?'창고 장비':'가방과 낀 장비',1);add(T.장비,k,1);add(T.강화,'+'+(k.split('+')[1]||0),1)};
const token=(T,x)=>{const[t,k,n]=x.split(':');if(t==='gold')T['맡긴 금화']+=+k||0;else add(T['맡긴 소모품'],k,+n||0)};
function one(T,s){T.캐릭터++;T.금화+=num(s.gold);T.경험치+=num(s.xp);T['레벨 합']+=num(s.lv);add(T.직업,String(s.cls),1);for(const k of(s.inv&&Array.isArray(s.inv.bag)?s.inv.bag:[]))eqp(T,k);for(const k of Object.values(s.inv&&s.inv.eq||{}))if(k)eqp(T,k);for(const x of Array.isArray(s.store)?s.store:[])tok(x)?token(T,x):eqp(T,x,true);for(const k of CK)if(num(s[k]))add(T.소모품,CN[k]||k,s[k])}
function srv(T,d){T.캐릭터++;T.금화+=d.gold;T['맡긴 금화']+=d.bank;T.경험치+=d.xp;T['레벨 합']+=d.lv;add(T.직업,d.cls,1);for(const k of d.bag)eqp(T,k);for(const k of Object.values(d.eq))if(k)eqp(T,k);for(const k of d.store)eqp(T,k,true);for(const k in d.cons)if(d.cons[k])add(T.소모품,k,d.cons[k]);for(const k in d.sc)add(T['맡긴 소모품'],k,d.sc[k])}
const flat=T=>{const o={};for(const k in T)if(typeof T[k]==='object')for(const q in T[k]){if(T[k][q])o[k+' '+q]=T[k][q]}else o[k]=T[k];return o};
function tally(docs,db,q){const A=zero(),B=zero();for(const d of docs){const S=slotsOf(d.data);for(const s of S||[])if(s)one(A,s)}const st=new Store(db),rows=st.db.prepare('SELECT data FROM chars').all();for(const r of rows)srv(B,JSON.parse(r.data));const moved=flat(B);
 for(const x of q.apart)tok(x.k)?token(B,x.k):eqp(B,x.k,x.where==='창고');for(const h of q.held)for(const s of h.slot===undefined?slotsOf(h.raw)||[]:[JSON.parse(h.raw)])if(s)one(B,s);
 const a=flat(A),b=flat(B),bad=[];for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if((a[k]||0)!==(b[k]||0))bad.push(`${k}: 원본 ${a[k]||0}, 합 ${b[k]||0}`);const au=audit.all(st).filter(x=>x.bad.length),ids=st.db.prepare('SELECT COUNT(*) n,COUNT(DISTINCT uid||slot) m FROM chars').get();st.close();return{bad,a,moved,kinds:Object.keys(a).length,audit:au.length,rows:ids.n,same:ids.n===ids.m}}
module.exports={tally};
if(require.main===module){const[,,src,db,out]=process.argv,q=JSON.parse(fs.readFileSync(out)),r=tally(JSON.parse(fs.readFileSync(src)),db,q);for(const k of['캐릭터','금화','맡긴 금화','가방과 낀 장비','창고 장비','경험치','레벨 합'])console.log(k.padEnd(9),'원본',r.a[k],'| 옮긴 것',r.moved[k]);console.log(`견준 항목 ${r.kinds}가지, 어긋남 ${r.bad.length}, 장부와 어긋난 캐릭터 ${r.audit}`);if(r.bad.length)console.log(r.bad.slice(0,20).join('\n'));process.exit(r.bad.length||r.audit?1:0)}
