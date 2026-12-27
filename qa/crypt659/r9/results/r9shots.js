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
console.error('ready '+qa('[KSPR.has({g:P.gender,cls:P.cls,eq:INV.eq},1),!!window.HERO3D]'));for(const [k,[x,y]] of points.entries()){
 if([3,4,5,6,9].includes(k))continue;const w=k===7?412:844,h=k===7?915:390;
 qa('P.x='+x+';P.y='+y+';W='+w+';H='+h+';cv.width=W*2;cv.height=H*2;camFX=null;gJump=1;');
 for(const [v,art] of [[8,trial],[9,trial],...(k===0?[[0,trial]]:[])]){
 window.STAIRS=art;window.Crypt659=v===0?failed:v===8?old:wall;
 qa('GPRE=GJOB=null;GCK.clear();gJump=1;drawZ()');await wait(20);
 for(let step=0;step<2;step++)qa('drawZ()');
 console.error('state '+k+v+' '+qa('[ZM,darkK,GS,P.cls,MVIS.length,cv.width,cv.height]'));
 const png=qa('cv.toDataURL("image/webp",.95)').split(',')[1];
 for(let t=0;t<png.length;t+=8000)console.error("PNG"+k+v+png.slice(t,t+8000));
 }
}
console.error('FINISH OK')
}catch(e){console.error('FINISH '+e.stack)}},300)
