/* ---------- 얼어붙은 숲 (동쪽) + 서리 던전 (layer 4) ----------
   The 서리 왕국 island grows east: a second lobe of snowy forest where the open sea used to be, joined to the old coast by a wide neck.
   At its far east end a cave mouth of ice-capped rock leads down into 서리 던전, three floors dug under the whole island:
   1층 '얼음 동굴' under the new east lobe, 2층 '수정 광맥' under the east half of the old island, 3층 '얼음 왕좌' under the west half,
   where 서리 여왕 now holds court. Halls are wide, the tunnels between them about four tiles across, and props keep to the walls. */
const FXC={x:188.5,y:19.5},FXRX=13.6,FXRY=15.8,FCE={x:196,y:13};
const FXE=(i,j)=>{const dx=(i+.5-FXC.x)/FXRX,dy=(j+.5-FXC.y)/FXRY,a=Math.atan2(dy,dx),rr=1+(noise(Math.cos(a)*1.8+11,Math.sin(a)*1.8+5,271)-.5)*.24+(noise(Math.cos(a)*4+3,Math.sin(a)*4+9,277)-.5)*.1;return Math.hypot(dx,dy)/rr};
const FXB=(i,j)=>Math.hypot((i+.5-177)/7.5,(j+.5-21.5)/11);
{const near=(i,j,o,r)=>{for(let b=Math.floor(j-r);b<=j+r;b++)for(let a=Math.floor(i-r);a<=i+r;a++){if((a!=i||b!=j)&&O[id(a,b)]==o&&Math.hypot(a-i,b-j)<r)return true}return false};
  for(let j=2;j<44;j++)for(let i=166;i<N-6;i++){const q=id(i,j);if(ISL[q])continue;const e=Math.min(FXE(i,j),FXB(i,j));if(e>=1)continue;
    SEA[q]=0;ISL[q]=2;PIERM[q]=0;RIVM[q]=0;const x=i+.5,y=j+.5,nz=noise(i/4,j/4,283),f=noise(i/5,j/5,287),h1=hash(i+11,j+5),h2=hash(i+3,j+17),dE=Math.hypot(x-FCE.x-.5,y-FCE.y-.5);
    let t=nz<.34?FROST:SNOW,o=0;
    if(dE<7.5){t=dE<3.4?STONE:noise(i/2.5,j/2.5,289)<.45?STONE:FROST}
    else if(e>.88){t=nz<.45?STONE:FROST;if(h1<.08&&!near(i,j,37,3))o=37}
    /* the east wood: tall snowy pines in loose stands with wide snow glades between them */
    else if(f>.5&&h1<.2&&!near(i,j,35,3.2))o=35;
    else if(h1<.05&&!near(i,j,35,3.6))o=35;
    else if(h2<.014&&!near(i,j,37,4.5))o=37;
    else if(h2>.988&&!near(i,j,36,5))o=36;
    T[q]=t;O[q]=o}
  /* the old island's east shore along the neck is no longer coast: its rocks give way to snow so the two halves read as one forest */
  for(let j=4;j<40;j++)for(let i=168;i<184;i++){const q=id(i,j);if(ISL[q]!=2)continue;let sea=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(SEA[id(i+a,j+b)])sea=1;if(sea)continue;if(O[q]==37&&FXB(i,j)<1.1)O[q]=0;if(T[q]==STONE&&FXB(i,j)<1.1&&hash(i,j+41)<.7)T[q]=FROST}
  /* roads: the east loop of the old island carries on across the neck and through the wood to the cave; a second track runs along the north shore */
  ipath([[IKV.x+11.5,IKV.y-14],[176,24.5],[183.5,21],[189.5,17.5],[FCE.x-1.2,FCE.y+2.6]],1.35);
  ipath([[IKV.x+6,24.5],[171,17],[178,13.5],[186,11.5],[FCE.x-2.4,FCE.y+1.2]],1.05);
  /* the cave mouth: a flagstone apron, two braziers, the stair down; the rock mass behind it is solid (43, drawn with the stair) */
  for(let b=-4;b<=4;b++)for(let a=-4;a<=4;a++){const q=id(FCE.x+a,FCE.y+b),d=Math.hypot(a,b);if(ISL[q]!=2||d>4.2)continue;O[q]=0;if(d<2.3)T[q]=d<1.5?STONE:RUIN}
  for(let b=-8;b<=2;b++)for(let a=-8;a<=2;a++){if(Math.abs(a)<=1&&Math.abs(b)<=1)continue;const sm=a+b,df=a-b;if((sm<=-2&&sm>=-8&&Math.abs(df)<=4)||(a==-2&&(b==0||b==1))||(a==-3&&b==0))O[id(FCE.x+a,FCE.y+b)]=43}
  O[id(FCE.x,FCE.y)]=31;O[id(FCE.x-2,FCE.y+3)]=4;O[id(FCE.x+3,FCE.y-2)]=4;
  }
