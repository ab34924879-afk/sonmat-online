'use strict';
/* 서버가 가진 캐릭터 한 명: 레벨, 경험치, HP 성장, 전직, 스킬, 장비, 가방, 금화. 기기는 하고 싶은 일만 말하고 여기서 되는지 정한다.
   표와 식은 게임의 것 그대로다 (gen/char.js, functions/duelstat.js, functions/growth.js) */
const T=require('./gen/char'),GROWTH=require('../functions/growth'),ITEMS=require('../functions/duelstat')({hpA:[]},{eq:{}},()=>false).ITEMS;
const SLOTS=['w','sh','h','a','b','g','u','c','p','s','e','n','r1','r2'],CLS_LV=10,BAGLESS=new Set(['hp0','hp','hp2','hp3','mp','tp','ret','anti','spd0','spd','boost','enh','aenh','wsafe','asafe','jenh','jsafe','benh','baenh','bjenh','aticket','ticket']);
const GOLD_MAX=1e12,CONS_MAX=1e6;/* 넘치면 거래를 하지 않는다 (줄이지 않는다) */
const IT=k=>{if(typeof k!=='string')return null;k=k.split('+')[0];return Object.prototype.hasOwnProperty.call(ITEMS,k)?ITEMS[k]:null};/* constructor 같은 자바스크립트 속 이름은 물건이 아니다 */
const Char=module.exports=class Char{
  constructor(uid,slot,d){this.uid=uid;this.slot=slot;this.d=d;this.log=[];this.dirty=false;this.tb=null/* 무기 특성 (trait.js). 이 캐릭터의 저장(d)에는 적지 않는다. 끈 서버에서는 없다 */;this.name()}
  static fresh({nm='시험',gender='m',cls='squire',lv=1,seed,eq={},bag=[],gold=0,cons={}}={}){const d={v:1,nm:String(nm).slice(0,12),gender:gender==='f'?'f':'m',cls:'squire',clsLv:0,lv:1,xp:0,seed:seed||require('node:crypto').randomBytes(8).toString('hex'),hpA:[],learn:['m:sk40'],gold:Math.max(0,gold|0),bag:[],eq:{},cons:{hp0:30},store:[],bank:0,sc:{},pos:null};
    const c=new Char('',0,d);lv=Math.max(1,Math.min(T.MAXLV,lv|0));while(d.lv<lv){c.levelUp();if(d.lv===CLS_LV&&cls!=='squire')c.pickCls(cls)}for(const k of bag)if(IT(k)&&d.bag.length<T.BAG_MAX)d.bag.push(k);for(const s in eq)if(IT(eq[s])&&IT(eq[s]).slot===s.replace(/\d$/,''))d.eq[s]=eq[s];for(const k in cons)if(BAGLESS.has(k))d.cons[k]=cons[k]|0;c.name();return d}
  /* 새 캐릭터 만들기: 기기에게서는 이름과 성별만 듣는다. 나머지는 모두 게임의 처음 값. 안 되는 이름이면 까닭(글자) */
  static born(q){const o=q&&typeof q==='object'?q:{},r=require('./names')(o.nm);return r.why||Char.fresh({nm:r.nm,gender:o.g==='f'?'f':'m',gold:T.BORN.gold,eq:T.BORN.eq,cons:T.BORN.cons})}
  /* 장비마다 번호 하나. 물건 이름의 목록(bag, store, eq)은 게임과 같은 모양 그대로 두고 번호는 같은 순서의 목록(bid, sid, eid)에 둔다.
     번호는 이 캐릭터 안에서 다시 쓰이지 않고, 끼고 벗고 맡기고 강화해도 따라다닌다. lk: 잠근 번호 */
  name(){const d=this.d;d.idn=d.idn||0;d.store=d.store||[];d.bank=d.bank||0;d.sc=d.sc||{};d.lk=d.lk||{};d.tx=d.tx||[];d.ts=d.ts||0;d.bmk=Char.marks(d.bmk);d.grad=d.grad||0;for(const[a,b]of[['bag','bid'],['store','sid']]){if(!d[b])d[b]=[];while(d[b].length<d[a].length)d[b].push(++d.idn)}d.eid=d.eid||{};for(const s in d.eq)if(d.eq[s]&&!d.eid[s])d.eid[s]=++d.idn}
  put(k,i,store){const d=this.d;(store?d.store:d.bag).push(k);i=i||++d.idn;(store?d.sid:d.bid).push(i);return i}
  take(i,store){const d=this.d;return[(store?d.store:d.bag).splice(i,1)[0],(store?d.sid:d.bid).splice(i,1)[0]]}
  wear(s,k,i){const d=this.d;d.eq[s]=k||null;if(k)d.eid[s]=i||++d.idn;else delete d.eid[s]}
  touch(k,v){this.dirty=true;if(k)this.log.push([k,v])}
  levelUp(){const d=this.d;d.lv++;d.hpA.push(GROWTH.roll(d.seed,this.slot,d.lv,d.cls,d.clsLv));this.grant()}
  grant(){for(const[lv,k]of T.AUTO[this.d.cls]||[])if(this.d.lv>=lv&&!this.d.learn.includes(k))this.d.learn.push(k)}
  gain(n,why){const d=this.d;if(!(n>0)||!Number.isInteger(n))return 0;const l0=d.lv;/* 지금 열린 최고 레벨(39)에서는 다음 레벨 바로 아래까지만 모이고, 그보다 높은 캐릭터는 그대로다 (게임의 xpGain) */const cap=T.LVCAP;if(l0>cap)return 0;if(l0===cap){const x=Math.max(d.xp,Math.min(T.XPN[cap]-1,d.xp+n));if(x===d.xp)return 0;n=x-d.xp}d.xp+=n;while(d.lv<cap&&d.xp>=T.XPN[d.lv]){d.xp-=T.XPN[d.lv];this.levelUp();if(d.lv===cap)d.xp=Math.min(d.xp,T.XPN[cap]-1)}this.touch('xp',Object.assign({n},why));if(d.lv>l0)this.log.push(['lv',d.lv]);return d.lv-l0}
  /* 우두머리 증표. n: 가진 수, w: 마지막으로 받은 8시간 구간 (게임의 저장과 같은 모양), o: 함께 잡으며 쌓인 몫, g: 받은 수를 모두 더한 것 */
  static marks(b){const r={n:{},w:{},o:{},g:{}},f=(a,k,mx)=>{const v=b&&b[a]&&b[a][k];return Number.isInteger(v)&&v>0?Math.min(v,mx):0};for(const k in T.MARK_NEED){r.n[k]=f('n',k,9999);r.w[k]=f('w',k,1e9);const o=b&&b.o&&b.o[k];r.o[k]=Number.isFinite(o)?Math.max(-9,Math.min(9,o)):0;r.g[k]=Math.max(f('g',k,1e9),r.n[k])}return r}
  mark(k,w,why){const b=this.d.bmk;if(!own(T.MARK_NEED,k)||b.w[k]===w)return 0;b.w[k]=w;b.n[k]=Math.min(9999,b.n[k]+1);this.touch('mark',Object.assign({k,w},why));return b.n[k]}
  /* 물건 줍기. 자리가 없으면 false: 땅에 그대로 둔다 */
  room(o){return!(o.k==='item'&&!BAGLESS.has(o.it)&&this.d.bag.length>=T.BAG_MAX)}
  pick(o,why){const d=this.d,add=(k,n)=>{d.cons[k]=(d.cons[k]||0)+n};if(!this.room(o))return false;if(o.k==='gold')d.gold+=o.n;else if(o.k==='item'){if(BAGLESS.has(o.it))add(o.it,1);else o={k:o.k,n:o.n,it:o.it,g:o.g,q:this.put(o.it)}}else if(o.k==='anti')add('anti',o.n);else if(o.k==='mpot')add('mp',o.n);else if(o.k==='spot')add('spd',o.n);else if(o.k==='spot0')add('spd0',o.n);else{const g=o.g??1;add(g===1?'hp':g===0?'hp0':'hp'+g,o.n)}this.touch('pick',Object.assign({k:o.k,n:o.n,it:o.it,g:o.g,q:o.q},why));return true}
  /* 장비: 되면 '', 안 되면 까닭. k는 기기가 본 물건 이름: 가방이 그 사이에 바뀌었으면 하지 않는다 */
  ok(it){const c=this.d.cls;return it.cls2?it.cls2.includes(c):!it.cls||it.cls===c}
  equip(i,k,force){const d=this.d,e=d.eq,it=Number.isInteger(i)?IT(d.bag[i]):null;if(!it||d.bag[i]!==k)return'가방에 없는 물건이에요';if(!SLOTS.includes(it.slot)&&it.slot!=='r')return'낄 수 없는 물건이에요';if(!this.ok(it))return'이 직업이 낄 수 없는 장비예요';let s=it.slot;if(s==='r')s=force==='r1'||force==='r2'?force:!e.r1?'r1':!e.r2?'r2':'r1';
    if(s==='sh'&&e.w&&IT(e.w).hands===2)return'양손 무기를 든 상태에서는 들 수 없어요';if(s==='sh'&&!it.kind&&d.cls==='mage')return'별술사는 방패 대신 수정구나 마법서를 들어요';
    const[,n]=this.take(i),old=e[s],oi=d.eid[s];this.wear(s,k,n);if(old)this.put(old,oi);if(s==='w'&&it.hands===2&&e.sh){this.put(e.sh,d.eid.sh);this.wear('sh')}this.touch('equip',{s,k,id:n});return''}
  unequip(s){const d=this.d,k=SLOTS.includes(s)?d.eq[s]:null;if(!k)return'벗을 것이 없어요';if(d.bag.length>=T.BAG_MAX)return'가방이 가득 찼어요';this.put(k,d.eid[s]);this.wear(s);this.touch('unequip',{s,k});return''}
  pickCls(c){const d=this.d;if(d.cls!=='squire'||d.lv<CLS_LV||typeof c!=='string'||c==='squire'||!Object.prototype.hasOwnProperty.call(T.AUTO,c))return'전직할 수 없어요';d.cls=c;d.clsLv=CLS_LV;for(let L=Math.max(CLS_LV,d.hpF||0)+1;L<=d.lv;L++)d.hpA[L-2]=GROWTH.roll(d.seed,this.slot,L,c,CLS_LV);const w=T.START_W[c];if(w){for(const s of['w','sh'])if(d.eq[s]){this.put(d.eq[s],d.eid[s]);this.wear(s)}this.wear('w',w)}this.grant();this.touch('cls',w?{c,w,id:d.eid.w}:{c});return''}
  study(k){const d=this.d,b=typeof k==='string'&&Object.prototype.hasOwnProperty.call(T.BOOK,k)?T.BOOK[k]:null,i=d.learn.indexOf('bk:'+k);if(!b||i<0||d.learn.includes(k)||b.cls!==d.cls)return'배울 수 없는 스킬북이에요';if(d.lv<b.lv)return`레벨 ${b.lv}부터 배울 수 있어요`;if(b.base&&!d.learn.includes(b.base))return'먼저 배울 스킬이 있어요';d.learn.splice(i,1);d.learn.push(k);this.touch('study',k);return''}
  /* 스킬북과 조각: 게임의 SK40.kill과 같은 확률 */
  books(m,R=Math.random){const d=this.d,has=k=>d.learn.includes(k),L=m.t.lv||1,out=[];if(!has('m:sk40')||m.t.boss||m.tmp)return out;for(const k in T.BOOK){const b=T.BOOK[k];if(L<b.ml||b.cls!==d.cls||has(k)||has('bk:'+k))continue;const pre='bc:'+k+':',i=d.learn.findIndex(s=>s.startsWith(pre)),n=i<0?0:+d.learn[i].slice(pre.length)||0;let got=R()<b.p,made=0;if(!got&&R()<1/b.per){if(n+1>=b.need)got=made=1;else{if(i<0)d.learn.push(pre+1);else d.learn[i]=pre+(n+1);out.push([k,n+1]);this.touch('shard',k)}}if(got){const j=d.learn.findIndex(s=>s.startsWith(pre));if(j>=0)d.learn.splice(j,1);d.learn.push('bk:'+k);out.push([k,0,made?1:0]);this.touch('book',k)}}return out}
  /* ---------- 거래 ----------
     o: {n: 거래 번호, op, ...} 가격과 합계는 듣지 않는다. at: 지금 곁에 있는 상인들 [[종류, 초보용]].
     되면 모두 바꾸고, 하나라도 안 되면 아무것도 바꾸지 않는다. 같은 번호가 다시 오면 다시 하지 않고 지난번 답을 준다.
     s: 순번. 된 거래마다 하나씩 커지고(d.ts) 다음 순번의 요청만 한다: 아무리 늦게 온 옛 요청도, 답을 기억하는 100개보다 오래된 번호도 다시 되지 않는다.
     같은 번호에 내용이 다르면 거절한다 */
  trade(o,at,R=Math.random){const d=this.d,n=o.n;if(typeof n!=='string'||!/^[\w-]{6,40}$/.test(n))return{why:'잘못된 요청이에요'};const h=sig(o),old=d.tx.find(t=>t[0]===n);if(old)return old[2]&&old[2]!==h?{why:'같은 번호로 다른 요청이 왔어요',bad:1}:Object.assign({again:1},old[1]);
    if(o.s!==d.ts+1)return{why:'지난 요청이에요. 가방을 확인하고 다시 해 주세요',old:1};const g0=d.gold,f=typeof o.op==='string'&&Object.prototype.hasOwnProperty.call(OPS,o.op)?OPS[o.op]:null,r=f?f(this,o,at,R):'잘못된 요청이에요';if(typeof r==='string')return{why:r};d.ts++;d.tx.push([n,r,h]);if(d.tx.length>100)d.tx.shift();this.touch(o.op==='mark'?'swap':o.op,Object.assign({n,s:d.ts,g0,g1:d.gold},r));return r}
  /* 답을 못 받은 거래가 됐는지 묻기: 묻기만 하고 하지는 않는다 */
  result(n){const t=this.d.tx.find(t=>t[0]===n);return t?Object.assign({done:1},t[1]):{done:0}}
  /* ---------- 배와 비행선 ----------
     탈 때 표나 뱃삯을 내고 d.voy에 적어 둔다. 건너편에 내리면 쓴 것이 되고, 탄 쪽에 도로 내리면 돌려받는다.
     배 위에서 서버가 꺼지거나 끊겨도 자리는 탄 선착장으로 남으므로, 다시 들어올 때 돌려준다: 표만 없어지거나 두 번 돌려받는 일은 없다 */
  board(line){const d=this.d,[k,n]=[['ticket',1],['aticket',1],['gold',T.FARE]][line];if(d.voy)this.alight(true);if(k==='gold'?d.gold<n:!(d.cons[k]>=n))return k==='gold'?`뱃삯 ${n} 금화가 필요해요`:k==='ticket'?'배표가 있어야 배에 탈 수 있어요':'탑승권이 있어야 비행선에 탈 수 있어요';if(k==='gold')d.gold-=n;else d.cons[k]-=n;d.voy=[k,n];this.touch('board',{k,n});return''}
  alight(back){const d=this.d,v=d.voy;if(!v)return;delete d.voy;const[k,n]=v;if(back){if(k==='gold')d.gold+=n;else d.cons[k]=(d.cons[k]||0)+n}this.touch(back?'unboard':'landed',{k,n})}
  /* 솔빛 섬 졸업 선물: 한 캐릭터에 한 번 */
  graduate(){const d=this.d;if(d.grad)return false;d.grad=1;d.gold+=T.GRAD.gold;for(const k in T.GRAD.cons)d.cons[k]=(d.cons[k]||0)+T.GRAD.cons[k];this.touch('grad',T.GRAD);return true}
  /* 솔빛 섬을 벗어나면 초급 속도 물약은 사라진다 */
  leaveHome(){const d=this.d,n=d.cons.spd0;if(!(n>0))return false;d.cons.spd0=0;this.touch('spd0',{n});return true}
  find(id){const d=this.d;let i=d.bid.indexOf(id);if(i>=0)return{k:d.bag[i],i};for(const s in d.eid)if(d.eid[s]===id)return{k:d.eq[s],s};return null}
  /* 기기에 보여 줄 것 */
  view(){const{nm,gender,cls,clsLv,lv,xp,hpA,learn,gold,bag,eq,cons,store,bank,sc,bid,sid,eid,lk,ts,grad,bmk}=this.d;return Object.assign({bmk:{n:bmk.n,w:bmk.w},grad,nm,gender,cls,clsLv,lv,xp,hpA,learn,gold,bag,eq,cons,store,bank,sc,bid,sid,eid,lk,ts},this.tb?{trait:this.tb.view()}:{})}
  /* 특성 재료: 몬스터 한 마리에 한 번 굴리고, 자격이 있는 한 명만 받는다 (파티 추가 드롭 0%) */
  material(m,R){const k=this.tb?this.tb.material(m,R):'';if(k)this.dirty=true;return k}
  traitHit(dmg,t){return this.tb?this.tb.hit(this.d.eid.w,dmg,t):dmg}
  /* 장부의 첫 줄: 처음 가진 것. 감사(audit.js)가 여기서부터 다시 셈한다 */
  static assets(d){const it={};d.bag.forEach((k,i)=>it[d.bid[i]]=k);d.store.forEach((k,i)=>it[d.sid[i]]=k);for(const s in d.eid)it[d.eid[s]]=d.eq[s];return{gold:d.gold,bank:d.bank,cons:Object.assign({},d.cons),sc:Object.assign({},d.sc),mk:Object.fromEntries(Object.entries(d.bmk.n).filter(e=>e[1])),it}}
};
const sig=o=>require('node:crypto').createHash('sha256').update(JSON.stringify(Object.keys(o).filter(k=>!['t','n','s'].includes(k)).sort().map(k=>[k,o[k]]))).digest('base64').slice(0,16);
const whole=(n,mx)=>Number.isSafeInteger(n)&&n>0&&n<=mx,enh=k=>+(k.split('+')[1]||0),base=k=>k.split('+')[0],own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const sellPrice=k=>Math.max(5,Math.floor((IT(k).price||0)*.4))+enh(k)*25,uniq=(L,mx)=>Array.isArray(L)&&L.length<=mx&&L.every(Number.isInteger)&&new Set(L).size===L.length;
const KIND=it=>it.slot==='w'?'w':['r','n','e'].includes(it.slot)?'j':!it.dmg&&(it.def||it.slot==='s')?'a':null,SCROLL={w:['enh','benh','wsafe'],a:['aenh','baenh','asafe']};
const OPS={
  /* 사기: k 물건, q 개수 */
  buy(c,o,at){const d=c.d,{k,q}=o;if(typeof k!=='string'||!whole(q,999))return'수량이 잘못됐어요';const con=own(T.CPRICE,k);let p=0;if(con){if(k==='ticket'||k==='aticket'?!at.some(([s])=>s===(k==='ticket'?'ferry':'airship')):T.NOSHOP.includes(k)||!at.some(([s])=>(T.SHOPCAT[s]||[]).some(x=>x[0]==='cons')))return'여기서 팔지 않는 물건이에요';p=T.CPRICE[k]}else{const it=own(ITEMS,k)?ITEMS[k]:null;if(!it||!at.some(([s,few])=>(T.SHOPCAT[s]||[]).some(x=>x[0]!=='cons'&&T.stocked(k,it,x[0],few&&(s==='weapon'||s==='armor')))))return'여기서 팔지 않는 물건이에요';p=it.price;if(q>T.BAG_MAX-d.bag.length)return'가방에 빈칸이 모자라요'}
    const g=p*q;if(!(p>0)||g>d.gold)return'금화가 부족해요';if(con&&(d.cons[k]||0)+q>CONS_MAX)return'더 가질 수 없어요';d.gold-=g;const I=[];if(con)d.cons[k]=(d.cons[k]||0)+q;else for(let i=0;i<q;i++)I.push(c.put(k));return con?{k,q,g:-g}:{k,q,g:-g,I}},
  /* 팔기: L 가방 장비의 번호들, hot: 강화한 장비도 팔겠다고 확인함, mark: 특성이 사라지는 것을 확인함 */
  sell(c,o,at){const d=c.d,L=o.L;if(!at.some(([s])=>!['store','skill','hunt'].includes(s)))return'상인이 멀리 있어요';if(!uniq(L,T.BAG_MAX)||!L.length)return'팔 장비를 고르세요';const I=L.map(i=>d.bid.indexOf(i));if(I.some(i=>i<0))return'가방에 없는 물건이에요';if(L.some(i=>d.lk[i]))return'잠근 장비는 팔 수 없어요';const K=I.map(i=>d.bag[i]);if(o.hot!==1&&K.some(k=>enh(k)>0))return'강화한 장비가 들어 있어요';if(o.mark!==1&&c.tb&&L.some(i=>c.tb.has(i)))return'특성을 새긴 무기가 들어 있어요. 팔면 특성도 함께 사라져요';
    const g=K.reduce((a,k)=>a+sellPrice(k),0);if(d.gold+g>GOLD_MAX)return'금화를 더 가질 수 없어요';for(const i of L){const[k]=c.take(d.bid.indexOf(i));if(c.tb)c.tb.gone(i,k,'sell',o.n)}d.gold+=g;return{L:L.map((i,j)=>[i,K[j],sellPrice(K[j])])/* 번호, 이름, 그때 받은 값 */,g}},
  /* 맡기기와 찾기: L 장비 번호들, c 물약과 주문서 {종류: 개수}, g 금화 */
  in:(c,o,at)=>move(c,o,at,false),out:(c,o,at)=>move(c,o,at,true),
  /* 강화: id 장비 번호, bl 축복 주문서, safe 안전 주문서. 확률과 순서는 게임의 enhance()와 같다 */
  enh(c,o,at,R){const d=c.d,q=c.find(o.id);if(!q)return'없는 장비예요';if(d.lk[o.id])return'잠긴 장비예요. 강화하려면 먼저 잠금을 풀어 주세요';const t=KIND(IT(q.k)),S=SCROLL[t],bl=o.bl===1,safe=o.safe===1;if(t==='j')return'장신구는 당분간 강화할 수 없어요';if(!S)return'강화할 수 없는 장비예요';const e=enh(q.k),use=S[bl?1:0];const top=T.ENH_CAP[t];/* 넘는 장비는 수치를 그대로 두고 더 올리지만 않는다 */if(e>=top)return`지금은 +${top}까지 강화할 수 있어요. 장비의 수치는 그대로예요`;if(!(d.cons[use]>0))return'강화 주문서가 없어요';if(safe&&!(d.cons[S[2]]>0))return'안전 주문서가 없어요';
    d.cons[use]--;const n=bl?1+Math.floor(R()*3):1;let cur=e,r='up',roll;for(let i=0;i<n&&cur<top;i++){const z=R();if(z<T.ENH_RATE[cur]){cur++;continue}if(safe){d.cons[S[2]]--;r='safe'}else{r='boom';roll=[z,T.ENH_RATE[cur]]/* 나온 수와 그때의 확률: 정상으로 실패한 것인지 뒤에 장부만으로 가릴 수 있게 */}break}
    const k=cur?base(q.k)+'+'+cur:q.k;if(r==='boom'){if(q.s)c.wear(q.s);else c.take(q.i);delete d.lk[o.id];if(c.tb)c.tb.gone(o.id,q.k,'enh',o.n)}else if(q.s)d.eq[q.s]=k;else d.bag[q.i]=k;return{id:o.id,r,from:q.k,k:r==='boom'?null:k,at:cur,u:r==='safe'?[use,S[2]]:[use],...(roll?{x:roll}:{})}},
  /* 증표를 전용 장비로: b 우두머리, k 장비. 마을 게시판 곁에서 */
  mark(c,o,at){const d=c.d,{b,k}=o;if(typeof b!=='string'||!own(T.MARK_NEED,b)||!T.BOSSGEAR[b].includes(k))return'없는 교환이에요';if(!at.some(([s])=>s==='hunt'))return'게시판이 멀리 있어요';const u=T.MARK_NEED[b];if(d.bmk.n[b]<u)return'증표가 모자라요';if(d.bag.length>=T.BAG_MAX)return'가방이 가득 찼어요';d.bmk.n[b]-=u;return{b,k,u,id:c.put(k)}},
  /* 1차 전직: c 직업. 해도 되는 때인지는 server.js가 jobgate.js로 먼저 본다. 무기와 직업은 pickCls가 함께 바꾸고 한 묶음으로 적힌다 */
  job(c,o){const w=c.pickCls(o.c);return w||{c:c.d.cls,w:T.START_W[c.d.cls]||null,id:T.START_W[c.d.cls]?c.d.eid.w:undefined}},
  /* 잠그기: 잠근 장비는 팔 수 없고, 잠금을 풀어야 강화할 수 있다 (사용자 결정 2026-12-25) */
  lock(c,o){const d=c.d;if(!c.find(o.id)&&!d.sid.includes(o.id))return'없는 장비예요';if(o.on===1)d.lk[o.id]=1;else delete d.lk[o.id];return{id:o.id,on:o.on===1?1:0}}
};
/* 특성 새기기, 바꾸기, 되돌리기: id 무기 번호, k 특성. 비용은 서버가 정하고, 금화(캐릭터)와 재료, 특성(trait.js)이 저장소의 한 묶음으로 함께 바뀐다. 무기 이름과 강화 수치는 건드리지 않는다 */
OPS.trait=(c,o,at)=>{const d=c.d;if(!c.tb)return'잘못된 요청이에요';if(!at.some(([s])=>s==='weapon'||s==='smith'))return'대장장이가 멀리 있어요';const q=Number.isInteger(o.id)?c.find(o.id):null;if(!q||IT(q.k).slot!=='w')return'가방에 있거나 끼고 있는 무기를 고르세요';const r=c.tb.engrave(o.id,o.k,d.gold,o.n);if(r.why)return r.why;d.gold-=r.gold;return{id:o.id,k:o.k,from:r.from,how:r.how,m:r.mat,g:-r.gold}};
function move(c,o,at,out){const d=c.d,L=o.L||[],C=o.c&&typeof o.c==='object'?Object.entries(o.c):[],g=o.g||0;if(!at.some(([s])=>s==='store'))return'창고지기가 멀리 있어요';if(!uniq(L,T.STORE_MAX)||C.length>30||g&&!whole(g,Number.MAX_SAFE_INTEGER)||!L.length&&!C.length&&!g)return'옮길 물건을 고르세요';
  const from=out?d.sid:d.bid,to=out?d.bag:d.store;if(L.some(i=>!from.includes(i)))return'그 자리에 없는 물건이에요';if(L.length>(out?T.BAG_MAX:T.STORE_MAX)-to.length)return out?'가방에 빈칸이 모자라요':'창고에 빈칸이 모자라요';const src=out?d.sc:d.cons,dst=out?d.cons:d.sc;if(C.some(([k,n])=>k==='spd0'||!BAGLESS.has(k)||!own(src,k)||!whole(n,src[k])))return'가진 것보다 많아요';if(g>(out?d.bank:d.gold))return'금화가 부족해요';if(g&&(out?d.gold:d.bank)+g>GOLD_MAX||C.some(([k,n])=>(dst[k]||0)+n>CONS_MAX))return'더 가질 수 없어요';
  for(const i of L){const[k]=c.take(from.indexOf(i),out);c.put(k,i,!out)}for(const[k,n]of C){src[k]-=n;if(!src[k]&&out)delete src[k];dst[k]=(dst[k]||0)+n}if(g){d.bank+=out?-g:g;d.gold+=out?g:-g}return{L,c:Object.fromEntries(C),g:out?g:-g}}
module.exports.IT=IT;module.exports.LIMIT={GOLD_MAX,CONS_MAX};module.exports.BAGLESS=BAGLESS;module.exports.SLOTS=SLOTS;module.exports.sellPrice=sellPrice;
