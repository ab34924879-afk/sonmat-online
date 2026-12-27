// Offline art sheet. Grid of 64-unit cells painted at 2x.
const cv=document.querySelector('canvas'),g=cv.getContext('2d'),img=new Image();
let seed=461;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function path(p){g.beginPath();for(const [x,y] of p)g.lineTo(x,y);g.closePath()}
function poly(p,c){path(p);g.fillStyle=c;g.fill()}
function line(p,c,w=1){g.beginPath();for(const [x,y] of p)g.lineTo(x,y);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function tex(p,c,alpha=.45){
 poly(p,c);g.save();g.clip();g.globalAlpha=alpha;g.drawImage(img,r()*480,r()*480,220,220,0,0,64,64);g.restore()
}
function cell(n){g.setTransform(2,0,0,2,n%6*128,Math.floor(n/6)*128)}
img.onload=()=>{
 for(let n=0;n<6;n++){
  cell(n);
  const pts=[[2,16],[7,7+r()*5],[22,3+r()*5],[29,6],[49,4+r()*6],[62,12],[61,39+r()*10],[46,55+r()*6],[28,59],[11,53],[4,44]];
  tex(pts,'#282535',.52);g.save();path(pts);g.clip();
  poly([[1,14],[12,19],[28,19],[45,13],[63,15],[61,2],[6,1]],'#978c7466');
  poly([[46,15],[61,11],[62,55],[32,62],[39,44]],'#16142280');
  poly([[0,42],[17,37],[29,43],[43,36],[62,30],[64,64],[0,64]],'#0e0f19ab');
  for(let k=0;k<9;k++){const x=r()*54,y=12+r()*36;line([[x,y],[x+6,y-2],[x+9,y-1],[x+19,y-4]],k%2?'#11111a94':'#99867570',r()*2)}
  line([[1,16],[14,20],[26,19],[33,22],[50,14],[61,16]],'#a3947e96',1.8);
  g.restore();
 }
 for(let n=0;n<3;n++){
  cell(n+6);
  const p=[[19,2],[44,2],[47,5],[47,52],[45,54],[46,59],[42,62],[19,62],[16,58],[16,7]];
  poly(p,'#0d0b12');g.save();path(p);g.clip();
  g.fillStyle=['#514b4a','#454145','#49474a'][n];g.fillRect(16,2,31,60);
  for(let k=0;k<1850;k++){g.fillStyle=r()<.5?'#deceb829':'#100e1d46';g.fillRect(16+r()*31,2+r()*60,.45+r(),.4+r()*.6)}
  line([[17,58],[17,7],[20,3],[43,3]],'#988871',2);
  line([[46,4],[46,56],[42,61],[18,61]],'#201b24',2.4);
  for(let x of [20,43])line([[x,9],[x,55]],'#201c26a0',.9);
  if(!n){
    let p=[];for(let a=0;a<16;a++){let t=a*Math.PI/8,k=a%2?.26:a%4?.62:1;p.push([31.6+10*k*Math.sin(t),31-20*k*Math.cos(t)])}
    poly(p.map(([x,y])=>[x+.7,y+1.3]),'#a19079');poly(p,'#211f27');poly([[31,15],[32,31],[26,32],[30,29]],'#70645a')
  }
  if(n===1){
    line([[22,16],[30,19],[28,27],[37,32],[35,35],[48,43]],'#b49c7966',3);
    line([[12,11],[30,18],[28,27],[37,32],[35,35],[48,43]],'#151420',2);
    line([[29,25],[23,30],[26,42],[18,47]],'#191621',1);
    poly([[47,33],[41,39],[43,46],[48,50]],'#15121a')
  }
  for(let k=0;k<17;k++){let x=r()<.5?16:44,y=r()*60;poly([[x,y],[x+3,y+1],[x+1,y+3]],'#2a252990')}
  g.restore()
 }
 for(let n=9;n<12;n++){
  cell(n);const p=[];for(let k=0;k<17;k++){const t=k*6.283/17,d=12+r()*14;p.push([32+d*Math.cos(t),32+d*Math.sin(t)])}
  tex(p,'#30241f',.2);line(p.slice(7,15),'#15141b',1.8);
  for(let k=0;k<68;k++){const t=r()*6.283,d=r()*29,x=31+d*Math.cos(t),y=32+d*Math.sin(t),a=.45+r()**4*5;
   poly([[x-a,y],[x,y-a],[x+a,y],[x+.3*a,y+a*1.4],[x-a,y+a]],'#17151a');
   poly([[x-a,y],[x,y-a],[x+a,y],[x+.3*a,y+.5*a]],k%3?'#635545':'#847461')}
 }
 for(let n=0;n<12;n++){
  cell(n+12);const lit=n>=6;
  g.fillStyle='#191822';g.fillRect(0,0,64,62);
  for(let row=0;row<4;row++){
   let x=0,y=[0,15,30,45][row],h=row===0?14:13;
   while(x<64){let w=Math.min(64-x,x===0&&row>0?16+r()*47:64);
    const a=x+.6,b=x+w-.5;
    tex([[a,y+2],[a+2,y],[b,y],[b,y+h-1],[b-2,y+h],[a,y+h]],row===0?(lit?'#837b71':'#635f60'):(lit?'#666361':'#454553'),.52);
    line([[a,y+h-1],[a,y+2],[a+2,y+1],[b-1,y+1]],lit?'#aaa18b':'#847a70',1.3);
    if(r()<.5)line([[a+6,y],[a+9,y+5],[a+7,y+7],[a+12,y+12]],'#201b23af',1);
    x+=w
   }
  }
  g.fillStyle='#161420';g.fillRect(0,12,64,3);g.fillStyle=lit?'#978573':'#78706b';g.fillRect(0,10,64,2)
 }
 const str=cv.toDataURL('image/webp',.96).split(',')[1];for(let k=0;k<str.length;k+=6000)console.error('ATLAS'+str.slice(k,k+6000));console.error('FINISH OK')
};img.src='art/crypt659r8/stone.webp';