/* 서리 던전 floors (layer 4): the whole island is bedrock below; the halls are carved into it */
const FCV=new Uint8Array(N*N),FCT=new Uint8Array(N*N),FCO=new Uint8Array(N*N),RQ4=[];
for(let q=0;q<N*N;q++)if(ISL[q]==2){FCV[q]=1;RQ4.push(q);FCT[q]=CAVE}
const FCN=['서리 던전 1층 · 얼음 동굴','서리 던전 2층 · 수정 광맥','서리 던전 3층 · 얼음 왕좌'];
const FR1=[[194,12.5,4.4],[186,9.5,4],[183,18,5],[191,21.5,4.8],[186,28.5,4.6],[195,27.5,3.8]],FL1=[[0,1],[0,3],[1,2],[2,3],[2,4],[3,5],[4,5]],
  FR2=[[164,14,4.4],[170.5,20,4.2],[163,23,4.4],[167,31,5.4],[171.5,38,4],[167,44,4.2]],FL2=[[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[4,5]],
  FR3=[[148.5,13,4.2],[142.5,21,4],[150,22.5,3.8],[145,32,6.6]],FL3=[[0,1],[0,2],[1,2],[2,3]];
const FU1={x:195,y:10},FD1={x:185,y:30},FU2={x:168,y:46},FD2={x:164,y:11},FU3={x:149,y:10},FQ={x:143.6,y:32.6},FQT={x:141,y:31};
const fcvR=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=N||j>=N||!FCV[id(i,j)])return 0;return x>=177?1:x>=156?2:3},fcvF=(x,y)=>DLAY==4?fcvR(x,y):0;
{const inF=(i,fl)=>fl==1?i>=178:fl==2?i>=158&&i<=174:i<=153;
  /* only carve where the bedrock is at least two tiles deep on every side, so no hall ever opens onto the sea */
  const deep=(i,j)=>{for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(!FCV[id(i+a,j+b)])return false;return true};
  const ground=(i,j,fl)=>fl==1?(noise(i/3,j/3,331)<.3?STONE:noise(i/5,j/5,337)<.55?FROST:SNOW):fl==2?(noise(i/2.6,j/2.6,341)<.26?ICE:noise(i/3,j/3,347)<.5?DARK:RUIN):(noise(i/3.4,j/3.4,353)<.62?ICE:STONE);
  const carve=(cx,cy,r,fl)=>{for(let j=Math.floor(cy-r-2);j<=cy+r+2;j++)for(let i=Math.floor(cx-r-2);i<=cx+r+2;i++){const q=id(i,j);if(!FCV[q]||!inF(i,fl)||!deep(i,j))continue;
    const a=Math.atan2(j+.5-cy,i+.5-cx),rr=r*(1+(noise(Math.cos(a)*1.4+cx,Math.sin(a)*1.4+cy,359)-.5)*.34);if(Math.hypot(i+.5-cx,j+.5-cy)<rr)FCT[q]=ground(i,j,fl)}};
  const tunnel=(a,b,fl)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0;t<=L;t+=.3){const u=t/L,w=Math.sin(u*Math.PI)*(noise(a[0]+u*3,a[1]+fl,361)-.5)*4.5,nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L;carve(a[0]+(b[0]-a[0])*u+nx*w,a[1]+(b[1]-a[1])*u+ny*w,1.9,fl)}};
  for(const[F,Lk,fl]of[[FR1,FL1,1],[FR2,FL2,2],[FR3,FL3,3]]){for(const r of F)carve(r[0],r[1],r[2],fl);for(const[a,b]of Lk)tunnel(F[a],F[b],fl)}
  /* props keep to the walls: boulders and ice crystals on floor 1, crystal veins and old pit props on floor 2, ice pillars on floor 3 */
  for(const q of RQ4){if(FCT[q]==CAVE)continue;const i=q%N,j=(q/N)|0,fl=fcvR(i+.5,j+.5),h=hash(i+61,j+29);let wall=0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(FCT[id(i+a,j+b)]==CAVE)wall++;
    if(!wall)continue;let crowd=0;for(let b=-2;b<=2&&!crowd;b++)for(let a=-2;a<=2;a++)if(FCO[id(i+a,j+b)]){crowd=1;break}if(crowd)continue;
    if(fl==1){if(h<.05)FCO[q]=37;else if(h>.965)FCO[q]=36}
    else if(fl==2){if(h<.06)FCO[q]=36;else if(h>.975)FCO[q]=3;else if(h>.955&&h<.962)FCO[q]=17}
    else if(h<.05)FCO[q]=36}
  /* a torch (braziers on floors 1 and 3) in every hall, set back against the wall */
  for(const F of[FR1,FR2,FR3])for(const r of F){const a=r[0]*.9+r[1]*.3;for(let s=0;s<2;s++){const aa=a+s*Math.PI,i=Math.round(r[0]+Math.cos(aa)*r[2]*.72),j=Math.round(r[1]+Math.sin(aa)*r[2]*.72),q=id(i,j);if(FCT[q]!=CAVE&&!FCO[q])FCO[q]=4}}
  /* stairs: a clear round landing round each */
  for(const[S,o]of[[FU1,32],[FD1,31],[FU2,32],[FD2,31],[FU3,32]]){for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const q=id(S.x+a,S.y+b);if(!FCV[q])continue;if(Math.hypot(a,b)<2.3){if(FCT[q]==CAVE)FCT[q]=STONE;FCO[q]=0}}FCO[id(S.x,S.y)]=o}
  /* the queen's hall: polished ice, a ring of ice pillars with wide gaps, and her throne against the west wall */
  {const B=FR3[3];for(let b=-8;b<=8;b++)for(let a=-8;a<=8;a++){const i=Math.round(B[0])+a,j=Math.round(B[1])+b,q=id(i,j);if(FCT[q]==CAVE)continue;const d=Math.hypot(i+.5-B[0],j+.5-B[1]);if(d<5.2){FCO[q]=0;FCT[q]=d<2.6||noise(i/2,j/2,367)<.5?ICE:STONE}}
    for(let k=0;k<10;k++){if(k%5==2)continue;const a=k/10*6.283+.3,i=Math.round(B[0]+Math.cos(a)*4.4),j=Math.round(B[1]+Math.sin(a)*4.4),q=id(i,j);if(FCT[q]!=CAVE&&Math.hypot(i-FQ.x,j-FQ.y)>2.5)FCO[q]=3}
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const q=id(FQT.x+a,FQT.y+b);if(FCT[q]==CAVE)FCT[q]=STONE;FCO[q]=0}FCO[id(FQT.x,FQT.y)]=39}}
LAYS[4]={M:FCV,RQ:RQ4,AT:FCT,AO:FCO,G:null,LM:null};
function npcOff(n){return DLAY==4&&!!FCV[id(n.x|0,n.y|0)]}
