// QA design model only. No game imports, account access, network, or storage.
(function(root){
'use strict';
const regions=[
 ['사막','사암 가루','바람에 남은 발자국','kscorp','황금 왕전갈',['sworm',2],['bandit',2]],
 ['화염의 섬','흑요석 조각','식지 않는 불씨','flord','화산의 군주',['ogolem',3],['salam',2]],
 ['거인의 무덤','묘비 탁본','침묵의 증인','gking','고대 거인왕',['gskel',3],['gwraith',3]],
 ['골렘 공방','강철 파편','공방의 불빛','tgolem','거신 골렘',['sgolem',4],['igolem',6]]
];
const jobs={
 knight:['기사','솔빛 장검','w_knight','여명 수호검',7500],
 elf:['요정','바람결 장궁','bw_elven','모래바람 장궁',9500],
 mage:['법사','여명의 지팡이','st_star','잿빛 별지팡이',4000]
};
const stages=job=>[['첫 각인',1800,50000],['두 번째 각인',4200,150000],[jobs[job][3],jobs[job][4],300000]];
const focus={tomb:['gskel','gwraith'],forge:['sgolem','igolem']};
function create(job,gold=0){
 if(!Object.hasOwn(jobs,job)||!Number.isSafeInteger(gold)||gold<0)throw Error('invalid start');
 return {job,gold,stage:0,active:'',materials:[0,0,0,0],counts:{},patterns:[],bosses:[],events:new Set()};
}
// Only validated synthetic events are passed in. Never accept a client report as proof.
function credit(s,e){
 if(!e.id||typeof e.id!=='string'||s.events.has(e.id)||e.level!==39||e.owner!==true||e.summon||e.duel||!e.valid)return false;
 const r=regions[e.region];if(!Array.isArray(r))return false;
 if(e.type===r[3]){
  if(!s.bosses.includes(e.type))s.bosses.push(e.type);
 }else{
  const entry=r.slice(5).find(v=>v[0]===e.type);
  if(!entry||!(e.roll>=0&&e.roll<1&&typeof e.roll==='number'))return false;
  const count=s.counts[e.type]=(s.counts[e.type]||0)+1;
  s.materials[e.region]=Math.min(stages(s.job).slice(s.stage).reduce((v,x)=>v+x[1],0),s.materials[e.region]+entry[1]);
  if(!s.patterns.includes(e.type)&&(e.roll<0.0005||count>=2500))s.patterns.push(e.type);
 }
 s.events.add(e.id);return true;
}
function craft(s,stage,choice,atSmith){
 const item=stages(s.job)[stage];
 if(!atSmith||stage!==s.stage||!item||s.gold<item[2]||s.materials.some(n=>n<item[1]))return false;
 if(!stage&&!Object.hasOwn(focus,choice))return false;
 s.gold-=item[2];s.materials=s.materials.map(n=>n-item[1]);if(!stage)s.active=choice;
 s.stage++;return true;
}
function equip(s,choice,atSmith){
 if(!atSmith||s.stage<2||!Object.hasOwn(focus,choice))return false;
 s.active=choice;return true;
}
function damage(s,e){
 if(!s.stage||!e.direct||e.boss||e.duel||e.summon||e.guard||e.weapon!==jobs[s.job][2]+'+3'||e.level!==39||!focus[s.active].includes(e.type))return e.damage;
 return Math.floor(e.damage*105/100)
}
function awards(s) {
 const out=[];
 for(const r of regions){
  const n=r.slice(5).map(([id])=>s.counts[id]||0);
  if(Math.min(...n)>=25)out.push(r[2]);
  if(Math.min(...n)>=250)out.push(r[0]+' 도감 삽화');
 }
 if(s.patterns.length===8)out.push('여덟 문양의 주인');
 if(s.bosses.length===4)out.push('네 수호자를 넘은 자');
 if(s.stage===3)out.push(jobs[s.job][3]);
 return out
}
const model={awards,regions,jobs,stages,create,credit,craft,equip,damage,focus};
if(typeof module!=='undefined')module.exports=model;else root.workshop=model
})(globalThis);
