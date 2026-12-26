const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const src=fs.readFileSync(process.argv[2]||'index.html','utf8');
function block(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j)}
const code=block('const ITEMS={','const SLOTS=')+block('const CRAFT_BALANCE=','/* The material ledger')+';({CRAFT_QA,ITEMS,CRAFT_BALANCE})';
const on={SONMAT_TEST:true,QA_SRV:'local',QA_BUILD:{id:'balance'},QANET:{local:true}};
const {ITEMS,CRAFT_BALANCE:B}=vm.runInNewContext(code,{window:on});
let checks=0;const check=(v,msg)=>{assert(v,msg);checks++};
const clean=(x)=>JSON.parse(JSON.stringify(x)), p=(cls='knight',lv=12,gold=1000)=>({cls,lv,gold,learn:[]}),mob=(type,t={})=>({type,t:{lv:12,...t}});
for(const w of [{},{...on,QA_SRV:'test'},{...on,QA_BUILD:{id:'other'}},{...on,QANET:{local:false}},{...on,SONMAT_TEST:false},on]){
 const r=vm.runInNewContext(code,{window:w});check(Object.keys(r.ITEMS).length===(w===on?122:112),'gate');}
const sample=mob('orcw'),rates=B.rates;
for(const [type,mat]of Object.entries(B.sources)){
 const m=mob(type);
 check(B.roll(p(),m,false,()=>0)===mat,'drop');
 check(B.roll(p(),m,false,()=>rates[mat]-1e-9)===mat,'threshold');
 check(B.roll(p(),m,false,()=>rates[mat])===null,'threshold');
}
for(const [P,M,isle] of [[p('squire',9),sample,false],[p('squire',10),sample,false],[p('knight',9),sample,false],[p(),sample,true],[p(),mob('orcw',{boss:true}),false],[p(),mob('orcw',{guard:true}),false],[p(),mob('orcw',{lv:9}),false],[p(),{...sample,tmp:true},false],[p(),{...sample,duel:true},false],[p(),{...sample,pk:true},false],[p(),mob('unknown'),false]])
 check(B.roll(P,M,isle,()=>{throw Error('ineligible rolled RNG')})===null,'not eligible');
function fill(P,r){for(const [k,n]of Object.entries(r.need))for(let i=0;i<n;i++)B.grant(P,k);return P;}
for(const [id,r]of Object.entries(B.recipes)){
 const it=ITEMS[id],cls=it.cls||it.cls2?.find(x=>x!=='squire')||'knight';
 const P=fill(p(cls,12,r.fee),r),bag=[];
 P.learn.push('sk:test','bc:book:3');const saved=clean(P);
 check(B.craft(P,bag,id,it,30,true).ok,'craft');
 check(P.gold===0&&bag.length===1&&bag[0]===id,'deduct and award');
 check(Object.values(B.counts(P.learn)).every(x=>x===0),'materials deducted');
 check(P.learn.includes('sk:test')&&P.learn.includes('bc:book:3'),'existing learn preserved');
 const snap=JSON.stringify([P,bag]);check(!B.craft(P,bag,id,it,30,true).ok&&JSON.stringify([P,bag])===snap,'double craft rejected');
 const cases=[
  [fill(p(cls,9,r.fee),r),[],30,true],
  [fill(p(cls,12,r.fee-1),r),[],30,true],
  [p(cls,12,r.fee),[],30,true],
  [clean(saved),Array(30).fill('w_iron'),30,true],
  [clean(saved),[],30,false],
  [{...clean(saved),dead:true},[],30,true],
  [{...clean(saved),voy:true},[],30,true],
  [fill(p('squire',10,r.fee),r),[],30,true]
 ];
 if(it.cls||it.cls2?.length<3)cases.push([fill(p(['elf','knight','mage'].find(c=>it.cls?c!==it.cls:!it.cls2.includes(c)),12,r.fee),r),[],30,true]);
 for(const [q,b,cap,safe]of cases){const before=JSON.stringify([q,b]);check(!B.craft(q,b,id,it,cap,safe).ok&&before===JSON.stringify([q,b]),'failure atomic');}
 const state=clean(saved);const before=JSON.stringify(state);check(!B.craft(state,[],'__proto__',it,30,true).ok&&JSON.stringify(state)===before,'invalid key');
}
check(B.counts(['cmat:iron:-1']).iron===0&&B.counts(['cmat:iron:1.3']).iron===0,'bad ledger');
const cap=p();cap.learn=['cmat:iron:999999'];check(!B.grant(cap,'iron'),'cap');
const mtypes=Object.fromEntries(Object.entries(B.sources).map(([m,k])=>[k,m]));
let seed=204631;function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const ntrials=10000,round=n=>Math.round(n*10)/10;
const result={status:'PASS',assertions:checks,ntrials,seed:204631,dropRates:{},recipes:[]};
for(const [mat,rate]of Object.entries(B.rates)){let hits=0;for(let i=0;i<100000;i++)if(B.roll(p(),mob(mtypes[mat]),false,rand))hits++;const got=hits/100000;check(Math.abs(got-rate)<.004,'drop rate sampling');result.dropRates[mat]={expected:rate,actual:got,n:100000};}
const allset={};let fees=0;
for(const [id,r]of Object.entries(B.recipes))if(id.match(/boots|cape|gloves|shirt/)){for(const[k,v]of Object.entries(r.need))allset[k]=(allset[k]||0)+v;fees+=r.fee;}
for(const[id,r]of [...Object.entries(B.recipes),['silverweave_full',{need:allset,fee:fees}]]){
 const runs=[];let total=0;
 for(let i=0;i<ntrials;i++){let k=0;for(const[mat,n]of Object.entries(r.need)){let got=0;const M=mob(mtypes[mat]),P=p();while(got<n){k++;if(B.roll(P,M,false,rand))got++;}}runs.push(k);total+=k;}
 runs.sort((a,b)=>a-b);const avg=total/runs.length,expected=Object.entries(r.need).reduce((s,[k,v])=>s+v/rates[k],0),q=x=>runs[Math.ceil(x*runs.length)-1];
 check(Math.abs(avg-expected)<expected*.03,'expected time check');
 result.recipes.push({id,name:ITEMS[id]?.name||'은결 4세트',fee:r.fee,need:r.need,meanKills:round(avg),expected:round(expected),p50:q(.5),p90:q(.9),meanMinAt100:round(avg*.6),p90MinAt100:round(q(.9)*.6),meanMinAt60:round(avg),meanMinAt150:round(avg*.4)});
}
result.assertions=checks;
console.log(JSON.stringify(result,null,2));
