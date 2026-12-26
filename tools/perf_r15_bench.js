// R15 synthetic placement ABBA using the exact game terrain query code and
// the synthetic terrain providers from terrain_r13_test.js. Not a live-game FPS test.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const baseDir=process.argv[2],candidateDir=process.argv[3]||path.join(__dirname,'..');if(!baseDir)throw Error('Supply a checked-out R14 directory');
const read=(p,f)=>fs.readFileSync(path.join(p,f),'utf8');
const base=read(baseDir,'fieldfx/drop2.js'),d=read(candidateDir,'fieldfx/drop2.js'),gear=read(candidateDir,'fieldfx/gearmark.js'),meta=read(candidateDir,'art/drops/meta.js'),s=read(candidateDir,'index.html'),f=read(candidateDir,'tools/terrain_r13_test.js');
const get=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<i)throw Error(a);return s.slice(i,j).trim()};
const env=f.slice(f.indexOf("const env=`")+11,f.indexOf("`;\n\nfunction boot"));
const terrain=env+get('function solid(x,y)','const town0=')+'\n'+get('const town=(x,y)=>','\n')+'\n'+get('const T13N=','\nconst POSTS=')+'\nreturn {free,phase:window.phase,stats:window.stats};';
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r=rng(1052),scenes=[];
const kinds=['sword','shield','helm','hpot','mpot','other','gold'];
for(let i=0;i<450;i++){let a=[],n=[12,40,80,160,300][i%5],spread=[.45,1.2,2.5,7][i%4],x=70+r()*20,y=70+r()*20;for(let j=0;j<n;j++){let k=kinds[j%7],rad=i%4===0||j%3===0?spread:20+r()*30;a.push({id:j,x:x+(r()-.5)*2*rad,y:y+(r()-.5)*2*rad,k:k==='hpot'?'pot':k==='mpot'?'mpot':k==='gold'?'gold':'item',it:k,gr:['sword','shield','helm','other'].includes(k)?1:0,lay:j%11===0?1:0,t:.3})}
 let k=kinds[i%7];a.push({id:n,x,y,k:k==='hpot'?'pot':k==='mpot'?'mpot':k==='gold'?'gold':'item',it:k,gr:['sword','shield','helm','other'].includes(k)?1:0,lay:0,t:.2});scenes.push(a)}
function run(name){let R=rng(1),math=Object.create(Math);math.random=()=>R();const w={};new Function('window',meta)(w);new Function('window','location','document',gear)(w,{search:''},null);
 const src=(name==='base'?base:d).replace(/\}\)\(\);\s*$/, 'window.qa=(d,drops,W,IT)=>{IT0=IT;place(d,drops,W)};})();');
 new Function('window','location','localStorage','Image','Math','GEARMK',src)(w,{search:''},{getItem:()=>null,setItem:()=>{}},function(){},math,w.GEARMK);
 const T=new Function('window',terrain)({R8PERF:true,R10T:true,R13T:true});let ok=0,hash=2166136261;
 const IT=k=>k==='sword'?{slot:'w',kind:'sword',hands:1}:k==='shield'?{slot:'sh'}:k==='helm'?{slot:'h'}:{slot:'body'};
 const start=Date.now();for(let j=0;j<scenes.length;j++){R=rng(777+j);T.phase(j);let a=scenes[j].map(o=>({...o})),x=a[a.length-1];w.qa(x,a,{ok:(x,y)=>{ok++;return T.free(x,y,.22)},okPure:true},IT);for(const v of [x.x,x.y,R()]){const words=new Uint32Array(new Float64Array([v]).buffer);hash=Math.imul(hash^words[0],16777619);hash=Math.imul(hash^words[1],16777619)}}return {name,ms:Date.now()-start,hash:hash>>>0,ok,terrain:T.stats()}}
run('base');run('candidate');const out=['base','candidate','candidate','base'].map(run);if(!out.every(x=>x.hash===out[0].hash))throw Error('different trace');console.log(JSON.stringify(out));