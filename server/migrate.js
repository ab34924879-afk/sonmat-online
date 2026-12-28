'use strict';
/* 저장본 옮기기 연습: 게임의 저장본 한 칸(복사본)을 서버 캐릭터로 바꾸고, 다시 저장본 모양으로 되돌려 앞뒤를 견준다.
   읽은 것은 고치지 않는다. 하나라도 다르거나 모르는 것이 있으면 옮기지 않고 까닭만 돌려준다: 버리거나 고쳐서 맞추지 않는다.
   정식 저장 데이터(Firebase)에는 닿는 코드가 없다. 정식으로 옮기는 일은 운영자 승인 뒤에 따로 한다.
   쓰기: node server/migrate.js 저장본복사.json   (결과만 보여 주고 아무것도 적지 않는다) */
const Char=require('./char'),T=require('./gen/char');
/* 저장본의 이름 : 서버의 이름 */
const CONS={pot:'hp',pot0:'hp0',pot2:'hp2',pot3:'hp3',mpot:'mp',tp:'tp',ret:'ret',spot:'spd',spot0:'spd0',bpot:'boost',anti:'anti',enh:'enh',aenh:'aenh',wsafe:'wsafe',asafe:'asafe',benh:'benh',baenh:'baenh',jenh:'jenh',bjenh:'bjenh',jsafe:'jsafe',ticket:'ticket',aticket:'aticket'};
/* 서버가 아직 쓰지 않지만 버리지 않고 그대로 들고 있는 것 */
const KEEP=['cd','hot','tsk','hotV2','tut','grad','lost','buffs','hpP','wv','hp','mp','potTip','gradP','bmk'];
const KNOWN=new Set([...Object.keys(CONS),...KEEP,'learn','lv','xp','gold','store','gender','nm','cls','clsLv','hpA','hpF','inv','pos','v','slots']);
const nat=v=>Number.isSafeInteger(v)&&v>=0,copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v)),IT=k=>Char.IT(k),okItem=k=>typeof k==='string'&&/^\w+(\+[1-9])?$/.test(k)&&!!IT(k);
/* 여기서 받는 xp는 서버 표의 정수다. 게임이 적은 저장본을 그대로 줄 때는 migrate.save()로 먼저 바꾼다. 저장본의 xp는 예전 표의 단위이고 소수일 수 있다 (게임의 GROW.load). 반올림으로 다음 레벨에 닿지는 않게 */
const xpOf=s=>{if(!(typeof s.xp==='number'&&s.xp>=0&&isFinite(s.xp)))return s.xp;const v=T.GROW.load(s.lv,s.xp),n=T.XPN[s.lv];return v===n&&v/T.GROW.rate(s.lv)>s.xp?n-1:v};
/* 저장본 → {d, why:[]}. why가 있으면 d는 쓰지 않는다 */
function from(s0,seed){const s=copy(s0),why=[],no=w=>why.push(w);if(!s||typeof s!=='object')return{d:null,why:['저장본이 아님']};
  for(const k in s)if(!KNOWN.has(k))no('모르는 칸: '+k);if(!Number.isInteger(s.lv)||s.lv<1||s.lv>T.MAXLV)no('레벨 '+s.lv);if(!nat(s.xp)||s.xp>=(T.XPN[s.lv]??Infinity)&&s.lv<T.MAXLV)no('경험치 '+s.xp);if(!nat(s.gold)||s.gold>Char.LIMIT.GOLD_MAX)no('금화 '+s.gold);
  if(s.cls!=='squire'&&!Object.prototype.hasOwnProperty.call(T.AUTO,s.cls))no('직업 '+s.cls);if(typeof s.nm!=='string'||s.nm.length>12)no('이름');const hpA=Array.isArray(s.hpA)?s.hpA:[];if(hpA.length!==s.lv-1||hpA.some(v=>!(v>0&&v<40)))no(`HP 성장 기록 ${hpA.length}개 (레벨 ${s.lv})`);if(Array.isArray(s.hpP)&&s.hpP.length)no('아직 정해지지 않은 HP 성장');
  if(!Array.isArray(s.learn)||s.learn.some(k=>typeof k!=='string'))no('배운 스킬');const inv=s.inv||{},bag=Array.isArray(inv.bag)?inv.bag:[],eq={};if(!Array.isArray(inv.bag))no('가방');/* 30칸은 새로 넣을 때의 한도다. 전직과 양손 무기로 넘친 장비는 그대로 옮긴다 (빌드 625) */if(bag.length>T.BAG_MAX+10)no('가방 칸 넘침 '+bag.length);for(const k of bag)if(!okItem(k))no('모르는 가방 물건: '+k);for(const k in inv)if(k!=='bag'&&k!=='eq')no('모르는 가방 칸: '+k);
  for(const z in inv.eq||{}){const k=inv.eq[z];if(!k)continue;if(!Char.SLOTS.includes(z)||!okItem(k)||IT(k).slot!==z.replace(/\d$/,''))no(`낀 장비 ${z}: ${k}`);else eq[z]=k}
  const cons={},sc={},store=[];let bank=0;for(const k in CONS){const n=s[k]??0;if(!nat(n)||n>Char.LIMIT.CONS_MAX)no(`${k} ${n}`);else if(n)cons[CONS[k]]=n}
  for(const x of Array.isArray(s.store)?s.store:[]){if(typeof x!=='string'){no('창고의 이상한 것');continue}if(x.startsWith('gold:')){const n=+x.slice(5);if(bank||!nat(n)||n>Char.LIMIT.GOLD_MAX)no('맡긴 금화 '+x);else bank=n}else if(x.startsWith('cons:')){const[,k,n,z]=x.split(':');if(z!==undefined||!Char.BAGLESS.has(k)||!nat(+n)||!+n||+n>Char.LIMIT.CONS_MAX||sc[k])no('맡긴 소모품 '+x);else sc[k]=+n}else if(!okItem(x))no('모르는 창고 물건: '+x);else store.push(x)}if(store.length>T.STORE_MAX)no('창고 칸 넘침 '+store.length);
  const old={};for(const k of KEEP)if(s[k]!==undefined)old[k]=s[k];const p=s.pos,d={v:1,nm:s.nm,gender:s.gender==='f'?'f':'m',cls:s.cls,clsLv:s.clsLv||0,lv:s.lv,xp:s.xp,seed:seed||require('node:crypto').randomBytes(8).toString('hex'),hpA,hpF:s.hpF>=1?s.hpF:s.lv,learn:s.learn,gold:s.gold,bag,eq,cons,store,bank,sc,bmk:s.bmk,grad:s.grad?1:0,pos:p&&isFinite(p.x)&&isFinite(p.y)?{x:p.x,y:p.y,lay:0}:null,old};
  return{d:why.length?null:new Char('',0,d).d,why}}
