// Local trial only. No replacement of STAIRS.UP, USTAIR or DPORT.
(function(){
'use strict';
const original=window.STAIRS;
if(!original||new URLSearchParams(location.search).get('stoneSteps')==='0')return;
const {SW,WL,F,B,G,H}=original.UP, cache={},S=3;
const p=(u,v,z=0)=>[32*(u-v),16*(u+v)-z];
const q=(a,b,c,d,z)=>[p(a,c,z),p(b,c,z),p(b,d,z),p(a,d,z)];
const ink='#322923',trim='#ad925e';
function bake(id){
 if(cache[id])return cache[id];
 const c=document.createElement('canvas');c.width=192*S;c.height=212*S;
 const g=c.getContext('2d');g.scale(S,S);g.translate(96,159);g.lineJoin='round';
 let seed=724;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function line(pts,col,w=.7){g.beginPath();for(const pt of pts)g.lineTo(...pt);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 function fill(pts,col,border=ink,w=.55){g.beginPath();for(const pt of pts)g.lineTo(...pt);g.closePath();g.fillStyle=col;g.fill();if(border){g.lineWidth=w;g.strokeStyle=border;g.stroke()}}
 function fade(x,y,u,v,...colors){const a=g.createLinearGradient(x,y,u,v);colors.forEach((t,i)=>a.addColorStop(i/(colors.length-1),t));return a}
 function stone(pts,l,edge=true){
   const t=Math.round(l+rnd()*15-7),warm=rnd()<.47;
   const rgb=k=>'rgb('+(t+k+(warm?10:1))+','+(t+k+1)+','+(t+k+(warm?-7:4))+')';
   const [a,b,d,e]=pts;
   fill(pts,fade(...a,...d,rgb(8),rgb(-8)));
   if(edge)line([a,b],rgb(40),.72);
   g.save();g.beginPath();for(const point of pts)g.lineTo(...point);g.closePath();g.clip();
   // Warm chipped edges and a cooler recess under each stone.
   line([e,d],'#0e10175e',1.25);
   line([a,e],'#d3ba8d42',.65);
   if(rnd()<.18){
     const f=.15+rnd()*.7,x=a[0]+f*(b[0]-a[0]),y=a[1]+f*(b[1]-a[1]);
     line([[x,y],[x+.8,y+1.5],[x-.5,y+2.7],[x+.4,y+4]],'#19181794',.62);
     line([[x+.5,y],[x+1.3,y+1.4]],'#e3d5ac80',.48);
   }
   for(let n=0;n<8;n++){
     const u=rnd(),v=rnd(),x=a[0]+u*(b[0]-a[0])+v*(e[0]-a[0]),y=a[1]+u*(b[1]-a[1])+v*(e[1]-a[1]);
     g.fillStyle=n%3?'#201a183a':'#f3dec635';g.fillRect(x,y,.35+rnd()*1.12,.3+rnd()*.7);
   }g.restore();
 }
 function box(u,v,w,d,z,h,l){
   stone([p(u,v+d,h),p(u+w,v+d,h),p(u+w,v+d,z),p(u,v+d,z)],l);
   stone([p(u+w,v+d,h),p(u+w,v,h),p(u+w,v,z),p(u+w,v+d,z)],l-25);
   stone(q(u,u+w,v,v+d,h),l+35)
 }
 function lamp(u,v,z){
   const [x,y]=p(u,v,z);
   g.save();g.translate(x,y);
   const wick=g.createRadialGradient(0,-4,1,0,-4,8);
   wick.addColorStop(0,'#d6bbffa0');wick.addColorStop(1,'#9270cc00');
   g.fillStyle=wick;g.fillRect(-8,-12,16,16);
   fill([[-4,-1],[4,-1],[2,2],[-2,2]],'#534133');line([[-4,-1],[4,-1]],trim,1.1);
   fill([[-3,-1],[-2,-5],[0,-9],[2,-5],[3,-1]],'#8872bb');
   fill([[-1.5,-1],[0,-6],[1.4,-1]],'#e2d7fa',null);
   line([[-3,-5],[3,-5]],'#443c40',.75);g.restore()
 }
 function footing(){
   const a=g.createRadialGradient(0,3,4,0,3,83);
   a.addColorStop(0,'#090809dd');a.addColorStop(.59,'#09070aa0');a.addColorStop(1,'#09070a00');
   g.save();g.scale(1,.48);g.fillStyle=a;g.fillRect(-84,-84,168,174);g.restore();
   for(let i=0;i<12;i++){
     const u=(i%2?1:-1)*(.87+rnd()*.19),v=rnd()*1.5-.76;
     const [x,y]=p(u,v);
     fill([[x-5,y],[x-2,y-1],[x,y-2],[x+2,y-1],[x+5,y],[x+2,y+1],[x-2,y+1]],'#20231ac4',null);
     line([[x-3,y],[x-1,y-.8],[x+2,y-.35]],'#797951a8',.7)
   }
   for(let i=0;i<17;i++){
     const u=(i%2?1:-1)*(.85+rnd()*.36),v=rnd()*1.76-.88;
     const [x,y]=p(u,v);
     fill([[x-2,y],[x-1,y-1-rnd()*2],[x+3,y-1],[x+4,y+.6],[x,y+1]],i%3?'#504f4b':'#393934');
   }
 }
 function gate(){
   // Project the arch stones onto the same upright plane as the upper landing.
   const base=p(0,B,H);
   for(let n=0;n<10;n++)box(-WL,G,WL*2,B-G,n*10,(n+1)*10,66);
   box(-.57,G-.02,1.14,B-G+.06,99,103,90);
   for(const sign of [-1,1]){
     const u=sign>0?.54:-.86;
     for(let i=0;i<9;i++)box(u,G-.06,.32,B-G+.17,i*11,(i+1)*11,79);
     box(u-.035,G-.11,.39,.46,86,89,101);
     box(u-.045,G-.12,.41,.48,98,103,98);
     box(u+.01,G-.06,.30,.35,103,105,107);
   }
   g.save();g.translate(...base);g.transform(1,.5,0,1,0,0);
   const pt=(r,i)=>[-Math.cos(Math.PI*i/11)*r,-27-Math.sin(Math.PI*i/11)*r];
   const hole=[[-15.6,0]];for(let i=0;i<=11;i++)hole.push(pt(15.6,i));hole.push([15.6,0]);
   fill(hole,fade(0,-41,0,0,'#0d0e13','#17161f','#47424c'));
   for(let i=0;i<4;i++){const w=12-i*.9;line([[-w,-1-4*i],[w,-1-4*i]],['#918779','#635e59','#48444b','#34303d'][i],1.8)}
   for(let i=0;i<11;i++){
     const key=i===5,r=key?22:20.4;
     stone([pt(r,i),pt(r,i+1),pt(15.6,i+1),pt(15.6,i)],key?146:111);
   }
   for(const sign of [-1,1]){
     const u=15.6*sign;
     for(let k=0;k<4;k++)stone([[u,-(k+1)*6.75],[u+sign*4.8,-(k+1)*6.75],[u+sign*4.8,-k*6.75],[u,-k*6.75]],96);
     line([[u,-26],[u,0]],'#403b38',1);
     line([[u,-27],[u+sign*6,-27]],trim,1.4)
   }
   fill([[-2,-43],[0,-46],[2,-43],[0,-40]],'#ac91cb','#483834');
   g.restore()
 }
 function side(sign){
   const a=sign>0?SW:-WL,b=a+WL-SW;
   const h=v=>12+(F-v)/(F-B)*(H-2);
   const wall=u=>[p(u,B,h(B)),p(u,F,h(F)),p(u,F),p(u,B)];
   const u=b;
   fill(wall(u),'#25252a');
   g.save();g.clip();
   for(let n=0;n<10;n++)for(let j=0;j<5;j++){
     const v=B-.33+(n%2)*.24+j*.49;
     stone([p(u,v,n*7+7),p(u,v+.49,n*7+7),p(u,v+.49,n*7),p(u,v,n*7)],sign>0?57:75);
   }
   g.restore();
   for(let i=0;i<5;i++){
     const v=B+(F-B)*i/5,w=v+(F-B)/5;
     stone([p(a,v,h(v)),p(b,v,h(v)),p(b,w,h(w)),p(a,w,h(w))],112);
     line([p(b,v,h(v)-3),p(b,w,h(w)-3)],'#857457',1)
   }
   const x=(a+b)/2;
   box(x-.185,F-.23,.37,.36,0,6,69);
   box(x-.14,F-.2,.28,.28,6,18,80);
   box(x-.18,F-.24,.36,.36,18,21,96);
   lamp(x,F-.06,22)
 }
 function up(){
   footing();
   for(let i=0;i<4;i++)stone(q(-.83+i*.415,-.415+i*.415,F,F+(.24+.13*rnd()),.3),78);
   gate();side(-1);
   for(let k=7;k>=0;k--){
     const v=F-(F-B)*k/8,b=v-(F-B)/8,z=(k+1)*H/8;
     const cut=(k%2?.19:-.17);
     for(const [a,c] of [[-SW,cut],[cut,SW]]){
       stone([p(a,v,z),p(c,v,z),p(c,v,z-H/8),p(a,v,z-H/8)],62);
       stone(q(a,c,b,v,z),123)
     }
     line([p(-SW,v,z),p(SW,v,z)],'#c4b89f',1.02);
     if(k===2||k===6)line([p(-.19,b,z),p(-.15,v-.06,z),p(-.2,v,z)],'#514945',.68)
   }
   g.drawImage(bake('rail'),-96,-159,192,212)
 }
 function down(){
   footing();
   const A=.84;
   fill(q(-A,A,-A,A,0),'#09090d');
   g.save();g.clip();
   for(let n=0;n<7;n++)for(let j=0;j<5;j++){
     const v=-1.2+j*.52+(n%2)*.25;
     stone([p(-A,v,-n*6),p(-A,v+.52,-n*6),p(-A,v+.52,-n*6-6),p(-A,v,-n*6-6)],Math.max(21,67-10*n));
   }
   // Start at the existing far lip. Each following nosing descends toward +v.
   for(let i=0;i<9;i++){
     const v=-A+i*.173,z=-1-i*3.15,a=-A+.05,b=A-.05;
     const L=Math.max(26,147-i*15);
     fill([p(a,v,z),p(b,v,z),p(b,v,z+3.15),p(a,v,z+3.15)],i<3?'#312e30':'#18171b');
     stone([p(a,v,z),p(b,v,z),p(b,v+.173,z),p(a,v+.173,z)],L,false);
     line([p(a,v+.173,z),p(b,v+.173,z)],'rgba(233,218,184,'+(.76-i*.09)+')',1.06);
     line([p(i%2?.2:-.3,v,z),p(i%2?.2:-.3,v+.173,z)],'#191720a6',.65)
   }
   g.fillStyle=fade(13,-8,-9,14,'#05060b00','#09081035','#04030be8');g.fillRect(-64,-40,128,90);
   g.restore();
   for(const side of [-1,1]){
     const a=side<0?-1.04:A;
     for(let n=0;n<6;n++){
       const v=-A+n*.28;
       box(a,v,.2,.28,0,side<0?6:3,86)
     }
   }
   // Flush paving only across the two open ends. No front parapet.
   for(let k=0;k<4;k++){
     const a=-A+k*.42;
     stone(q(a,a+.42,-1.03,-A,0),101);
     stone(q(a,a+.42,.49,1.05,0),82)
   }
 }
 if(id==='left'||id==='right'){
   const side=id==='left'?-1:1;
     const u=side*.95;
     box(u-.16,-.99,.32,.33,0,12,75);
     box(u-.19,-1.02,.38,.38,12,15,98);
     lamp(u,-.83,16)
 }else if(id==='rail')side(1);else if(id===32)up();else down();
 return cache[id]=c
}
function blit(ctx,id,X,Y){ctx.drawImage(bake(id),X-96,Y-159,192,212)}
window.saveCryptPart=bake;window.STAIRS={...original,
 draw(ctx,o,th,X,Y,t,lights,opt){
   if(th!==1||opt?.plain||(o!==31&&o!==32))return original.draw(...arguments);
   blit(ctx,o,X,Y);return o===32?Y+16*G-138:Y-30
 },
 rail(ctx,th,X,Y,t){if(th!==1)return original.rail(...arguments);blit(ctx,'rail',X,Y)},
 warm(o,th){if(th===1&&(o===31||o===32))bake(o);else original.warm(...arguments)}
};
})();
