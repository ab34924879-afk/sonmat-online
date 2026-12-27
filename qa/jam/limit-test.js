/* 마주 보는 두 마리를 목록 맨 앞과 맨 뒤에 두고 비교한다. 통로 목록 밖, 원래 예산 0.4ms, 세 번씩.
   node limit-test.js [observer.js 경로] [마릿수,...] */
global.window=global;const file=require('path').resolve(process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:__dirname+'/observer.js');require(file);
const Ns=(process.argv[3]||'40,41,42,81,121,201,301').split(',').map(Number),mk=(x,y,hx,hy)=>({x,y,hx,hy,st:'return',type:'slime',ak:0,hs:0,jz:0});
/* 외길 하나와 넓은 방. 나머지는 방 안에 떨어져 서 있다 */const free=(x,y)=>x>=20&&x<=30&&y>=20&&y<=30||x>30&&x<36&&Math.abs(y-25)<=.2||x>=36&&x<=62&&y>=4&&y<=50;
const run=(n,front)=>{const pair=[mk(32.8,25,42,25),mk(33.4,25,24,25)],rest=[];for(let i=0;i<n-2;i++){const c=i%20,r=i/20|0;rest.push(mk(37+c*1.05,12+(r<9?r:r+6)*1.05,37+c*1.05,46))}const L=front?[...pair,...rest]:[...rest,...pair];const J=JAM({budget:.4,mobs:L,P:{x:44,y:25},free,meta:{slime:{ground:20}},passes:[]});for(let i=0;i<40*60;i++)J.step(1/60);const R=J.end();return R};
let bad=0;for(const n of Ns){const o={앞:[],뒤:[]};let w=0,g=0;for(let k=0;k<3;k++)for(const s of['앞','뒤']){const R=run(n,s==='앞');o[s].push(R.교착?R.사건.map(e=>e.초).join('+'):'0건');w=Math.max(w,R.판정못한비율);g=Math.max(g,R.오래못본몬스터||0)}const all=[...o.앞,...o.뒤],ok=all.every(v=>v!=='0건'&&Math.abs(v-all[0])<=1);if(!ok)bad++;console.log(ok?'같음':'다름',n+'마리','앞',o.앞.join(' '),'| 뒤',o.뒤.join(' '),'| 못봄',w,'오래못본',g)}
if(file.endsWith('/observer.js')&&!process.argv[2])process.exitCode=bad?1:0;
