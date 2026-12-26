'use strict';
// Direct boundary test of the candidate's range check versus R12, with the exact engine.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),c={CROWD:{on:false,width:()=>30},location:{search:'?space=e12&r13reach=1'},console};c.window=c;vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root,'world/spacemeta.js'),'utf8'),c);
const src=fs.readFileSync(path.join(root,'world/space.js'),'utf8').trimEnd();
vm.runInContext(src.slice(0,-5)+`
S.range13QA=()=>{
 const P={x:100.2,y:100.7};S.init({P,HW:32,HH:16,reachStable:true,bodyR:m=>m.br,stop:(x,y)=>.5*(1+.9*Math.abs(Math.sin(2*Math.atan2(y,x))))});
 let state=125678,checks=0;const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(const mode of ['s','e12','e13','e14']){S.mode=mode;for(const type of ['orc','scorp','orca','ogre','gwolf'])for(const ranged of [0,4])for(let i=0;i<4000;i++){
  const m={type,t:{ranged},br:.05+rng()*.5},a=rng()*Math.PI*2,r=i%4===0?0:rng()*6,extra=i%2,x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;
  const old=hyp(x-P.x,y-P.y)>lim(m,x,y)*(extra?1.012:1),got=outsideRange13(m,x,y,extra,P);
  if(old!==got)throw Error('distance check differs '+mode+' '+type);checks++;
  const radius=lim(m,x,y)*(extra?1.012:1),q=P.x+Math.cos(a)*radius,z=P.y+Math.sin(a)*radius;
  if((hyp(q-P.x,z-P.y)>lim(m,q,z)*(extra?1.012:1))!==outsideRange13(m,q,z,extra,P))throw Error('boundary differs');checks++;
 }}
 return {checks};
};
`+'})();',c);
console.log(JSON.stringify({status:'PASS',...c.SPACE.range13QA()}));
