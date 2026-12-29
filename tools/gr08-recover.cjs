// Simulated book, actual trial load/take code. No network or real save data.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const h=fs.readFileSync(process.argv[2]||'index.html','utf8');
const cut=(a,b)=>{const i=h.indexOf(a),j=h.indexOf(b,i);assert(i>=0&&j>i);return h.slice(i,j)};
const source=cut('const SCROLLDROP={','/* 축복받은 무기·방어구 주문서');
const read=cut('if(SCROLLTEST&&Array.isArray(s.sdrop))','P.hpA=Array.isArray(s.hpA)');
const turn=()=>new Promise(r=>setImmediate(r));
async function run(n,left,fail,late=false){
 const P={},pool=new Map(),drops=[],S=vm.runInNewContext(source+';SCROLLDROP',{P,SCROLLTEST:true,save(){},drops});
 for(let i=0;i<n+left;i++){
   const id='item'+i;pool.set(id,{id,k:'enh'});(P.sdrop??=[]).push([id,'enh']);
   if(i<n){assert(S.take(id));assert(!S.take(id))}
 }
 const s=JSON.parse(JSON.stringify(P));P.sgot=[];P.sdrop=[];
 vm.runInNewContext(read,{P,s,SCROLLTEST:true});
 const before=P.sdrop.length;
 S.lay=id=>{if(!drops.includes(id))drops.push(id)};S.tell=()=>{};
 S.book={all:async()=>[...pool.values()],del:async id=>{if(fail)throw Error('disk');pool.delete(id)},put:async()=>{}};
 S.load();if(late&&left)assert(S.take('item'+n));await turn();await turn();
 const replay=P.sdrop.filter(([id])=>+id.slice(4)<n).length;
 console.log({n,left,fail,late,before,replay,remaining:P.sdrop.length,markers:P.sgot.length});
 return !replay&&before===left&&P.sdrop.length===left-Number(late)&&(!fail||P.sgot.length>=n)&&(!late||P.sgot.includes('item'+n))
}
(async()=>{let failures=0;
 for(const args of [[200,1,false],[201,0,false],[500,2,true],[1,55,false],[201,2,false,true],[3,1,false,true]])if(!await run(...args))failures++;
 console.log({failures});assert.equal(failures,0)
})().catch(e=>{console.error(e);process.exitCode=1})
