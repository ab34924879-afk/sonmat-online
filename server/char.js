'use strict';
/* 서버가 가진 캐릭터 한 명: 레벨, 경험치, HP 성장, 전직, 스킬, 장비, 가방, 금화. 기기는 하고 싶은 일만 말하고 여기서 되는지 정한다.
   표와 식은 게임의 것 그대로다 (gen/char.js, functions/duelstat.js, functions/growth.js) */
const T=require('./gen/char'),GROWTH=require('../functions/growth'),ITEMS=require('../functions/duelstat')({hpA:[]},{eq:{}},()=>false).ITEMS;
const SLOTS=['w','sh','h','a','b','g','u','c','p','s','e','n','r1','r2'],CLS_LV=10,BAGLESS=new Set(['hp0','hp','hp2','hp3','mp','tp','ret','anti','spd0','spd','boost','enh','aenh','wsafe','asafe','jenh','jsafe','benh','baenh','bjenh','aticket','ticket']);
const IT=k=>typeof k==='string'?ITEMS[k.split('+')[0]]||null:null;
module.exports=class Char{
  constructor(uid,slot,d){this.uid=uid;this.slot=slot;this.d=d;this.log=[];this.dirty=false}
  static fresh({nm='시험',gender='m',cls='squire',lv=1,seed,eq={},bag=[],gold=0,cons={}}={}){const d={v:1,nm:String(nm).slice(0,12),gender:gender==='f'?'f':'m',cls:'squire',clsLv:0,lv:1,xp:0,seed:seed||require('node:crypto').randomBytes(8).toString('hex'),hpA:[],learn:['m:sk40'],gold:Math.max(0,gold|0),bag:[],eq:{},cons:{hp0:30},pos:null};
    const c=new Char('',0,d);lv=Math.max(1,Math.min(T.MAXLV,lv|0));while(d.lv<lv){c.levelUp();if(d.lv===CLS_LV&&cls!=='squire')c.pickCls(cls)}for(const k of bag)if(IT(k)&&d.bag.length<T.BAG_MAX)d.bag.push(k);for(const s in eq)if(IT(eq[s])&&IT(eq[s]).slot===s.replace(/\d$/,''))d.eq[s]=eq[s];for(const k in cons)if(BAGLESS.has(k))d.cons[k]=cons[k]|0;return d}
  touch(k,v){this.dirty=true;if(k)this.log.push([k,v])}
  levelUp(){const d=this.d;d.lv++;d.hpA.push(GROWTH.roll(d.seed,this.slot,d.lv,d.cls,d.clsLv));this.grant()}
  grant(){for(const[lv,k]of T.AUTO[this.d.cls]||[])if(this.d.lv>=lv&&!this.d.learn.includes(k))this.d.learn.push(k)}
  gain(n,why){const d=this.d;if(!(n>0)||!Number.isInteger(n))return 0;const l0=d.lv;d.xp+=n;while(d.lv<T.MAXLV&&d.xp>=T.XPN[d.lv]){d.xp-=T.XPN[d.lv];this.levelUp()}if(d.lv>=T.MAXLV)d.xp=0;this.touch('xp',Object.assign({n},why));if(d.lv>l0)this.log.push(['lv',d.lv]);return d.lv-l0}
  /* 물건 줍기. 자리가 없으면 false: 땅에 그대로 둔다 */
  room(o){return!(o.k==='item'&&!BAGLESS.has(o.it)&&this.d.bag.length>=T.BAG_MAX)}
  pick(o,why){const d=this.d,add=(k,n)=>{d.cons[k]=(d.cons[k]||0)+n};if(!this.room(o))return false;if(o.k==='gold')d.gold+=o.n;else if(o.k==='item'){if(BAGLESS.has(o.it))add(o.it,1);else d.bag.push(o.it)}else if(o.k==='anti')add('anti',o.n);else if(o.k==='mpot')add('mp',o.n);else if(o.k==='spot')add('spd',o.n);else if(o.k==='spot0')add('spd0',o.n);else{const g=o.g??1;add(g===1?'hp':g===0?'hp0':'hp'+g,o.n)}this.touch('pick',Object.assign({k:o.k,n:o.n,it:o.it,g:o.g},why));return true}
  /* 장비: 되면 '', 안 되면 까닭. k는 기기가 본 물건 이름: 가방이 그 사이에 바뀌었으면 하지 않는다 */
  ok(it){const c=this.d.cls;return it.cls2?it.cls2.includes(c):!it.cls||it.cls===c}
  equip(i,k,force){const d=this.d,e=d.eq,it=Number.isInteger(i)?IT(d.bag[i]):null;if(!it||d.bag[i]!==k)return'가방에 없는 물건이에요';if(!SLOTS.includes(it.slot)&&it.slot!=='r')return'낄 수 없는 물건이에요';if(!this.ok(it))return'이 직업이 낄 수 없는 장비예요';let s=it.slot;if(s==='r')s=force==='r1'||force==='r2'?force:!e.r1?'r1':!e.r2?'r2':'r1';
    if(s==='sh'&&e.w&&IT(e.w).hands===2)return'양손 무기를 든 상태에서는 들 수 없어요';if(s==='sh'&&!it.kind&&d.cls==='mage')return'별술사는 방패 대신 수정구나 마법서를 들어요';
    d.bag.splice(i,1);const old=e[s];e[s]=k;if(old)d.bag.push(old);if(s==='w'&&it.hands===2&&e.sh){d.bag.push(e.sh);e.sh=null}this.touch('equip',{s,k});return''}
  unequip(s){const d=this.d,k=SLOTS.includes(s)?d.eq[s]:null;if(!k)return'벗을 것이 없어요';if(d.bag.length>=T.BAG_MAX)return'가방이 가득 찼어요';d.bag.push(k);d.eq[s]=null;this.touch('unequip',{s,k});return''}
  pickCls(c){const d=this.d;if(d.cls!=='squire'||d.lv<CLS_LV||!T.AUTO[c])return'전직할 수 없어요';d.cls=c;d.clsLv=CLS_LV;for(let L=CLS_LV+1;L<=d.lv;L++)d.hpA[L-2]=GROWTH.roll(d.seed,this.slot,L,c,CLS_LV);const w=T.START_W[c];if(w){if(d.eq.w)d.bag.push(d.eq.w);if(d.eq.sh){d.bag.push(d.eq.sh);d.eq.sh=null}d.eq.w=w;d.bag=d.bag.slice(0,T.BAG_MAX)}this.grant();this.touch('cls',c);return''}
  study(k){const d=this.d,b=T.BOOK[k],i=d.learn.indexOf('bk:'+k);if(!b||i<0||d.learn.includes(k)||b.cls!==d.cls)return'배울 수 없는 스킬북이에요';if(d.lv<b.lv)return`레벨 ${b.lv}부터 배울 수 있어요`;if(b.base&&!d.learn.includes(b.base))return'먼저 배울 스킬이 있어요';d.learn.splice(i,1);d.learn.push(k);this.touch('study',k);return''}
  /* 스킬북과 조각: 게임의 SK40.kill과 같은 확률 */
  books(m,R=Math.random){const d=this.d,has=k=>d.learn.includes(k),L=m.t.lv||1,out=[];if(!has('m:sk40')||m.t.boss||m.tmp)return out;for(const k in T.BOOK){const b=T.BOOK[k];if(L<b.ml||b.cls!==d.cls||has(k)||has('bk:'+k))continue;const pre='bc:'+k+':',i=d.learn.findIndex(s=>s.startsWith(pre)),n=i<0?0:+d.learn[i].slice(pre.length)||0;let got=R()<b.p,made=0;if(!got&&R()<1/b.per){if(n+1>=b.need)got=made=1;else{if(i<0)d.learn.push(pre+1);else d.learn[i]=pre+(n+1);out.push([k,n+1]);this.touch('shard',k)}}if(got){const j=d.learn.findIndex(s=>s.startsWith(pre));if(j>=0)d.learn.splice(j,1);d.learn.push('bk:'+k);out.push([k,0,made?1:0]);this.touch('book',k)}}return out}
  /* 기기에 보여 줄 것 */
  view(){const{nm,gender,cls,clsLv,lv,xp,hpA,learn,gold,bag,eq,cons}=this.d;return{nm,gender,cls,clsLv,lv,xp,hpA,learn,gold,bag,eq,cons}}
};
module.exports.IT=IT;
