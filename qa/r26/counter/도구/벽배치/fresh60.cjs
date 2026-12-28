const fs=require('fs'),encounter=require('../src/lab.js'),src=['mobsize','spacemeta','orca','flow24','space'].map(k=>fs.readFileSync('src/world/'+k+'.js','utf8')).join('\n;\n');
const flags={L1:'&r26size=1&r28order=1&r28lane=1',L2:'&r26size=1&r28order=1&r28lane=2',L4:'&r26size=1&r28order=1&r28lane=4',L6:'&r26size=1&r28order=1&r28lane=6',NOPATH:'&r26size=1&r28order=1&r28lane=0',HY:'&r26size=1&r28order=1',S26:'&r26size=1',E12:'',R25:'',P1:'&palFill=1',P2:'&palFill=2',noOrder:'&palFill=2&p2off=order',noBoth:'&palFill=2&p2off=push,retry',noRetry:'&palFill=2&p2off=retry',noPush:'&palFill=2&p2off=push'};
function init(mode){const boot=Function("const location={search:'?space=e12"+flags[mode]+"'},window={location,CROWD:{on:false},ORCA_DEFAULT:3,R15FX:true};\n"+src+"\nreturn window");return (seed,kind='mix',n=40,hz=30,walls=false)=>encounter(boot,{seed,kind,n,hz,walls})}
function assess(e,seed,mode,hz=30){
 const {L,S,log,M,step,kill,gap}=e;let orders=[],u=0,walk=0;
 const watch=()=>{let n=S.stat.p2order||0;if(n>u){orders.push(e.frame);u=n}};
 for(let i=0;i<14*hz;i++){let before=L.map(m=>({x:m.x,y:m.y}));step();watch();if(i>=10*hz)for(let m of L)if(!m.t.ranged)walk+=gap(m,before[m.id])}
 const old=L.filter(m=>m._sp.h===1&&!m.t.ranged).sort((a,b)=>gap(a)-gap(b)),v=old[0];if(!v)return {seed,mode,empty:true};
 const pos=[v.id,v.x,v.y],pre=u;kill(v);
 let j=log.length,who=null,arr=null,hit=null,local=null,first=null,acts=0;
 for(let f=1;f<=6*hz;f++){step(0,0,true);watch();
 if(!who)for(const m of L)if(!m.dead&&!old.includes(m)&&!m.t.ranged&&m._sp.h===1&&S.can(m)&&gap(m,v)<.7){who=m;arr=f;break}
 for(;j<log.length;j++){let h=log[j];if(h.ranged)continue;acts++;if(old.includes(L[h.id]))continue;first??=f;if(gap(h,v)<.7){local??=f;if(who?.id===h.id)hit??=f}}
 }
 return {seed,mode,hz,pos,vic:v.type,pre,orders,walk,arr,hit,local,first,acts,heir:S.stat.p2heir||0,push:S.stat.p2push||0,again:S.stat.p2again||0,lost:S.stat.p2lost||0,...M}
}
if(require.main===module){for(let mode of process.argv[2].split(',')){let make=init(mode);for(let seed=+process.argv[3];seed<=+process.argv[4];seed++)console.log(JSON.stringify(assess(make(seed,"mix",40,+process.argv[5]||30),seed,mode,+process.argv[5]||30)))}}
module.exports={init,flags,src,assess};
