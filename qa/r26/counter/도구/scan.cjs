const run=require('./narrow.cjs');const[ty,hz]=process.argv.slice(2);
for(const deg of [0,22.5,45,60,67.5,90,112.5,135,157.5,180,225,270,315])for(const w of [.56,.7,.85,1,1.15,1.3,1.5])for(const o of [-.9,-.8,-.5,0,.5,.8,.9]){const r=run(ty,+hz,deg,w,o*w,30);if(!r.first)console.log(JSON.stringify([ty,hz,deg,w,+(o*w).toFixed(2),r.h,r.d.toFixed(2),r.ex]))}
