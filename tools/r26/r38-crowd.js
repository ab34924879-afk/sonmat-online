// Synthetic stationary corridor. Update CPU time only, not client frame time.
const {boot,Q}=require('./boot37.js');
const assert=require('node:assert/strict');
const qtile=(a,f)=>+a.slice().sort((x,y)=>x-y)[Math.ceil(f*a.length)-1].toFixed(3);
for(const n of [20,40])for(const r38 of [0,1]){
 const e=boot(Q+'&r38='+r38),dt=1/30,ms=[];
 e.st.lane=[0,1.2,0];
 const L=Array.from({length:n},(_,i)=>e.mob(['orca','bandit','garch','wwarch'][i%4],4.95+Math.floor(i/3)*1.1,(i%3-1)*.92,{ranged:5.5,spd:2}));
 let outside=0;
 for(let t=0;t<600;t++){
   const at=performance.now();e.run(L,dt,{fps:30});ms.push(performance.now()-at);
   for(const m of L)if(!e.g.free(m.x,m.y))outside++;
 }
 const invalid=L.reduce((a,m)=>a+(m.bad||0),0);
 console.log({n,r38,active:L.filter(m=>m.hits).length,invalid,outside,p50:qtile(ms,.5),p95:qtile(ms,.95),max:qtile(ms,1)});
 assert.equal(invalid+outside,0)
}
