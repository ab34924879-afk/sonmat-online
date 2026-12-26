'use strict';
// R9 focused exact comparison of the two-body lookahead and known-reach
// optimization. Run with prior and candidate engine directories.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const roots=[process.argv[2],process.argv[3]||path.join(__dirname,'..')].map(p=>path.resolve(p));
function qa(root){const c={CROWD:{on:false,width:()=>30,pick:()=>null},location:{search:'?space=e12'},console};c.window=c;vm.createContext(c);
 vm.runInContext(fs.readFileSync(path.join(root,'world/spacemeta.js'),'utf8'),c);
 let src=fs.readFileSync(path.join(root,'world/space.js'),'utf8').trimEnd();assert(src.endsWith('})();'));src=src.slice(0,-5)+`
 S.r9QA=()=>{let seed=98213,stopCalls=0,losCalls=0;const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),P={x:0,y:0};
 const g={P,HW:32,HH:16,reachStable:true,stop:(x,y)=>{stopCalls++;const L=hyp(x,y);return L<1e-6?.5:.5*Math.min(1.9,32*Math.SQRT2*L/hyp(32*(x-y),16*1.05*(x+y)))},bodyR:m=>m.t.r||0,los:(x,y)=>{losCalls++;return Math.floor(x*3+y*2)%5!==0},height:()=>50,dir:()=>0,free:()=>true};S.init(g);
 const vals=[],types=['orc','scorp','gwolf','ogre','orca'];const fast=(m,dx,dy,d,r)=>typeof canKnown==='function'?canKnown(m,dx,dy,d,r):can(m);
 for(let i=0;i<40000;i++){const m={type:types[i%5],x:(R()-.5)*5,y:(R()-.5)*5,t:{r:R()*.3,ranged:i%11===0?4:0}};if(i%101===0)m.x=-0;if(i%127===0)m.y=0;
 S.mode=['s','e12','e13','e14'][i%4];g.reachStable=i%13!==0;const dx=m.x-P.x,dy=m.y-P.y,d=hyp(dx,dy),r=reachC(m,dx,dy);if(i%9===0)m.x+=.3;if(!g.reachStable)m.t.r+=.1;vals.push([r,fast(m,dx,dy,d,r),can(m)])}
 let hitCases=0;for(let i=0;i<16000;i++){const m={type:types[i%5],x:(R()-.5)*12,y:(R()-.5)*12,t:{},hx:0,hy:0};const s=st(m);vec(m,R()-.5,R()-.5);s.px=VX;s.py=VY;const Q=[m];for(let j=0;j<12;j++){const o={type:types[(i+j)%5],x:m.x+(R()-.5)*7,y:m.y+(R()-.5)*7,t:{},hx:0,hy:0},q=st(o);q.h=j%3;q.on=1;vec(o,R()-.5,R()-.5);q.px=VX;q.py=VY;Q.push(o)}const a=R()*6.283;WF=i%2?K.wf:K.wr;vals.push([hit(m,cos(a),sin(a),.1+R()*2,Q,i%2===0),h1(m,R(),R())]);hitCases++}
 return {vals,stopCalls,losCalls,hitCases};};`+'})();';vm.runInContext(src,c);
 return JSON.parse(JSON.stringify(c.SPACE.r9QA()))}
const A=qa(roots[0]),B=qa(roots[1]);assert.deepEqual(B.vals,A.vals);assert.equal(B.losCalls,A.losCalls);console.log(JSON.stringify({status:'PASS',reachCases:40000,lookaheadCases:A.hitCases,stopCalls:{base:A.stopCalls,candidate:B.stopCalls},losCalls:A.losCalls}));
