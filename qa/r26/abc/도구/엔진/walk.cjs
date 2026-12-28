const fs=require('fs'),scene=require('./scene.cjs');
const rows=fs.readFileSync('r/bossduel-걷기-고침안.jsonl','utf8').trim().split('\n').map(JSON.parse);
for(const row of rows)for(const h of row.검밖기록){
 const {S,P,mobs,step,put,env,rangeP,dist}=scene(1,30,1);
 env.hurt=()=>{};[P.x,P.y]=h.기사;
 const o=h.막는앞줄;
 for(const [k,[x,y]] of [[row.종류,h.우두머리],[o.종류,o.자리]])put(k,Math.atan2(y-P.y,x-P.x),Math.hypot(x-P.x,y-P.y));
 const [m,b]=mobs;m.bossUp=true;m.lastHit=m.upAt=Date.now();m.skCd=99;
 step();[m.x,m.y]=h.우두머리;[b.x,b.y]=o.자리;
 const flag=S.barred(m)===b,D=Math.hypot(m.x-P.x,m.y-P.y),margin=rangeP(m)-.05-dist(P,m);
 let contact=null,min=10,ratio;
 for(let j=0;j<=2000;j++){
 const t=j/2000;m.x=h.우두머리[0]*(1-t)+P.x*t;m.y=h.우두머리[1]*(1-t)+P.y*t;
 ratio=S.sep(m,b)/S.need(m,b);min=Math.min(min,ratio);
 if(rangeP(m)-.05>=dist(P,m)){contact=t*D;break}
 }
 console.log(JSON.stringify({kind:row.종류,angle:row.방향,hz:row.간격,...h,flag,margin,contact,min,ratio,shapes:[S.shape(m),S.shape(b)]}))
}
