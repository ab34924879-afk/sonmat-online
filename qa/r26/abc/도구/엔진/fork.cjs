/* 처치 전과 후를 나눠 대기 순서를 켜고 끈다. node out/fork.cjs 처음 끝 단계 : 줄마다 {seed,hz,전,후,...}. 전이 같으면 처치 순간까지의 모든 좌표와 처치 대상이 똑같다 (h: 그때의 배치 해시) */
const fs=require('fs'),c=require('crypto'),encounter=require('../src/lab.js');
let src=['mobsize','spacemeta','orca','flow24','space'].map(k=>fs.readFileSync((process.env.WORLD||'src/world/')+k+'.js','utf8')).join('\n;\n');
const A="if(ORDER28&&S.mode==='e12')";if(src.split(A).length!==2)throw Error('A');src=src.replace(A,"if(window.__ORD&&S.mode==='e12')");
const boot=Function("const location={search:'?space=e12&r26size=1"+(process.env.FX||'')+"'},window={location,CROWD:{on:false},ORCA_DEFAULT:3,R15FX:true};\n"+src+"\nreturn window");
function run(seed,hz,pre,post,trace,sec=6,hook){let W;const e=encounter(()=>W=boot(),{seed,kind:'mix',n:40,hz}),{L,S,log,M,step,kill,gap}=e;W.__ORD=pre;let u=0,orders=[],tr=[];const watch=()=>{const n=S.stat.p2order||0;if(n>u){orders.push(e.frame);u=n;return true}};
 let walk=0;for(let i=0;i<14*hz;i++){const b=L.map(m=>[m.x,m.y]);step();watch();if(i>=10*hz)L.forEach((m,k)=>{if(!m.t.ranged)walk+=Math.hypot(m.x-b[k][0],m.y-b[k][1])})}
 const h=c.createHash('sha1').update(L.map(m=>[m.x,m.y,m._sp.h,m.cd]).join()).digest('hex').slice(0,10),old=L.filter(m=>m._sp.h===1&&!m.t.ranged).sort((a,b)=>gap(a)-gap(b)),v=old[0];if(!v)return{seed,hz,pre,post,empty:true};
 const vic=[v.id,v.type,v.x,v.y],lay=L.map(m=>[m.id,m.type,m.x,m.y,m._sp.h]),nb=L.filter(m=>m!==v&&!m.t.ranged&&m._sp.h!==1).sort((a,b)=>gap(a,v)-gap(b,v)).slice(0,4).map(m=>[m.id,m.type,+gap(m,v).toFixed(2)]);kill(v);W.__ORD=post;let j=log.length,first=null,local=null,acts=0,took=null,stand=null;const preN=u;
 for(let f=1;f<=sec*hz;f++){const was=L.map(m=>m._sp.bk||0);step(0,0,true);const od=watch();if(od)tr.push({f,비킴:L.filter((m,i)=>(m._sp.bk||0)>was[i]).map(m=>[m.id,m.type,+gap(m,v).toFixed(2)])});
  if(!stand){const m=L.find(m=>!m.dead&&!old.includes(m)&&!m.t.ranged&&m._sp.h===1&&S.can(m)&&gap(m,v)<.7);if(m)stand=[f,m.id,m.type]}
  for(;j<log.length;j++){const q=log[j],m=L[q.id];if(q.ranged)continue;acts++;if(old.includes(m))continue;first??=f;if(!took&&gap(q,v)<1.2)took=[f,m.id,m.type,+gap(q,v).toFixed(2)];if(gap(q,v)<.7)local??=f}
  if(hook)hook(f,e,v,old)}
 const near=L.filter(m=>!m.dead&&m!==v).map(m=>[m.id,m.type,+gap(m,v).toFixed(2),m._sp.h,old.includes(m)?1:0]).sort((a,b)=>a[2]-b[2]).slice(0,5);
 return{seed,hz,pre,post,h,vic,lay:trace?lay:undefined,후보:nb,preN,orders,walk,first,local,stand,took,acts,뒤지시:tr,끝가까이:near,min:M.min,wall:M.wall,slide:M.slide}}
module.exports=run;
if(require.main===module)for(let s=+process.argv[2];s<=+process.argv[3];s++)for(const pre of[false,true])for(const post of[false,true])console.log(JSON.stringify(run(s,+process.argv[4],pre,post,process.argv[5])));
