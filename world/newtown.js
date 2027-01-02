/* 손맛 온라인 · 새 여명의 마을 (B-061): 넓힌 마을, 결투장 자리, 마을 밖 비행장.
   빌드 534부터 기본으로 켜짐. 주소에 ?newtown=0 을 붙이면 예전 마을로 돌아갑니다 (기억하지 않음).
   apply()는 몬스터를 모두 놓은 뒤에 불립니다: 지도와 몬스터 자리를 예전 마을로 다 만든 다음 마을 칸만 새 배치로 바꾸므로, 켜도 몬스터 자리와 수가 같습니다.
   상점·가격·저장·Firebase·비행선 시간과 요금·결투(PvP)는 건드리지 않습니다. 결투장은 그림과 바닥만 있습니다.
   index.html의 T, O, id, iso, DW, AP 등은 apply(E)로, 매 프레임 바뀌는 값은 push(list,V)로 받습니다. 좌표는 광장 가운데 칸(OLDC,OLDC)에서 잰 칸 수입니다. */
window.NEWTOWN=(()=>{'use strict';
let T,O,N,id,iso,hash,STONE,DIRT,GR,WATER,SAND,OLDC,DW,AP,DOCKZ,BLD,DWB,bldAt,NPCS,W=0,H=0,NK=0,lights=null;
/* 결투장 크기: 북쪽 문은 그대로 두고 남쪽과 동쪽으로 넓힌다. L 그림을 양옆으로 벌린 폭, k·p·y 옆면·앞 불기둥·계단이 내려온 폭, o 앞 불기둥까지 벌린 폭, G 칸으로 늘어난 폭.
   모두 0이고 그림이 arena_*면 예전 크기. 그림은 tools/build_arena.py. 크기를 바꾸면 world/duel.js와 functions/duel.js의 RING도 같이 바꿔야 함 */
const AZ={L:420,k:149,p:257,o:210,y:361},AB={x:10.5,y:19},AG=AZ.y*590/1280/32,AW=1280+2*AZ.L,AH=752+AZ.y;
const PL={R:17,A:{x:AB.x+.52*AG,y:AB.y+.52*AG,r:9.2+.46*AG},G:AG,ci:0,cj:0,B:[],F:null,ap:null};
/* 예전 마을에서 지울 것과 새 비행장 자리 */
function moveOld(){const old=new Set(Object.values(DWB));for(let k=BLD.length-1;k>=0;k--){const b=BLD[k];if(!old.has(b)&&!(b.i>DW.x-12&&b.i<DW.x+12&&b.j>DW.y-12&&b.j<DW.y+12))continue;BLD.splice(k,1);delete bldAt[id(b.i+2,b.j+2)]}
 for(const k in DWB)delete DWB[k];
 const z=DOCKZ.find(d=>d[0]==AP.x&&d[1]==AP.y),ox=AP.x,oy=AP.y;AP.x=OLDC+9.5;AP.y=OLDC-28;if(z){z[0]=AP.x;z[1]=AP.y}
 /* 예전 승강장 칸은 풀밭으로 */
 for(let j=Math.floor(oy-5);j<=oy+5;j++)for(let i=Math.floor(ox-5);i<=ox+5;i++){const q=id(i,j);if(T[q]==STONE)T[q]=GR;if([7,38,40].includes(O[q]))O[q]=0}
 /* 새 승강장: 바닥, 계류 철탑 2개, 등불, 시간표 판 (예전 승강장과 같은 모양) */
 for(let j=Math.floor(AP.y-4);j<=AP.y+4;j++)for(let i=Math.floor(AP.x-4);i<=AP.x+4;i++){const q=id(i,j),d=Math.hypot(i+.5-AP.x,j+.5-AP.y);if(d<2.4){T[q]=STONE;O[q]=0}else if(d<3.4){if(T[q]==WATER)T[q]=GR;O[q]=0}}
 O[id(Math.floor(AP.x+2.9),Math.floor(AP.y-1.4))]=38;
 for(const[a,b,o]of[[AP.x+.6,AP.y-2.6,38],[AP.x-2.4,AP.y-1.9,7],[AP.x-2.4,AP.y+2.2,7],[AP.x+.6,AP.y+3.1,40]]){const q=id(Math.floor(a),Math.floor(b));if(T[q]!=WATER)O[q]=o}
 for(let k=0;k<10;k++){const a=k/10*6.283+.3,x=AP.x+Math.cos(a)*3.05,y=AP.y+Math.sin(a)*3.05,q=id(Math.floor(x),Math.floor(y));if(T[q]!=WATER&&T[q]!=DIRT&&!O[q]&&Math.hypot(Math.floor(x)+.5-AP.x-.6,Math.floor(y)+.5-AP.y-3.1)>1.2&&![-1,0,1].some(b=>[-1,0,1].some(a=>O[q+a+b*N])))O[q]=7}}
/* 바닥, 길, 방책, 비행장 가는 길 */
function tiles(){const ci=OLDC,cj=OLDC,q0=(a,b)=>id(ci+a,cj+b),F=(a,b)=>Math.min(Math.hypot(a,b)-PL.R,Math.hypot(a+.5-PL.A.x,b+.5-PL.A.y)-PL.A.r);PL.F=F;
 const each=(x0,y0,x1,y1,f)=>{for(let b=y0;b<=y1;b++)for(let a=x0;a<=x1;a++)f(a,b,q0(a,b))},wet=q=>T[q]==WATER||T[q]==SAND;
 const lay=(x0,y0,x1,y1,t)=>each(x0,y0,x1,y1,(a,b,q)=>{if(wet(q)&&F(a,b)>3)return;T[q]=t;O[q]=0});
 /* clear the ground inside the new palisade */
 each(-20,-20,24+Math.ceil(AG*2),31+Math.ceil(AG*2),(a,b,q)=>{const f=F(a,b);if(f>=2.2)return;if(T[q]==WATER||T[q]==SAND||T[q]==STONE||f<1.5&&T[q]==DIRT)T[q]=GR;if(f<1.5)O[q]=hash(a+91,b+17)<.055?6:0});
 /* outside connectors: arcs between the roads that already come in and the new gates */
 const arc=(a0,a1,r,w)=>{for(let a=Math.min(a0,a1);a<=Math.max(a0,a1);a+=.01)for(let k=-w;k<=w;k+=.4){const x=Math.cos(a)*(r+k),y=Math.sin(a)*(r+k),A=Math.floor(x+.5),B=Math.floor(y+.5);if(F(A,B)<1.5)continue;const q=q0(A,B);if(wet(q))continue;T[q]=DIRT;O[q]=0}};
 const D=Math.PI/180;arc(-133*D,-90*D,19.7,1);arc(-90*D,-52*D,19.7,1);arc(0,32*D,19.7,1);arc(92*D,134*D,19.7,1);arc(176*D,184*D,19.7,1);
 /* 동쪽 바깥길: 넓어진 결투장 울타리를 비켜 살짝 바깥으로 돌아간다 */
 for(let a=-66*D;a<=-20*D;a+=.01)for(let r=PL.A.r+1.9;r<=PL.A.r+4.4;r+=.3){const q=q0(Math.floor(PL.A.x+Math.cos(a)*r),Math.floor(PL.A.y+Math.sin(a)*r));if(!wet(q)){T[q]=DIRT;O[q]=0}}
 /* streets */
 each(-6,-6,6,6,(a,b,q)=>{if(Math.hypot(a,b)<5.9){T[q]=STONE;O[q]=0}});
 for(const[x0,y0,x1,y1]of[[-1,-18,1,-5],[-1,5,1,18],[-18,-1,-5,1],[5,-1,18,1]])lay(x0,y0,x1,y1,STONE);
 for(const[x0,y0,x1,y1]of[[-1,-21,1,-19],[-1,19,1,20],[-21,-1,-19,1],[19,-1,21,1]])lay(x0,y0,x1,y1,DIRT);
 lay(-16,2,-10,6,DIRT);lay(-15,7,-9,8,DIRT);each(-15,1,-2,12,(a,b,q)=>{const t=Math.max(0,Math.min(8,((a+.5+13.2)+(b+.5-2.1))/2));if(Math.hypot(a+.5+13.2-t,b+.5-2.1-t)<1.05){T[q]=STONE;O[q]=0}});lay(-5,10,-2,13,STONE);lay(-9,-2,-6,-2,STONE);/* 서문 큰길에 바로 붙은 장터 마당(흙)과 남쪽 큰길로 가는 샛길(돌) */
 lay(3,-4,13,-2,DIRT);lay(8,-12,9,-2,DIRT);lay(2,-12,9,-11,DIRT);lay(10,-6,14,-5,DIRT);/* 여관 마당, 생활 골목 */
 lay(-7,-9,-6,-2,DIRT);lay(-12,-9,-6,-8,DIRT);/* 텃밭 오솔길 */
 lay(6,4,13,9,DIRT);lay(8,2,10,3,DIRT);/* 훈련장 */
 lay(2,11,5,12,STONE);lay(4,11,6,14,STONE);lay(8,10,9,12,DIRT);/* 결투장 가는 길 */
 each(1,9,20+Math.ceil(AG*2),29+Math.ceil(AG*2),(a,b,q)=>{const d=Math.hypot(a+.5-PL.A.x,b+.5-PL.A.y);if(d<7.9+.46*AG){T[q]=STONE;O[q]=0}});
 /* palisade */
 each(-20,-20,24+Math.ceil(AG*2),31+Math.ceil(AG*2),(a,b,q)=>{const f=F(a,b);if(f>=.4&&f<1.45&&T[q]!=DIRT&&T[q]!=STONE)O[q]=8});
 /* airfield, walled off on its own by the lake */
 const px=Math.floor(AP.x)-ci,py=Math.floor(AP.y)-cj;PL.ap=[px,py];
 const dry=(a,b)=>{const q=q0(a,b);return !wet(q)};
 each(px-9,py-5,px+7,py+6,(a,b,q)=>{if(!wet(q)&&O[q]!=14&&!(T[q]==DIRT))O[q]=hash(a+7,b+3)<.05?6:0});
 each(px-4,py-4,px+4,py+4,(a,b,q)=>{if(Math.hypot(a+.5-(AP.x-ci),b+.5-(AP.y-cj))<4&&!wet(q)){T[q]=STONE;O[q]=0}});
 lay(px-4,py+3,px-2,py+5,STONE);lay(px-5,py,px-4,py+1,STONE);
 for(let a=px-9;a<=px+7;a++)if(dry(a,py+6)&&!(a>=px-4&&a<=px-2))O[q0(a,py+6)]=8;
 for(let b=py-3;b<=py+6;b++){if(dry(px+7,b))O[q0(px+7,b)]=8;if(dry(px-9,b))O[q0(px-9,b)]=8}
 /* the connecting road: from the north gate bending to the airfield gate */
 {const P0=[0,-19],P1=[1,-22.5],P2=[px-3,py+10],P3=[px-3,py+6];for(let k=0;k<=160;k++){const t=k/160,u=1-t,x=u*u*u*P0[0]+3*u*u*t*P1[0]+3*u*t*t*P2[0]+t*t*t*P3[0],y=u*u*u*P0[1]+3*u*u*t*P1[1]+3*u*t*t*P2[1]+t*t*t*P3[1];
   for(let b=-1.2;b<=1.2;b+=.4)for(let a=-1.2;a<=1.2;a+=.4){const q=q0(Math.floor(x+a+.5),Math.floor(y+b+.5));if(wet(q))continue;if(T[q]!=STONE)T[q]=DIRT;O[q]=0}}}
 /* trees as a green belt on both sides of the road, well off it */
 for(const[a,b,o]of[[4,-20,1],[-4,-23,1],[7,-19,1],[11,-20,1],[13,-20,1],[10,-20,5],[-1,-28,5],[14,-19,5],[1,-29,1],[16,-22,1],[-5,-26,5]]){const q=q0(a,b);if(T[q]==GR)O[q]=o}
}
const PLB2=()=>{/* the two shops on the south avenue open towards it */const o=DWB.potion;o.door={x:o.i+3.5,y:o.j+1.5,ox:1,oy:0};for(const k of['armor','smith']){const d=DWB[k];d.door={x:d.i+1.5,y:d.j+3.5,ox:0,oy:1}}};
/* 상점: 같은 상점, 같은 문, 자리만 옮김 */
const PLB=(k,a,b)=>{const o={i:PL.ci+a,j:PL.cj+b,kind:k};BLD.push(o);DWB[k]=o;for(let y=0;y<3;y++)for(let x=0;x<3;x++){const q=id(o.i+x,o.j+y);O[q]=10;T[q]=GR}const d=id(o.i+2,o.j+2);O[d]=9;bldAt[d]=o};
/* sprites of the new buildings: [art, i, j, size n, width px, dy] */
PL.B=[['inn',5,-8,4,270],['house1',12,-9,3,182],['house2',3,-16,3,195],['store',-5,-9,3,225],['guard',-5,-15,3,215]];
PL.post=()=>{const ci=PL.ci,cj=PL.cj,q0=(a,b)=>id(ci+a,cj+b);{const[px,py]=PL.ap;for(let b=py-5;b<=py+6;b++)for(let a=px-9;a<=px+7;a++){const q=q0(a,b);if(O[q]==7&&(T[q]==SAND||T[q]==WATER))O[q]=0}}
 for(const[k,a,b,n]of PL.B)for(let y=0;y<n;y++)for(let x=0;x<n;x++){T[q0(a+x,b+y)]=GR;O[q0(a+x,b+y)]=10}
 const[px,py]=PL.ap;for(let y=0;y<3;y++)for(let x=0;x<3;x++){O[q0(px-8+x,py-1+y)]=10}
 /* lamps, crates, barrels, trees and flowers, all off the lanes */
 for(const[a,b,o]of[[-5,-5,7],[5,-5,7],[-2,-16,7],[2,-10,7],[-2,15,7],[-13,2,7],[12,2,7],[-11,7,7],[-5,14,7],[3,13,7],[15,-4,7],[-7,-7,7],
   [-6,-13,17],[-6,-9,12],[-2,-11,12],[-3,-11,17],[3,5,6],[4,6,5],[10,-14,1],[2,-14,5],[-10,-13,1],[-8,-11,5],[-15,-7,5],[-6,15,5],[-13,-10,1],[2,-7,5],[-3,-5,6],[-15,3,5],[-12,10,5],[-10,13,1],[14,7,1],[15,5,5],[2,8,1],[2,16,5],[3,17,5],[18+AG,12,1],[19+AG,14-AG/2,5],[2,24,1],[4,26+AG,5],[19+AG,28+AG,1],[-13,4,5],[-9,-10,5],[13,-2,5],[-11,-12,5],
   [px-5,py+4,7],[px+5,py+3,7],[-1,-22,7],[8,-19,7],[px+5,py-3,5],[px+6,py+5,5],[px-7,py+3,17],[px-8,py+2,12],[px+6,py+1,1],[px+1,py-3,38],[px+1,py+3,40]]){const q=q0(Math.floor(a),Math.floor(b));if(!O[q]||O[q]==6)if(T[q]==GR||o==7||o>=38)O[q]=o}
 PL.wall();
};
/* Collision uses the grounded footprint, not the full sprite (roof, hanging sign or
   weapons). Dimensions are in world tiles, relative to each image's bottom anchor.
   The same placement list serves drawing and collision; hidden art has no footprint. */
const PROP_LIST=[['dummy',8.6,5.2,44],['dummy',10.8,5.2,44],['dummy',13,5.2,44],['target',13,8,48],['rack',6.5,8.6,70],['stallA',-13.1,8.4,92],['stallB',-13.9,3.5,92],['stallA',-15.3,5.4,92],['stallA',6,5,108],['sign',5.3,-18.6,66],['table',4.1,-3.6,84],['table',9.2,-2.5,84],['table',10.4,-2.4,1],['board',3.2,10.2,66],['bench',3.6,-3.6,54],['bench',-3.6,-3.9,54],['bench',24.5,20,54],['bench',2.6,22.2,54]],
 PROP_SHAPE={fountain:[-1.15,-1.15,1.5],dummy:[-.14,-.14,.22],target:[-.35,-.35,.34],rack:[-.46,-.46,.64,.29],
 stallA:[-.69,-.64,.73,.65],stallB:[-.63,-.63,.68,.66],sign:[-.15,-.15,.21],
 table:[-.55,-.55,.67,.62],board:[-.35,-.35,.53,.22],bench:[-.32,-.32,.53,.26]};
const PROP_BUCKETS=new Map();
function initPropCollision(){PROP_BUCKETS.clear();for(const[k,x,y,w]of [['fountain',1.9,1.9,150],...PROP_LIST]){if(w<=1)continue;const[a,b,hx,hy]=PROP_SHAPE[k],scale=k==='stallA'?w/92:1,cx=PL.ci+x+a*scale,cy=PL.cj+y+b*scale,rX=hx*scale,rY=(hy??hx)*scale,p={cx,cy,rX,rY,circle:hy===undefined};
 for(let j=Math.floor(cy-rY);j<=Math.floor(cy+rY);j++)for(let i=Math.floor(cx-rX);i<=Math.floor(cx+rX);i++){if(i<0||j<0||i>=N||j>=N)continue;const q=id(i,j);let b=PROP_BUCKETS.get(q);if(!b)PROP_BUCKETS.set(q,b=[]);b.push(p)}}}
function propsHit(x,y,r=0){if(!PROP_BUCKETS.size||Math.abs(x-PL.ci)>28+r||Math.abs(y-PL.cj)>28+r)return false;
 for(let j=Math.floor(y-r);j<=Math.floor(y+r);j++)for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++){if(i<0||j<0||i>=N||j>=N)continue;const b=PROP_BUCKETS.get(id(i,j));if(!b)continue;for(const p of b){const dx=Math.max(0,Math.abs(x-p.cx)-r),dy=Math.max(0,Math.abs(y-p.cy)-r);if(p.circle?dx*dx+dy*dy<p.rX*p.rX:dx<p.rX&&dy<p.rY)return true}}
 return false}
/* drawing */
const PLI={};for(const k of['acover_p','acover_w1','acover_w2','arena3_b','arena3_f','arena3_k','arena3_n','sign','inn','guard','store','house1','house2','gateA','gateB','fountain','dummy','target','rack','board','stallA','stallB','table','bench','hall']){const m=new Image();m.src=(window.RELIEF?RELIEF.src('art/town/'+k):'art/town/'+k)+'.webp?v=1';PLI[k]=m}
function plPush(list){const ci=PL.ci,cj=PL.cj,put=(k,x,y,w,d,o={})=>{const m=PLI[k];if(!m.naturalWidth)return;const[X,Y]=iso(ci+x,cj+y),h=w*m.naturalHeight/m.naturalWidth;if(X+w<0||X-w>W||Y-h>H||Y+80<0)return;
   const ax=o.ax==null?.5:o.ax,dy=o.dy||0;
   list.push({d:d,k:9,oc:['town:'+k+':'+x+':'+y,X-w*(o.mir?1-ax:ax),Y+dy-h,w,h],f:c=>{if(window.RELIEF?.binding)RELIEF.sill(c,m,X-w*(o.mir?1-ax:ax),Y+dy-h,w,h,RELIEF.style('여명의 마을',0),w>145&&(!window.RELIEF?.meridian||k!=='fountain')?'house':'prop',!!o.mir);c.save();c.translate(X,Y+dy);if(o.mir)c.scale(-1,1);c.drawImage(m,-w*(o.ax==null?.5:o.ax),-h,w,h);if(k==='fountain'&&window.RELIEF?.meridian)RELIEF.fountain(c,w,h,performance.now()*.001,NK);if(window.RELIEF?.lightscape&&w>145)RELIEF.facade(c,m,-w*(o.ax==null?.5:o.ax),-h,w,h,NK);c.restore();if(o.li&&NK>.02)for(const[lx,ly,r]of o.li)lights.push([X+lx,Y+ly,r,'255,190,110',.28*NK])}})};
 for(const[k,a,b,n,w,mir]of PL.B)put(k,a+n,b+n,w,ci+cj+a+b+n-.1,{dy:5,mir,li:[[-40,-50,60],[40,-50,60]]});
 const[px,py]=PL.ap;put('hall',px-5,py+2,215,ci+cj+px-8+py-1+2.9,{dy:5,li:[[-40,-50,70]]});
 put('gateA',px-2.5,py+6.5,150,ci+cj+px+py+4.3,{dy:32});
 put('fountain',1.9,1.9,150,ci+cj+1.6,{});
 plArena(list);PL.cover.draw(list);
 {const q=PLI.arena3_b;if(NK>.02){const[X,Y]=iso(ci+5.3,cj-18.6);lights.push([X-14,Y-62,46,'255,190,110',.34*NK])}if(NK>.02&&q.naturalWidth){const[X,Y]=iso(ci+AB.x+3.8+AG,cj+AB.y+3.8+AG),e=AZ.L*ARK,g=(AZ.L-AZ.o)*ARK,u=(AZ.k-AZ.y)*ARK,v=(AZ.p-AZ.y)*ARK;if(X>-420-e&&X<W+420+e&&Y>-60&&Y<H+520)for(const[lx,ly]of[[-254-e,-264+u],[253+e,-264+u],[-193-g,-148+v],[186+g,-134+v]])lights.push([X+lx,Y+ly,88,'255,176,92',.32*NK])}}
 for(const[k,x,y]of[['gateA',.5,-16.9],['gateA',.5,18.1],['gateB',-16.9,.5],['gateB',18.1,.5]])put(k,x,y,195,ci+cj+x+y+.3,{dy:42,li:[[-45,-46,62],[45,-18,62]]});
 for(const[k,x,y,w]of PROP_LIST)if(w>1)put(k,x,y,w,ci+cj+x+y,k.startsWith('stall')?{li:[[0,-52,58]]}:{});
 {const L=window.FIELDART&&FIELDART.want('garden');if(L)for(const[n,x,y]of[[5,-9.5,-9.6],[1,-11.5,-5.6],[3,4,4.4],[0,9.8,-13]]){const p=L[n];if(!p)continue;const[X,Y]=iso(ci+x,cj+y);list.push({d:ci+cj+x+y-1.6,k:9,f:c=>c.drawImage(p.c,X-p.w/2,Y-p.h,p.w,p.h)})}}
}

/* the arena in depth: floor first, then the back stands and the front wall in upright strips, so that people are hidden only by what is in front of them */
const ARK=590/1280,ARQ=(p,x)=>{for(let k=1;k<p.length;k++)if(x<=p[k][0]){const[a,b]=p[k-1],[c,d]=p[k];return b+(d-b)*(x-a)/(c-a)}return p[p.length-1][1]},
 ARF=[[0,520+AZ.k],[50,548+AZ.k],[225+AZ.o,650+AZ.p],[395+AZ.L,730+AZ.y],[545+AZ.L,750+AZ.y]],ARO=[[0,470+AZ.k],[20,420+AZ.k],[110,330+AZ.k],[200,300+AZ.k],[545+AZ.L,212],[580+AZ.L,225],[640+AZ.L,225]],
 ARD=y=>PL.ci+PL.cj+AB.x+AB.y+7.6+(y-752)*ARK/16;
function plArena(list){const w=AW*ARK,h=AH*ARK,[X,Y]=iso(PL.ci+AB.x+3.8+AG,PL.cj+AB.y+3.8+AG),b=PLI.arena3_b,x0=X-w/2,y0=Y-h;if(!b.naturalWidth||X+w/2+5<0||X-w/2-5>W||y0>H||Y<0)return;
 list.push({d:ARD(0)-3,k:9,f:c=>{c.drawImage(b,x0,y0,w,h);const n=PLI.arena3_n;if(NK>.02&&n.naturalWidth){c.globalAlpha=Math.min(1,NK);c.drawImage(n,x0,y0,w,h);c.globalAlpha=1}}});
 const cut=(m,sx,sw,sy,sh,d)=>{if(m.naturalWidth){const x=x0+sx*ARK,y=y0+sy*ARK,w=sw*ARK,h=sh*ARK;list.push({d,k:9,oc:['arena:'+(m===PLI.arena3_k?'rear':'front')+':'+sx,x,y,w,h],f:c=>c.drawImage(m,sx,sy,sw,sh,x,y,w,h)})}};
 for(let x=0;x<AW;x+=40){const n=Math.min(40,AW-x),e=Math.min(x+20,AW-20-x);cut(PLI.arena3_k,x,n,0,520+AZ.k,ARD(ARQ(ARO,e)));if(e<548+AZ.L)cut(PLI.arena3_f,x,n,270,AH-270,ARD(ARQ(ARF,e)))}}
/* the same outline is solid; the arch in the north and the steps in the south stay open */
PL.wall=()=>{const t=([sx,sy])=>{const u=(sx-AW/2)*ARK/32+AB.x-AB.y,v=(sy-752)*ARK/16+AB.x+AB.y+7.6;return[(u+v)/2,(v-u)/2]},m=([x,y])=>[AW-x,y],
  B=[[0,495+AZ.k],[20,420+AZ.k],[110,330+AZ.k],[200,300+AZ.k],[550+AZ.L,212]],F=[[0,495+AZ.k],[50,523+AZ.k],[225+AZ.o,625+AZ.p],[395+AZ.L,705+AZ.y],[530+AZ.L,722+AZ.y]];
 for(const p of[B,F,B.map(m),F.map(m)])for(let k=1;k<p.length;k++){const[a,b]=t(p[k-1]),[c,d]=t(p[k]),n=Math.ceil(Math.hypot(c-a,d-b)*8);for(let i=0;i<=n;i++)O[id(PL.ci+Math.floor(a+(c-a)*i/n),PL.cj+Math.floor(b+(d-b)*i/n))]=10}
 /* 서쪽 모서리: 결투 범위 밖으로 한 칸 튀어나온 자리는 막는다 (벽에 붙어 걷다가 나간 것으로 되지 않게) */
 for(let b=0;b<9;b++){const q=id(PL.ci+4,PL.cj+Math.round(20+AG)-b+2);if(O[q]==0&&O[id(PL.ci+3,PL.cj+Math.round(20+AG)-b+2)]==10)O[q]=10}};
/* 엄폐물: 가운데 둘레에 돌기둥 4개, 위아래에 낮은 돌벽 2개. 바닥 원무늬 가운데를 기준으로 좌우·상하가 같다. u는 화면 가로, v는 화면 세로로 잰 칸.
   기둥은 이동과 공격을 모두 막고, 낮은 돌벽은 이동만 막는다. 막히는 모양은 그림 밑동과 같은 원과 막대라서 보이는 자리와 막히는 자리가 같다.
   주인공은 부딪히면 옆으로 미끄러져 돌아간다(끼임·떨림 없음). 눌러서 이동하거나 상대를 쫓을 때는 처음 고른 쪽으로 끝까지 돈다 */
PL.cover=(()=>{const on=!/[?&]cover=0\b/.test(location.search),f=(5.2+AG/2)/7.145,cx=AB.x+.1-.9+AG/2,cy=AB.y-.8+AG/2,PR=.55,WL=1.42,WR=.24,Q=[],at=(u,v)=>[cx+(u+v)/2,cy+(v-u)/2];
 if(on){for(const[u,v]of[[-5.4,-3.4],[5.4,-3.4],[-5.4,3.4],[5.4,3.4]]){const[x,y]=at(u*f,v*f);Q.push({x,y,r:PR,l:0,k:'acover_p',w:50,b:12})}
  for(const[v,k]of[[-6.1,'acover_w1'],[6.1,'acover_w2']]){const[x,y]=at(0,v*f);Q.push({x,y,r:WR,l:WL-WR,k,w:130,b:6})}}
 const Z=Math.SQRT1_2,near=(q,x,y)=>{/* 막대의 가장 가까운 점에서 잰 거리 */const a=x-PL.ci-q.x,b=y-PL.cj-q.y,t=Math.max(-q.l,Math.min(q.l,(a-b)*Z)),n=a-t*Z,m=b+t*Z;return[Math.hypot(n,m)-q.r,n,m,(a-b)*Z]},
  hit=(x,y,sight)=>{const a=x-PL.ci-cx,b=y-PL.cj-cy;if(a>9||a<-9||b>9||b<-9)return false;for(const q of Q)if(!(sight&&q.l)&&near(q,x,y)[0]<0)return true;return false};
 let sd=0,sq=null,st=0;
 /* 주인공 한 걸음. true면 여기서 움직였음 */
 function move(e,dx,dy,r,free,auto){const L=Math.hypot(dx,dy);if(!Q.length||!L)return false;const g=r*Math.SQRT2+.004,x0=e.x,y0=e.y;let q=null,n;for(const c of Q){n=near(c,x0+dx,y0+dy);if(n[0]<g){q=c;break}}
  if(!q)return false;const h=near(q,x0,y0),d=Math.hypot(h[1],h[2])||1,nx=h[1]/d,ny=h[2]/d,tx=-ny,ty=nx,along=(dx*tx+dy*ty)/L,now=performance.now();let v=along*L;
  if(auto){if(sq!==q||now-st>400){sq=q;sd=Math.abs(along)>.25?Math.sign(along):q.l?(h[3]>0?1:-1)*(tx-ty>0?1:-1):along<0?-1:1}st=now;v=sd*L}
  else if(!q.l&&Math.abs(along)<.35)v=(along<0?-1:1)*L*.35;
  let x=x0+tx*v,y=y0+ty*v;const m=near(q,x,y),D=Math.hypot(m[1],m[2])||1;if(m[0]<g){x+=m[1]/D*(g-m[0]);y+=m[2]/D*(g-m[0])}
  if(free(x,y,r,false)){e.x=x;e.y=y}return true}
 function draw(list){const F=PL.people||[];for(const q of Q){const m=PLI[q.k];if(!m.naturalWidth)continue;const[X,Y]=iso(PL.ci+q.x,PL.cj+q.y),w=q.w,h=w*m.naturalHeight/m.naturalWidth,d=PL.ci+PL.cj+q.x+q.y;if(X+w<0||X-w>W||Y-h>H||Y+60<0)continue;
   list.push({d:ARD(0)-2.9,k:9,f:c=>{c.fillStyle='rgba(24,16,8,.34)';c.beginPath();if(q.l){c.moveTo(X-w/2,Y+q.b-2);c.lineTo(X+w/2-3,Y+q.b+2);c.lineTo(X+w/2+13,Y+q.b+6);c.lineTo(X+w/2+13,Y+q.b-7);c.lineTo(X+w/2-3,Y-q.b-4);c.lineTo(X-w/2,Y-q.b);c.closePath()}else{c.ellipse(X+3,Y+2,w*.54,w*.27,0,0,6.283);c.fill();c.beginPath();c.moveTo(X+2,Y-11);c.lineTo(X+62,Y+9);c.ellipse(X+58,Y+18,17,9,.3,-1.4,1.7);c.lineTo(X-4,Y+13);c.closePath()}c.fill()}});
   /* 사람이 기둥 뒤에 서면 나무·기둥처럼 비쳐 보인다 */
   let a=1;if(!q.l)for(const p of F)if(p.x+p.y<d){const[A,B]=iso(p.x,p.y);if(Math.abs(A-X)<34&&B<Y+4&&B>Y-h-2){a=.45;break}}
   list.push({d,k:9,oc:q.l?['arena-cover:'+q.k,X-w/2,Y+q.b-h,w,h]:null,f:c=>{const old=c.globalAlpha;c.globalAlpha=old*a;c.drawImage(m,X-w/2,Y+q.b-h,w,h);c.globalAlpha=old}})}}
 return{Q,hit,move,draw}})();
/* 사람들: 있던 사람은 자리만 옮기고(이름·파는 것·값 그대로), 새 안내인 셋은 말만 합니다 */
function people(){const by=n=>NPCS.find(p=>p.name==n),at=(n,x,y)=>{const p=by(n);if(p){p.x=x;p.y=y}return p},dr=(n,k)=>at(n,DWB[k].door.x,DWB[k].door.y);
 dr('대장장이 단우','smith');dr('갑주장인 무쇠','armor');dr('약초상 새벽','potion');at('세공사 윤슬',DWB.jewel.i+3.5,DWB.jewel.j+1.5);
 at('창고지기 미루',PL.ci-1.6,PL.cj-7.2);at('비행사 하늘',AP.x-1.4,AP.y+2.6);
 const c=at('경비대장 한빛',PL.ci-1.4,PL.cj-13);if(c)c.say=c.say.map(s=>s.replace('마을 북서쪽 비행장에서','북문 밖 비행장에서'));
 NPCS.push({kind:'talk',look:'guard',x:PL.ci+4.6,y:PL.cj+10.4,name:'결투 안내인 도하',title:'결투장',say:['여기는 여명 결투장이오. 결투는 아직 열리지 않았소.','문이 열리면 광장에 알리겠소. 그때까지는 편히 둘러보시오.']},
  {kind:'talk',look:'guard',x:PL.ci+10.6,y:PL.cj+7.6,name:'훈련 교관 세찬',title:'훈련장',say:['허수아비라고 얕보지 마라. 기본 자세가 목숨을 살린다.','마을 밖으로 나가기 전에 물약부터 챙겨라.']},
  {kind:'talk',x:PL.ci+5.6,y:PL.cj-2.5,name:'여관지기 다온',title:'여관',say:['어서 오세요. 마을 안에서는 체력이 빨리 차니 쉬었다 가세요.','비행선을 기다리신다면 북문으로 나가 길을 따라가세요.']})}
function apply(E){({T,O,N,id,iso,hash,STONE,DIRT,GR,WATER,SAND,OLDC,DW,AP,DOCKZ,BLD,DWB,bldAt,NPCS}=E);PL.ci=PL.cj=OLDC;moveOld();tiles();PLB('armor',-9,-6);PLB('smith',-15,-6);PLB('jewel',-5,5);PLB('potion',-9,11);PLB2();
 PL.post();initPropCollision();DOCKZ.push([PL.ci+PL.A.x,PL.cj+PL.A.y,PL.A.r],[AP.x-1,AP.y+1,8]);people();return PL.R}
const zone=(x,y)=>Math.hypot(x-PL.ci-PL.A.x,y-PL.cj-PL.A.y)<8.4+.46*AG?'여명 결투장':null;
return{apply,push:(list,V)=>{({W,H,NK,lights}=V);PL.people=V.people;plPush(list)},zone,cover:PL.cover,propsHit,PL}})();
