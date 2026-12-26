// Check the optimized broad phase against the original live collision test.
// Synthetic geometry, not a live player or server connection.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const c={CROWD:{on:false,width:()=>30},location:{search:'?space=e12'},console};c.window=c;vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(root,'world/spacemeta.js'),'utf8'),c);
const src=fs.readFileSync(path.join(root,'world/space.js'),'utf8');
const end='})();';assert(src.trimEnd().endsWith(end));
vm.runInContext(src.trimEnd().slice(0,-end.length)+`
S.snapshotQA=function(){
  let seed=3711;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let checked=0,free=0,blocked=0;
  for(let scene=0;scene<24;scene++){
    const P={x:scene%2?100.2:-2.6,y:scene%3?100.7:-3.8};
    S.init({P,HW:32,HH:16,free:(x,y)=>!(x>P.x+1.1&&x<P.x+2&&y>P.y-1&&y<P.y+1),
      solid:(x,y)=>hyp(x-P.x+2,y-P.y-2)<.25,height:()=>50});
    ALL.length=AIR.length=FOLK.length=0;BIG=30;
    const make=(type,x,y,capsule=false)=>{const m={type,x,y,t:{},hx:x,hy:y};const q=st(m);q.in=1;
      if(capsule){vec(m,rand()-.5,rand()-.5);q.px=VX;q.py=VY}return m};
    const m=make('orc',P.x+4,P.y),o=make('ogre',P.x+3,P.y+1);ALL.push(m,o);
    for(let i=0;i<36;i++){const q=make(['orc','scorp','gwolf','ogre','orca'][i%5],P.x+10*(rand()-.5),P.y+10*(rand()-.5),true);
      if(i%7===0)q._sp.g=[q.x+.3,q.y-.7,q._sp.px,q._sp.py];
      if(i%11===0)q.dead=true;
      if(i%9===0){q.dead=false;q._sp.air=true;q._sp.g=[q.x+.6,q.y+.3,q._sp.px,q._sp.py];AIR.push(q)}
      ALL.push(q);
    }
    for(let i=0;i<2;i++)FOLK.push(make('_folk',P.x+4*(rand()-.5),P.y+4*(rand()-.5)));
    for(const [skip,shift] of [[null,null],[o,null],[o,[o.x+.8,o.y-.3]]]){
      const snapshot=yieldSnapshot(m,skip,shift);
      for(let i=0;i<500;i++){
        const x=P.x+12*(rand()-.5),y=P.y+12*(rand()-.5),a=yieldClear(m,x,y,skip,shift),b=snapshot(x,y);
        if(a!==b)throw Error('collision mismatch scene '+scene+' at '+x+','+y);
        checked++;if(a)free++;else blocked++;
      }
    }
  }
  return {checked,free,blocked}
};`+end,c);
const r=c.SPACE.snapshotQA();assert(r.free>0&&r.blocked>0);console.log(JSON.stringify({status:'PASS',...r}));
