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
qa('W=844;H=390;cv.width=1688;cv.height=780;window.showM=drawMob;window.pixels=()=>ctx.getImageData(0,0,1688,780).data')
for(const [x,y] of [[125.5,563.5],[76.5,555.5],[169.5,556],[72.9,561.5],[130,561]]){
 const rec=[];
 for(const v of [9,10]){
 window.Crypt659=v===9?old:wall;
 qa('P.x='+x+';P.y='+y+';camFX=null;GPRE=GJOB=null;GCK.clear();gJump=1;drawZ();drawZ();drawZ()')
 const a=qa('pixels()'), mobs=qa('MVIS.filter(m=>!m.dead&&["skel2","wraith2"].includes(m.type)).map(m=>[m.type,...iso(m.x,m.y).map(n=>Math.round(n*2*ZM))])');
 const b=qa('drawMob=()=>{};drawZ();drawMob=showM;pixels()');
 rec.push({a,b,mobs})
 }
 const l=(a,i)=>.299*a[i]+.587*a[i+1]+.114*a[i+2];
const floorSamples=qa(`(()=>{
 const a=[];
 for(let j=Math.floor(P.y)-11;j<P.y+11;j++)for(let i=Math.floor(P.x)-11;i<P.x+11;i++){
  if(!DUN[j*N+i]||T[j*N+i]===CAVE||O[j*N+i])continue;
  const [x,y]=iso(i+.5,j+.5).map(n=>Math.round(n*2*ZM));
  if(x<31||x>=1657||y<14||y>=766)continue;
  a.push([x,y])
 }
 return a})()`);
const values=rec.map(({b})=>{let sum=0,n=0;
 for(const [u,v] of floorSamples)for(let y=v-9;y<=v+9;y++)for(let x=u-18;x<=u+18;x++){
 const i=(y*1688+x)*4;sum+=l(b,i);n++}
 return [sum/n,n]});
console.error('FLOOR '+JSON.stringify([x,y,values]))
 for(const [t,u,v] of rec[0].mobs){
 if(u<23||u>=1665||v<90||v>=780)continue;
 let sum=[0,0],n=0;
 for(let j=v-85;j<v-8;j++)for(let k=u-21;k<=u+21;k++){
 const i=(j*1688+k)*4;
 const d=rec.map(({a,b})=>Math.abs(l(a,i)-l(b,i)));
 if(Math.max(...d)<5)continue;
 n++;sum[0]+=d[0];sum[1]+=d[1]
 }
 if(n>120)console.error('METRIC '+JSON.stringify([x,y,t,u,v,n,...sum.map(a=>a/n)]))
 }
}
console.error('FINISH OK')
}catch(e){console.error('FINISH '+e.stack)}},300)
