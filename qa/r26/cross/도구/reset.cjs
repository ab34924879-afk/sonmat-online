// 같은 엔진을 이어 쓰며 목록을 비우고 S.set 을 부른다. 0.5초마다 24초까지, 같은 자리. 30단계 안에 예외가 나는가
const {init}=require(process.cwd()+'/out/fresh.cjs');
for(const mode of process.argv[2].split(','))for(let seed=+process.argv[3];seed<=+process.argv[4];seed++){const make=init(mode),bad=[];let n=0;
 for(let at=15;at<=720;at+=15)for(const kill of [0,1]){const e=make(seed);while(e.frame<at)e.step();if(kill){const v=e.L.filter(m=>m._sp&&m._sp.h===1&&!m.t.ranged)[0];if(v)e.kill(v);e.step();e.step()}
  const keep=e.L.map(m=>({...m}));e.L.length=0;e.S.set('e12');n++;for(const m of keep){delete m._sp;m.dead=false;m.st='chase';e.L.push(m)}
  try{for(let j=0;j<30;j++)e.step()}catch(x){bad.push([at,kill,String(x).slice(0,80),x.stack.split('\n')[1].trim().split(' (')[0]])}}
 console.log(JSON.stringify({mode,seed,n,bad:bad.length,ex:bad.slice(0,2)}))}
