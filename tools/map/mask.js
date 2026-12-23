// 2) 지역 경계 뽑기: 작업폴더에서 node <저장소>/tools/map/mask.js -> mask.json
const h=require('./harness.js'),fs=require('fs');(async()=>{const s=await h.serve(),b=await h.launch(),p=await h.open(b,s);await p.waitForTimeout(1000);
const r=await p.ev(`(()=>{const K=z=>/^솔빛 (?!해협)|이끼|가시덤불|오크 정찰/.test(z)?'sol':/늑대 고원|달빛|은빛/.test(z)?'wolf':/여명|감시탑/.test(z)?'dawn':/거미 숲 \\(남|지하던전 입구/.test(z)?'web2':/거미 숲/.test(z)?'web':/거친 땅/.test(z)?'rough':/오크|바람항/.test(z)?'orc':/용기/.test(z)?'brave':/사막|붉은모래|모래바람|먼 땅/.test(z)?'desert':/서리|빙결|얼어/.test(z)?'ice':/화염|잿불|분화구/.test(z)?'fire':'';
const G=new Array(N*N),kid={'':0};const ks=[''];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=K(zoneOf(i+.5,j+.5));if(!(k in kid)){kid[k]=ks.length;ks.push(k)}G[j*N+i]=kid[k]}
const pr={};for(let j=2;j<N-2;j++)for(let i=2;i<N-2;i++)for(const[a,b]of[[1,0],[0,1]]){const q=j*N+i,q2=(j+b)*N+i+a;if(G[q]==G[q2]||!G[q]||!G[q2])continue;if(solid(i+.5,j+.5)||solid(i+a+.5,j+b+.5)||T[q]==WATER||T[q2]==WATER)continue;const n=[ks[G[q]],ks[G[q2]]].sort().join('-');(pr[n]=pr[n]||[]).push([i,j,T[q]==DIRT||T[q]==STONE||PLKM[q]?1:0])}
const out={};for(const n in pr){const L=pr[n],road=L.filter(e=>e[2]);const cl=[];for(const e of(road.length?road:L)){let c=cl.find(c=>c.some(f=>Math.hypot(f[0]-e[0],f[1]-e[1])<8));if(c)c.push(e);else cl.push([e])}out[n]={n:L.length,road:road.length,cl:cl.map(c=>[c.length,Math.round(c.reduce((s,e)=>s+e[0],0)/c.length),Math.round(c.reduce((s,e)=>s+e[1],0)/c.length)]).sort((a,b)=>b[0]-a[0]).slice(0,6)}}
/* mask rows as rle string */
let rle='',c=G[0],n=0;for(const g of G){if(g==c)n++;else{rle+=c.toString(36)+n+',';c=g;n=1}}rle+=c.toString(36)+n;
const gates=[];for(const q in gateAt){const g=gateAt[q];if(g&&!gates.some(e=>e[0]==g.a[0]&&e[1]==g.a[1]))gates.push([...g.a,...g.b])}
let t='';for(let q=0;q<N*N;q++)t+=String.fromCharCode(97+T[q]);
return JSON.stringify({ks,rle,out,gates,t,froute:FROUTE.pts,aroute:AROUTE.pts,rf:typeof SOLROUTE!='undefined'?SOLROUTE:null})})()`);
fs.writeFileSync('mask.json',r);const d=JSON.parse(r);console.log(d.ks,JSON.stringify(d.out,null,0),JSON.stringify(d.gates));await b.close();s.close()})()
