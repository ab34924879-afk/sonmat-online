'use strict';
// Focused offline tests: exact lazy heap pop order, frame-local query cache
// boundaries, flood memo invalidation, and sliced field completion.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const src=fs.readFileSync(path.join(root,'world/space.js'),'utf8').trimEnd(),end='})();';assert(src.endsWith(end));
function boot(flags){const c={CROWD:{on:false,width:()=>30,pick:()=>null},location:{search:'?space=e12'+flags},console};c.window=c;vm.createContext(c);
 vm.runInContext(fs.readFileSync(path.join(root,'world/spacemeta.js'),'utf8'),c);
 vm.runInContext(src.slice(0,-end.length)+`
S.r11QA=()=>{
 let seed=211713,checks=0;const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),eq=(a,b)=>{if(a.length!==b.length||!a.every((v,i)=>Object.is(v,b[i])))throw Error('candidate differs')};
 for(let t=0;t<500;t++){
  const n=1+Math.floor(R()*1024);cn=0;for(let j=0;j<n;j++){cand(j%5===0?0:Math.floor(R()*40),j,R()*100);CD[cn-1][3]=j%3}
  heap();const z={repeat:true,n:0};heapRemember(z);const want=[];while(cn)want.push(cpop().slice());
  for(const size of [Math.min(n,7),Math.min(n,27),n,Math.min(n,13),n]){cn=n;for(let k=0;k<size;k++){eq(cachedPop11(z),want[k]);checks++}}
 }
 let fCalls=0,lCalls=0,state=0;const pureF=(x,y)=>Math.floor(x*3+y*7+state)%7!==0,pureL=(a,b,c,d)=>Math.floor(a*7+b*3+c*5+d*11+state)%9!==0;
 const f=(x,y)=>{fCalls++;return pureF(x,y)},l=(a,b,c,d)=>{lCalls++;return pureL(a,b,c,d)},g={P:{x:100.2,y:100.4},free:f,los:l,terrainStable:true,HW:32,HH:16,layer:()=>0,target:()=>null,bodyR:()=>.2,stop:()=>.7,dir:()=>0,height:()=>50};S.init(g);
 let queries=0;for(let t=0;t<4;t++){state=t;begin11();for(let j=0;j<8000;j++){const x=j%4?Math.floor(R()*300)/8:-0,y=j%5?Math.floor(R()*300)/8:0,a=R(),b=R();const fv=pureF(x,y),lv=pureL(x,y,a,b);if(G.free(x,y)!==fv||G.free(x,y)!==fv||G.los(x,y,a,b)!==lv||G.los(x,y,a,b)!==lv)throw Error('query differs');queries+=4}end11();if(G.free!==f||G.los!==l)throw Error('adapter not restored')}
 g.target=()=>{throw Error('intentional')};try{S.begin(Array(12).fill(null),.016)}catch(e){if(e.message!=='intentional')throw e}if(G.free!==f||G.los!==l)throw Error('exception scope');g.target=()=>null;
 // stable raster and terrain epoch: reflood must preserve exact traversal and fresh id.
 const P=g.P,wall={on:false};g.free=(x,y)=>!wall.on||!(x>101&&x<103&&y>97&&y<103);g.los=()=>true;layer=0;ALL.length=FOLK.length=0;TER.clear();EDG.clear();const m={type:'orc',t:{},x:102.5,y:100.5,hx:102.5,hy:100.5};const q=st(m);q.on=q.in=1;q.h=2;ALL.push(m);ver++;
 if(!flood(m))throw Error('flood missing');const a=W1.t.slice(),b=W1.q.slice(0,W1.n),id0=W1.id,hit0=S.stat.r11FloodHit||0;ver++;if(!flood(m)||W1.id===id0)throw Error('fresh flood id missing');eq(Array.from(W1.t),Array.from(a));eq(Array.from(W1.q.slice(0,W1.n)),Array.from(b));if((S.stat.r11FloodHit||0)!==hit0+1)throw Error('missed exact memo');
 wall.on=true;TER.clear();EDG.clear();ver++;const before=S.stat.r11FloodHit||0;flood(m);if((S.stat.r11FloodHit||0)!==before)throw Error('stale flood after terrain change');
 return {checks,queries,freeCalls:fCalls,losCalls:lCalls,freeHit:S.stat.r11FreeHit,losHit:S.stat.r11LosHit,floodMemo:S.stat.r11FloodHit}
};
S.r11FieldQA=(wall=false,oldWall=wall)=>{const P={x:100.2,y:100.4};const g={P,free:(x,y)=>!wall||!(x>101&&x<103&&y>97&&y<103),los:()=>true,HW:32,HH:16};S.init(g);layer=0;now=0;MV.length=0;for(let i=0;i<20;i++)MV.push({});FO[fi].lay=layer;FO[fi].px=P.x;FO[fi].py=P.y;FO[fi].at=-9;FO[fi].obstacle=oldWall;fneed=1;fcur=-1;
 let frames=0;do{now+=1/30;field(1/30);if(++frames>1000)throw Error('field did not finish')}while(fcur>=0);
 return {frames,slices:S.stat.r11FieldSlices||0,field:Array.from(FD[fi]),x:FO[fi].x,y:FO[fi].y}
};`+end,c);return c.SPACE}
const a=boot('').r11QA(),b=boot('').r11FieldQA(),c=boot('&r11field=0').r11FieldQA();assert.deepEqual(Array.from(b.field),Array.from(c.field));assert.equal(b.x,c.x);assert.equal(b.y,c.y);assert(b.frames>c.frames);assert(b.slices>0);const wall=boot('').r11FieldQA(true),wallBase=boot('&r11field=0').r11FieldQA(true);assert.deepEqual(Array.from(wall.field),Array.from(wallBase.field));assert.equal(wall.frames,wallBase.frames);assert.equal(wall.slices,0);const changed=boot('').r11FieldQA(true,false);assert.deepEqual(Array.from(changed.field),Array.from(wall.field));assert(changed.slices<=1,'new obstacles must resume urgent field speed');
console.log(JSON.stringify({status:'PASS',...a,fieldCells:b.field.length,fieldFrames:{base:c.frames,sliced:b.frames},fieldSlices:b.slices,wallFrames:wall.frames,wallSlices:wall.slices,newObstacleSlices:changed.slices}));
