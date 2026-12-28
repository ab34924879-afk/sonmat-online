const wait=t=>new Promise(r=>nativeTimer(r,t)),send=(name,body)=>fetch('/'+name,{method:'POST',body})
for(let t=0;t<180;t++){if(qa('KSPR.has({g:P.gender,cls:P.cls,eq:INV.eq},1)')&&Crypt659.ready()&&'ghoul skel wraith skull zombie dknight banshee'.split(' ').every(m=>MOBART.ready(m)&&MOBART.ready(m+'2')))break;await wait(80)}
console.error(qa('JSON.stringify([MOBILE,GDRAIN,Crypt659.ready(),W,H,GS,KSPR.has({g:P.gender,cls:P.cls,eq:INV.eq}),MOBART.ready("skel2")])'))
qa("drawZ()");await wait(150);qa('drawZ();drawZ()')
console.error(qa('JSON.stringify([GS,ZM,GCK.size,camX,camY,!!HREC])'))
const snap=async name=>send(name+'.webp',await new Promise(r=>qa("cv").toBlob(r,'image/webp',.97)))
if(!rounds)await snap('scene')
qa(`for(const k of ['gDone','gPaint','gMake','gStep','gDrain','gStart','drawZ']){const f=eval(k);const wrap=function(...a){const t=performance.now();try{if(k==='gDone')timers.completed=a[0].k;return f(...a)}finally{timers[k]=(timers[k]||0)+performance.now()-t}};eval(k+'=wrap')}`)
let last=0,all=[]
window.tick=n=>{let t=performance.now();timers[n]=t-last;last=t}
for(let i=0;i<rounds;i++){
 if(window.pair)await send('sync'+i+'.json','{}')
 window.timers={}
 qa('P.x=125.5;P.y=563.5;P.vx=3;P.vy=0;gJump=1;GCK.clear();GJOB=GPRE=GPARK=null;camFX=null;drawZ()')
 for(let k=0;k<300;k++){
 window.timers={i,k:k+1,stamp:performance.timeOrigin+performance.now()};last=performance.now()
 qa('P.x='+(125.5+k*.05)+';drawZ()');tick('post')
 all.push(timers);if(k%30===0)await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();c.port2.close();r()};c.port2.postMessage(0)})
 }
 console.error('trial '+i+' '+Math.max(...all.slice(-300).map(x=>x.drawZ)))
}
await send('data.json',JSON.stringify(all))
