for(const [n,x,y,w,h] of [['bend',125.5,563.5,844,390],['steps',169.5,556,844,390],['cemetery',174,591,844,390],['port',167.5,551.5,412,915],['hall',72.9,561.5,844,390],['desk',76.5,555.5,1366,768]]){
 qa('P.x='+x+';P.y='+y+';W='+w+';H='+h+';DPR='+(w>1000?1:2)+';cv.width=W*DPR;cv.height=H*DPR;camFX=null;gJump=1;GPRE=GJOB=GPARK=null;GCK.clear();drawZ();drawZ();drawZ()')
 await snap(n)
}
if(qa('MOBILE')){
qa('DPR=2;W=844;H=390;cv.width=1688;cv.height=780;window.showM=drawMob;window.pixels=()=>ctx.getImageData(0,0,1688,780).data')
const records=[]
for(const [x,y] of [[125.5,563.5],[76.5,555.5],[169.5,556],[72.9,561.5],[130,561]]){
 qa('P.x='+x+';P.y='+y+';camFX=null;GPRE=GJOB=null;GCK.clear();gJump=1;drawZ();drawZ();drawZ()')
 const a=qa('pixels()'), mobs=qa('MVIS.filter(m=>!m.dead&&["skel2","wraith2"].includes(m.type)).map(m=>[m.type,...iso(m.x,m.y).map(n=>Math.round(n*2*ZM))])')
 const b=qa('drawMob=()=>{};try{drawZ()}finally{drawMob=showM};pixels()')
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
 let sum=0,n=0
 for(const [u,v] of floorSamples)for(let j=v-9;j<=v+9;j++)for(let i=u-18;i<=u+18;i++){sum+=l(b,(j*1688+i)*4);n++}
 const samples=[]
 for(const [t,u,v] of mobs){
 if(u<23||u>=1665||v<90||v>=780)continue
 const d=[]
 for(let j=v-85;j<v-8;j++)for(let k=u-21;k<=u+21;k++){const i=(j*1688+k)*4;d.push(Math.round(Math.abs(l(a,i)-l(b,i))*100))}
 samples.push({t,u,v,d})
 }
 records.push({x,y,mean:sum/n,samples})
}
await send('light.json',JSON.stringify(records))
}
