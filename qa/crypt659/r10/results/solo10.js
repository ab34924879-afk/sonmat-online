const trial=STAIRS,wall=Crypt659;
const wait=ms=>new Promise(res=>nativeTimer(res,ms));
nativeTimer(async()=>{try{
qa('setLayer(1);P.cls="knight";P.gender="m";P.lv=39;P.vx=P.vy=0;GINIT=1;GS=1.2;darkK=1;frameDt=.016;DPR=2;MZ=1;time=5;INV.eq.w="w_knight+3";P.hp=400;P.last=5;P.nm="QA";');
document.body.classList.add('touch');
console.error('assets '+performance.getEntriesByType('resource').filter(e=>e.name.includes('crypt659r4')).map(e=>e.name));console.error('geometry '+(trial.UP===initial.UP)); for(const t of [31,32]){let start=performance.now();trial.warm(t,1);console.error('bake '+t+' '+(performance.now()-start))};for(let r=0;r<100&&(!old.ready()||!wall.ready()||!failed.ready());r++)await wait(60);if(!old.ready()||!wall.ready())throw Error('atlas'); const points=[[125.5,563.5],[76.5,555.5],[169.5,556],[165.5,506.62],[165.5,508.25],[168.5,552.1],[163.5,506.5],[167.5,551.5],[72.9,561.5],[130,561]];
qa('KSPR.has({g:P.gender,cls:P.cls,eq:INV.eq},1)');const kinds=["ghoul","skel","wraith","skull","zombie","dknight","banshee",'banshee2','dknight2','ghoul2','skel2','skull2','wraith2','zombie2'];
for(const t of kinds)MOBART.sheets(t);
for(let t=0;t<60&&(!kinds.every(m=>MOBART.ready(m))||!qa('KSPR.has({g:P.gender,cls:P.cls,eq:INV.eq})'));t++)await wait(125);
if(!kinds.every(m=>MOBART.ready(m)))throw Error('missing art');
if(!trial.downLayers([],0,0,0))throw Error("not ready");
if(!window.HERO3D)window.HERO3D={frame:()=>null};
qa('W=844;H=390;cv.width=1688;cv.height=780;P.x=125.5;P.y=563.5;P.vx=3;P.vy=0;camFX=null;gJump=1;window.timers={};')
qa(`for(const k of ['gDone','gPaint','gMake','gStep','gDrain','gStart','drawZ']){const f=eval(k);const wrap=function(...a){const t=performance.now();try{if(k==='gDone')timers.completed=a[0].k;return f(...a)}finally{timers[k]=(timers[k]||0)+performance.now()-t}};eval(k+'=wrap')}`)
for(const version of [10, 10, 10, 10, 10, 10, 10, 10, 10, 10]){
 window.Crypt659=wall;
 qa('P.x=125.5;P.y=563.5;gJump=1;GCK.clear();GJOB=GPRE=GPARK=null;camFX=null;drawZ()')
 const frames=[];
 for(let k=0;k<300;k++){
  qa('P.x='+(125.5+k*.05)+';window.timers={};drawZ()');
  frames.push({...timers,...qa('({pending:GJOB?.k,cache:GCK.size})')});if(k%30===0)await wait(1)
 }
 for(let z=0;z<300;z+=20)console.error('WALK '+JSON.stringify([version,z,frames.slice(z,z+20)]))
}
console.error('FINISH OK')
}catch(e){console.error('FINISH '+e.stack)}},300)
