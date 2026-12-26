// Conservative room spatial index: verify against the exact original predicate.
// Covers circular/capsule bodies, precise boundaries, index aliasing, fallback,
// and exception-safe scoped terrain adapter. No timing assertions.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const c={CROWD:{on:false,width:()=>30},location:{search:'?space=e12&r13room=1'},console};c.window=c;vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root,'world/spacemeta.js'),'utf8'),c);
const src=fs.readFileSync(path.join(root,'world/space.js'),'utf8').trimEnd();
vm.runInContext(src.slice(0,-5)+`
S.r13QA=()=>{
 let seed=918273,checks=0,possible=0,avoided=0;const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const eq=(a,b,name)=>{if(a!==b)throw Error(name+' '+a+' != '+b);checks++};
 for(let scene=0;scene<100;scene++){
  const n=16+Math.floor(R()*113),cm=scene%3?R()*40:0,X0=scene%2?10240:-10240,Y0=scene%4?15000:-14000;
  for(let i=0;i<n;i++){SX[i]=X0+(R()-.5)*600;SY[i]=Y0+(R()-.5)*600;const r=14+R()*100;
   if(i%3===0){SP[i]=SQ[i]=0}else{const d=R()*50,a=R()*TAU;SP[i]=cos(a)*d;SQ[i]=sin(a)*d}
   SNN[i]=r*r;SAX[i]=r+abs(SP[i]);SAY[i]=r+abs(SQ[i]);}
  eq(roomIndex13(n,cm),true,'index created');
  for(let j=0;j<400;j++){const a=R()*TAU,px=cos(a)*cm,py=sin(a)*cm,ax=abs(px),ay=abs(py);
   const i0=j%n,X=j%4===0?SX[i0]+SAX[i0]+cm+(R()-.5)*1e-6:X0+(R()-.5)*850,Y=j%5===0?SY[i0]-SAY[i0]-cm+(R()-.5)*1e-6:Y0+(R()-.5)*850;
   const L=roomList13(X,Y);for(let q=1;q<L.length;q++)if(L[q]<=L[q-1])throw Error('order');
   for(let i=0;i<n;i++){const x=SX[i]-X,y=SY[i]-Y,hit=x*x+y*y<SNN[i]||!!(cm||SP[i]||SQ[i])&&abs(x)<=SAX[i]+ax+1e-8&&abs(y)<=SAY[i]+ay+1e-8&&sd2(x,y,px,py,SP[i],SQ[i])<SNN[i];
    if(hit){possible++;eq(L.includes(i),true,'missing potential collision')}else if(!L.includes(i))avoided++;
   }
  }
 }
 SX[0]=SY[0]=0;SAX[0]=SAY[0]=100000;eq(roomIndex13(1,0),false,'large footprint fallback');
 const scopes=[],g={P:{x:0,y:0},terrainStable:true,tileScope:on=>scopes.push(on),target:()=>{throw Error('scope-test')}};
 S.init(g);try{S.begin(Array(12).fill({}),1/60);throw Error('did not throw')}catch(e){eq(e.message,'scope-test','expected exception')}
 eq(scopes.join(','),'true,false','scope closed on exception');
 return {checks,possible,avoided,pool:R13_POOL.filter(Boolean).length};
};`+'})();',c);
console.log(JSON.stringify({status:'PASS',...c.SPACE.r13QA()}));
