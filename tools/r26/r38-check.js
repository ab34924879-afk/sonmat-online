// Run from the game root. Same deterministic ordering as grid37.js.
// No inferred path count. Shots use the real S.can check each time.
const {boot,Q}=require('./boot37.js');
const assert=require('node:assert/strict');
const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hz=+(process.env.HZ||30),sec=+(process.env.SEC||20);
const cases=process.env.IDS?new Set(process.env.IDS.split(',').map(Number)):null;
const report={hz,sec,rows:[0,0],miss:[0,0],invalid:0,outside:0,ids:[]};
let id=0;
for(const deg of [0,15,30,45,70,90])for(const w of [1.3,1.5,1.7,1.9,2.2,2.6])
for(const n of [2,3])for(let t=0;t<20;t++){
  id++;if(cases&&!cases.has(id))continue;
  const rnd=random(id*7919),h=deg*Math.PI/180,e=boot(Q);
  rnd();e.st.lane=[h,w/2,0];
  const c=Math.cos(h),s=Math.sin(h),L=[],type=['wwarch','orca','bandit','garch'][t%4];
  let x=4.7+rnd()*.75;
  for(let i=0;i<n;i++){
    const y=(rnd()*2-1)*(w/2-.1);
    const m=e.mob(type,x*c-y*s,x*s+y*c,{ranged:5.5,spd:2});
    m.cd=0;L.push(m);x+=.8+rnd()*.9;
  }
  e.run(L,sec,{fps:hz,each:m=>{if(!e.g.free(m.x,m.y))report.outside++}});
  report.rows[n-2]++;
  for(const m of L){
    if(!m.hits&&process.env.PROBE){
      // grid37 uses .05 steps. straight() returns true below .05, which
      // includes some .05 subtractions at nonzero coordinates. Use larger
      // edges and check each destination. Do not discard an entire vertex
      // just because the edge from one neighbour was blocked.
      for(const step of [.051,.055,.06,.07]){
        const ox=m.x,oy=m.y,seen=new Set([0]),queue=[[0,0]];
        let found=false;
        try{
          for(let i=0;i<queue.length&&!found;i++){
            const [a,b]=queue[i];m.x=ox+a*step;m.y=oy+b*step;
            for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
              const j=a+u,k=b+v,key=j*1024+k;
              if(Math.abs(j)>145||Math.abs(k)>145||seen.has(key))continue;
              const X=ox+j*step,Y=oy+k*step;
              if(!e.g.free(X,Y)||!e.S.__s(m,X,Y))continue;
              seen.add(key);queue.push([j,k]);
              if(Math.hypot(X-100,Y-100)<5.45&&e.S.__f(m,X,Y))found=true;
            }
          }
        }finally{m.x=ox;m.y=oy}
        console.log({id,step,found});
      }
    }
    report.invalid+=m.bad||0;
    if(!m.hits){report.miss[n-2]++;report.ids.push(id)}
  }
}
console.log(JSON.stringify(report));
assert.equal(report.rows[0]+report.rows[1],cases?cases.size:1440);
assert.equal(report.invalid,0);assert.equal(report.outside,0);assert.equal(report.miss[0],0);