/* 서버 캐릭터 → 저장본에서 견줄 것 */
const box=d=>{const o={nm:d.nm,gender:d.gender,cls:d.cls,clsLv:d.clsLv,lv:d.lv,xp:d.xp,hpA:d.hpA,hpF:d.hpF,learn:d.learn,gold:d.gold,bag:d.bag,eq:d.eq,store:d.store,bank:d.bank};for(const k in CONS)o[k]=d.cons[CONS[k]]||0;for(const k in d.sc)o['cons:'+k]=d.sc[k];return o};
const save=s=>{const S=Array.isArray(s.store)?s.store:[],o={nm:s.nm,gender:s.gender==='f'?'f':'m',cls:s.cls,clsLv:s.clsLv||0,lv:s.lv,xp:s.xp,hpA:s.hpA||[],hpF:s.hpF>=1?s.hpF:s.lv,learn:s.learn,gold:s.gold,bag:s.inv.bag,eq:Object.fromEntries(Object.entries(s.inv.eq||{}).filter(e=>e[1])),store:S.filter(x=>!/^(gold|cons):/.test(x)),bank:+(S.find(x=>x.startsWith('gold:'))||'gold:0').slice(5)};for(const k in CONS)o[k]=s[k]??0;for(const x of S)if(x.startsWith('cons:')){const[,k,n]=x.split(':');o['cons:'+k]=+n}return o};
/* 앞뒤가 다른 칸의 목록 */
const J=v=>JSON.stringify(v&&typeof v==='object'&&!Array.isArray(v)?Object.entries(v).sort():v);
function diff(s,d){const a=save(s),b=box(d),L=[];for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(J(a[k])!==J(b[k]))L.push([k,a[k],b[k]]);return L}
module.exports=function migrate(s,seed){const t=JSON.stringify(s),r=from(s,seed);if(r.why.length)return r;const D=diff(s,r.d);if(JSON.stringify(s)!==t)r.why.push('원본이 바뀜');for(const[k,a,b]of D)r.why.push(`${k}: ${J(a)} → ${J(b)}`);if(r.why.length)r.d=null;return r};
module.exports.diff=diff;
const unit=module.exports.unit=s=>Object.assign(copy(s),{xp:xpOf(s)});module.exports.save=(s,seed)=>module.exports(unit(s),seed);
if(require.main===module){const f=process.argv[2];if(!f){console.error('쓰기: node server/migrate.js 저장본복사.json');process.exit(2)}const o=JSON.parse(require('node:fs').readFileSync(f,'utf8')),L=Array.isArray(o.slots)?o.slots:[o];let bad=0;L.forEach((s,i)=>{if(!s||!s.lv)return;const r=module.exports.save(s);if(r.d){const n=r.d;console.log(`${i+1}번 칸: 옮길 수 있음. 장비 ${n.bag.length+n.store.length+Object.keys(n.eq).length}개, 금화 ${n.gold}, 맡긴 금화 ${n.bank}`)}else{bad++;console.log(`${i+1}번 칸: 옮기지 않음\n  `+r.why.join('\n  '))}});process.exit(bad?1:0)}
