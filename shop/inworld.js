/* 손맛 온라인 · 필드 상점 실내 (SHOPW)
   마을 상점(대장간·약초상·현자·세공사)에 문으로 걸어 들어가면, 그 자리에서 지붕과 앞벽이 투명해지고 실내가 보입니다.
   안에는 카운터 뒤에 주인 NPC가 서 있고, NPC를 누르면 거래창이 열립니다.
   상점 건물은 뒤쪽으로 한 칸 커집니다(자리가 비어 있을 때만). 그림은 모두 이 파일의 코드로 그린 게임 고유 그림입니다.
   index.html은 SHOPW.init / solid / push / tick / isIn / enter 만 부릅니다. 이 파일이 없으면 예전 방식 그대로입니다. */
(function(){
'use strict';
const TAU=Math.PI*2,HW=32,HH=16,S2=2;/* offscreen art is drawn at 2x */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const rng=s=>{s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const rgb=(c,k=1,a=1)=>`rgba(${clamp(c[0]*k|0,0,255)},${clamp(c[1]*k|0,0,255)},${clamp(c[2]*k|0,0,255)},${a})`;
function LG(g,x0,y0,x1,y1,st){const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q}
function RG(g,x,y,r,st){const q=g.createRadialGradient(x,y,0,x,y,Math.max(.01,r));st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q}
function poly(g,p,f,s,lw){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}}

/* interior looks by trade (building kind -> palette) */
const LOOK={
  smith:{floor:'stone',fl:[96,88,80],wall:[118,108,98],up:[150,128,100],beam:[64,42,26],light:[255,150,70],rug:null},
  potion:{floor:'wood',fl:[132,96,60],wall:[128,116,96],up:[226,208,170],beam:[74,48,28],light:[255,206,130],rug:[70,110,60]},
  sage:{floor:'wood',fl:[100,70,50],wall:[110,104,118],up:[120,92,72],beam:[52,34,22],light:[190,160,255],rug:[110,36,48]},
  armor:{floor:'wood',fl:[118,90,64],wall:[112,104,98],up:[176,156,128],beam:[60,40,26],light:[255,196,130],rug:[120,34,30]},
  jewel:{floor:'tile',fl:[214,204,184],fl2:[52,58,66],wall:[120,112,100],up:[56,104,108],beam:[64,40,24],light:[255,226,170],rug:[90,24,40]}};

let E=null;/* engine hooks from index.html */
const SH=[];/* shop buildings with interiors */
const byTile=new Map();
const key=(i,j)=>i*4096+j;

/* room space: a = depth from the back wall to the door face, b = along the door face */
/* bd.z (world/solbig.js): the same room z times larger, measured from the front corner. bd.V is that room at its old size: the art and the
   furniture are laid out there and drawn z times larger, so walls, counter and wares keep their places */
function frame(bd,z=bd.z){if(bd.low){/* b617 사람 크기 상점: 문 벽 길이 w, 깊이 d. 가구와 벽 높이는 키우지 않음 */const{w,d,off}=bd.low,R=bd.dr=='R',n=bd.n,x1=bd.i+n-.25,y1=bd.j+n-.25,a1=R?x1:y1,b1=R?y1:x1,a0=a1-d,b0=b1-w,W=(a,b)=>R?[a,b]:[b,a];
    return{g:0,R,x0:R?a0:b0,x1,y0:R?b0:a0,y1,a0,a1,b0,b1,bc:(b0+b1)/2-off,aC:a0+1.35,W,A:(x,y)=>R?[x,y]:[y,x],k:1}}
  const g=bd.g|0,R=bd.dr=='R',n=bd.n||3,s=bd.z?2.5*bd.k0*(z||1):2.5+g;
  const x1=bd.i+n-.25,x0=x1-s,y1=bd.j+n-.25,y0=y1-s,zz=z||1;
  const a0=R?x0:y0,a1=R?x1:y1,b0=R?y0:x0,b1=R?y1:x1,bc=(b0+b1)/2;
  const W=(a,b)=>R?[a,b]:[b,a],A=(x,y)=>R?[x,y]:[y,x];
  return{g,R,x0,x1,y0,y1,a0,a1,b0,b1,bc,aC:a0+1.2*zz,W,A,k:(x1-x0)/2.5}}

/* b503 shop2: painted interiors and roomier shops (?shop2=0 = the old look). A grass tuft or a wild flower (5, 13) behind a shop
   no longer stops it growing one tile back, so the small potion and sage shops get the same 3.5-tile room as the smithy. */
const SHOP2=!/[?&]shop2=0(&|$)/.test(location.search);
function init(o){E=o;SH.length=0;byTile.clear();const SM0=o.SMALL||[];if(SHOP2)o={...o,SMALL:SM0.concat([5,13])};
  for(const bd of o.BLD){const n=bd.npc;if(!n||!LOOK[bd.kind])continue;
    const d0=o.bldDoor(bd);bd.dr=d0.ox?'R':'L';
    /* grow one tile towards the back when those tiles hold nothing but grass or small props */
    let ok=!bd.z;const extra=[];if(ok)for(let a=-1;a<3;a++){extra.push([bd.i-1,bd.j+a],[bd.i+a,bd.j-1])}
    for(const[i,j]of extra){const q=o.id(i,j),v=o.O[q];if(v&&!(o.SMALL||[]).includes(v)){ok=false;break}if(o.T&&o.WATER!=null&&o.T[q]===o.WATER){ok=false;break}}
    /* b503: growing only because of a tuft or flower must not leave a corner-to-corner squeeze between the new back wall and a fence
       or house (two free tiles touching only at a corner): that would cut a lane the player walks today */
    if(ok&&SHOP2&&extra.some(([i,j])=>{const v=o.O[o.id(i,j)];return v&&!SM0.includes(v)})){const hard=(i,j)=>{const v=o.O[o.id(i,j)];return!!v&&!o.SMALL.includes(v)&&!extra.some(t=>t[0]==i&&t[1]==j)},free=(i,j)=>!hard(i,j)&&!extra.some(t=>t[0]==i&&t[1]==j)&&!(i>=bd.i&&i<bd.i+3&&j>=bd.j&&j<bd.j+3);
      for(const[i,j]of extra)for(const[di,dj]of[[1,1],[1,-1],[-1,1],[-1,-1]])if(hard(i+di,j+dj)&&free(i+di,j)&&free(i,j+dj)){ok=false;break}}
    bd.g=ok?1:0;if(ok)for(const[i,j]of extra){const q=o.id(i,j);o.O[q]=10}
    const F=bd.F=frame(bd);if(bd.z&&!bd.low)bd.V=frame(bd,1);
    /* the door sits in the middle of the (possibly longer) front face */
    bd.door=F.R?{x:F.x1+.75,y:F.bc,ox:1,oy:0}:{x:F.bc,y:F.y1+.75,ox:0,oy:1};
    /* keep the doorstep clear: a lamp post in the way moves two tiles along the wall, small clutter is taken away */
    for(let s=1;s<=2;s++)for(const t of[-1,0])for(const o2 of[0]){const[ti,tj]=F.R?[Math.floor(bd.door.x-.75)+s,Math.floor(bd.door.y+t*.99)]:[Math.floor(bd.door.x+t*.99),Math.floor(bd.door.y-.75)+s];const q=o.id(ti,tj),v=o.O[q];if(!v||v==10||v==9)continue;
      if(v==7){const[ui,uj]=F.R?[ti,tj+(t<0?-2:2)]:[ti+(t<0?-2:2),tj],q2=o.id(ui,uj);if(!o.O[q2])o.O[q2]=7}if(v==7||(o.SMALL||[]).includes(v)||v==16)o.O[q]=0}
    /* the keeper stands behind the counter, facing the door */
    const[nx,ny]=F.W(F.a0+(bd.low?.55:.62*(bd.z||1)),F.bc);n.x=nx;n.y=ny;n.dx=bd.door.x;n.dy=bd.door.y;
    bd.cut=0;bd.art=null;bd.props=[];
    for(let i=bd.i-1;i<bd.i+(bd.n||3);i++)for(let j=bd.j-1;j<bd.j+(bd.n||3);j++)byTile.set(key(i,j),bd);
    SH.push(bd)}
  for(const bd of SH){bd.props=props(bd);if(bd.z&&!bd.low){const F=bd.F,V=bd.V,z=bd.z;bd.props=bd.props.map(q=>[F.a1-(V.a1-q[0])*z,F.b1-(V.b1-q[1])*z,q[2]*z,q[3]])}}
  for(const bd of SH)bd.low?lowImg(bd.kind):p2img(bd.kind,bd.z);
  /* roomy lanes: a barrel, crate or anvil standing one tile off a wall, fence, tree or another prop leaves only a squeeze between them, so it goes */
  const HARD=[1,8,9,10,13,14,15,7,12,16,17],CL=[12,16,17],seen=new Set();
  for(const bd of o.BLD)for(let i=bd.i-4;i<=bd.i+6;i++)for(let j=bd.j-4;j<=bd.j+6;j++){const q=o.id(i,j);if(seen.has(q)||!CL.includes(o.O[q]))continue;seen.add(q);
    for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const m=o.O[o.id(i+di,j+dj)],f=o.O[o.id(i+2*di,j+2*dj)];if(!m&&HARD.includes(f)&&!(CL.includes(f)&&(di<0||dj<0))){o.O[q]=0;break}}}
  /* the smith works his anvil indoors now: the street anvil by the forge goes */
  for(const bd of SH)if(bd.kind=='smith')for(let i=bd.i-4;i<=bd.i+6;i++)for(let j=bd.j-4;j<=bd.j+6;j++){const q=o.id(i,j);if(o.O[q]==16)o.O[q]=0}}

/* solid floor props on the customer side, as circles in room space (a,b,r) */
/* 사람 크기 상점은 그림 속 발치에서 잰 자리: 앞 모서리에서 a, b쪽으로 떨어진 칸 수와 반지름 */
const LOWP={smith:[[.55,4.65,.38,'anvil'],[.69,.53,.36,'barrel']],armor:[[1.73,4.71,.3,'stand'],[.45,4.6,.34,'manikin'],[.68,.54,.38,'chest']],
  potion:[[.5,4.7,.42,'cauldron'],[.53,.63,.36,'jar']],sage:[[.42,3.12,.3,'orb'],[.58,.55,.3,'lectern']]};
function props(bd){const F=bd.V||bd.F,p=[];if(bd.low)return LOWP[bd.kind].map(q=>[F.a1-q[0],F.b1-q[1],q[2],q[3]]);
  if(bd.kind=='smith')p.push([F.a1-.55,F.b0+.5,.38,'anvil'],[F.a1-.45,F.b1-.45,.3,'barrel']);
  else if(bd.kind=='potion')p.push([F.a1-.6,F.b0+.55,.42,'cauldron'],[F.a1-.4,F.b1-.4,.28,'sacks']);
  else if(bd.kind=='sage')p.push([F.a1-.6,F.b0+.5,.3,'orb'],[F.a1-.4,F.b1-.38,.26,'lectern']);
  else if(bd.kind=='armor')p.push([F.a1-.6,F.b0+.55,.34,'manikin'],[F.a1-.4,F.b1-.4,.26,'chest']);
  else p.push([F.a1-.65,F.b0+.55,.36,'case'],[F.a1-.4,F.b1-.4,.24,'plant']);
  return p}

/* walkability for the building's tiles. -1: not a shop tile (let the game decide), 0 free, 1 blocked */
/* small street props block only around their foot, not the whole tile, so lanes between them stay open (radius .38: wider than the gap between the player's corner checks, so nobody can stand astride one):
   lamp post, barrels, anvil, crates (radius in tiles) */
const DECO={7:.38,12:.38,16:.38,17:.38};
function solid(x,y){if(window.LANES){const l=LANES.solid(x,y);if(l>=0)return l}const i=Math.floor(x),j=Math.floor(y),bd=byTile.get(key(i,j));if(!bd){if(!E)return -1;const v=E.O[E.id(i,j)],r=DECO[v];if(r===undefined)return -1;if(E.T&&E.T[E.id(i,j)]===E.WATER)return -1;return Math.hypot(x-i-.5,y-j-.5)<r?1:0}const F=bd.F,[a,b]=F.A(x,y),wt=.3;
  /* b501: a shop that did not grow keeps the tiles behind it as plain ground (they were blocked though nothing stands there) */
  if(a<F.a0-.25||b<F.b0-.25)return -1;/* with the .25 strip outside, every wall is .55 thick: wider than the player (.52), so nobody can stand astride one */
  /* the doorway: open only while the door is open */
  if(Math.abs(b-F.bc)<(bd.z?.62:.44)&&a>F.a1-.3)return bd.op?0:1;
  if(a<=F.a0+wt||a>=F.a1-wt||b<=F.b0+wt||b>=F.b1-wt)return 1;
  if(a<F.aC)return 1;/* counter and the keeper's side */
  for(const q of bd.props)if(Math.hypot(a-q[0],b-q[1])<Math.max(q[2],.38))return 1;
  return 0}

/* the player's four corners (radius .26) against shop walls and street props only; the game's own tiles are free here */
const sfree=(x,y)=>{for(const[dx,dy]of[[-.26,-.26],[.26,-.26],[-.26,.26],[.26,.26]])if(solid(x+dx,y+dy)==1)return false;return true};
const inBox=(bd,x,y)=>{const F=bd.F,[a,b]=F.A(x,y);return a>F.a0&&a<F.a1+.05&&b>F.b0&&b<F.b1};
function isIn(bd){const P=E.P();return!!bd&&!!bd.F&&inBox(bd,P.x,P.y)}
function here(){const P=E.P();for(const bd of SH)if(inBox(bd,P.x,P.y))return bd;return null}

/* b493 door funnel: walking by hand (joystick or keys) the doorway is only a little wider than the player, so a step that heads
   into a shop's front wall near the door slides toward the doorway instead of stopping dead; the same on the way out.
   dx,dy: the step the game wants to take this frame. Returns the step to take. */
function steer(dx,dy){if(!E||!(dx||dy))return[dx,dy];const P=E.P();if(P.dead)return[dx,dy];
  for(const bd of SH){const F=bd.F,[a,b]=F.A(P.x,P.y),off=b-F.bc;if(Math.abs(off)>1.6)continue;
    const[da,db]=F.R?[dx,dy]:[dy,dx],L=Math.hypot(da,db);
    const outside=a>F.a1-.05&&a<F.a1+1.5&&da<0,inside=a>F.a1-1.3&&a<=F.a1-.05&&da>0&&inBox(bd,P.x,P.y);
    if(!(outside||inside)||Math.abs(da)<L*.3||Math.abs(off)<.03)continue;
    /* b506: someone beside the doorway who is walking along the wall away from it (past the shop's corner) is left alone,
       so going up past a shop front no longer slides the player sideways into its door */
    if(Math.abs(off)>1.05&&Math.sign(db)==Math.sign(off)&&Math.abs(db)>L*.3)continue;
    /* slide toward the door's middle, at most the step's length, and never past it */
    const s=-Math.sign(off)*Math.min(Math.abs(off),L*.9),nb=Math.sign(db)==Math.sign(s)?db+s*.5:db*.15+s;
    return F.R?[da,nb]:[nb,da]}
  return[dx,dy]}

/* walk in: to the doorstep, then through the open door to the middle of the shop floor */
function enter(bd){const P=E.P();const d=bd.door;P.pend=null;P.talk=null;bd.goIn=1;P.mv={x:d.x+d.ox*.1,y:d.y+d.oy*.1};P._shopMv=P.mv;P._shopGo=bd;goWay(bd,0)}
/* 시험판(?srv=): 문까지 곧장 갈 수 없으면 집과 물건을 돌아서 간다. 멀리서 문을 한 번 눌러도 문 앞에서 멈추지 않게. 막히면 두 번까지 길을 다시 찾는다 */
let gw=null;function goWay(bd,n){gw=null;if(!window.SHARED||!SHARED.on)return;const P=E.P(),F=bd.F,L=way(P.x,P.y,...F.W(F.a1+.75,F.bc));if(!L||!L.length)return;gw={bd,n,pts:L};goNext(P)}
function goNext(P){const p=gw.pts[0];P.mv=P._shopMv=gw.mv={x:p[0],y:p[1]}}
function goTick(P){if(!gw)return;const bd=gw.bd;if(P._shopGo!==bd||P.dead||P.mv&&P.mv!==gw.mv){gw=null;return}const p=gw.pts[0],d=Math.hypot(P.x-p[0],P.y-p[1]);if(P.mv&&d>=.12)return;
  if(d>=.35){if(gw.n<2)goWay(bd,gw.n+1);else{gw=null;P._shopGo=null}return}gw.pts.shift();if(gw.pts.length){goNext(P);return}gw=null;const q=bd.door;P.mv=P._shopMv={x:q.x+q.ox*.1,y:q.y+q.oy*.1}}
/* b698 (B-308): a press on the ground outside, made from inside a shop, goes out through the door and on to that place (as in the homes).
   to: another shop to walk into afterwards */
let out=null;const outStep=()=>{const p=out.pts[0];E.P().mv=out.mv={x:p[0],y:p[1]}},way=(...a)=>window.HOMES&&HOMES.route?HOMES.route(...a):[[a[2],a[3]]];
function leave(x,y,to){if(!E)return false;const bd=here();if(!bd||to===bd||inBox(bd,x,y))return false;const P=E.P(),F=bd.F,i=F.W(F.a1-.62,F.bc),o=F.W(F.a1+.75,F.bc);P.pend=null;P.talk=null;P._shopGo=null;
  out={to:to&&to.F?to:null,pts:[...way(P.x,P.y,...i),o]};if(!out.to)out.pts.push(...way(...o,x,y));outStep();return true}
function outTick(P){if(!out)return;if(P.dead||P.mv!==out.mv&&P.mv){out=null;return}if(P.mv&&Math.hypot(P.x-out.mv.x,P.y-out.mv.y)>=.1)return;
  const p=out.pts[0];if(Math.hypot(P.x-p[0],P.y-p[1])>=.2){out=null;return}out.pts.shift();if(out.pts.length){outStep();return}const to=out.to;out=null;P.mv=null;if(to)enter(to)}
function tick(dt){if(!E)return;const P=E.P();if(window.LANES)LANES.tick(dt);outTick(P);
  if(byTile.has(key(Math.floor(P.x),Math.floor(P.y)))&&!sfree(P.x,P.y)){let best=null;for(let r=.1;r<=1.6&&!best;r+=.1)for(let k=0;k<16;k++){const t=k/16*TAU,x=P.x+Math.cos(t)*r,y=P.y+Math.sin(t)*r;if(sfree(x,y)){best=[x,y];break}}if(best){P.x=best[0];P.y=best[1];P.mv=null}}
  for(const bd of SH){const F=bd.F,inside=inBox(bd,P.x,P.y),dd=Math.hypot(P.x-bd.door.x,P.y-bd.door.y);
    /* b505: the door opens only for someone right at it: within about 1.3 tiles of the wall straight out in front (door point sits .75 out from the wall) and about a door's width either side
       (it used to open for anyone within 1.6 tiles, beside it or behind the corner too) */
    const ux=P.x-bd.door.x,uy=P.y-bd.door.y,fw=ux*bd.door.ox+uy*bd.door.oy,sd=Math.abs(ux*bd.door.oy-uy*bd.door.ox);
    const o=!P.dead&&(inside||fw>-1.3&&fw<.6&&sd<(bd.z?1.3:.95)||P._shopGo===bd&&dd<1.4);if(o&&!bd.op&&!bd.ot)E.sfx('door');bd.op=o;
    /* 다른 모험가가 드나들 때도 문이 열려 보임 (지나갈 수 있는지는 내 자리로만 정함) */
    bd.ot=0;if(bd.low&&E.people&&!P.dead)for(const r of E.people()){const u=r.dx-bd.door.x,v=r.dy-bd.door.y,f=u*bd.door.ox+v*bd.door.oy;if(f>-1.3&&f<.6&&Math.abs(u*bd.door.oy-v*bd.door.ox)<.8){bd.ot=1;break}}
    bd.cut=clamp(bd.cut+(inside?dt*3.2:-dt*3.2),0,1);
    /* while the shop is opened up, street props standing right behind its back walls would be drawn over the room: lift them out until the roof is back */
    if(bd.cut>0&&!bd.hid){bd.hid=[];for(let i=Math.floor(F.x0)-2;i<=Math.ceil(F.x1)+1;i++)for(let j=Math.floor(F.y0)-2;j<=Math.ceil(F.y1)+1;j++){const cx=i+.5,cy=j+.5;
        const behind=(cx<F.x0&&cx>F.x0-2.2&&cy>F.y0-2.2&&cy<F.y1+.6)||(cy<F.y0&&cy>F.y0-2.2&&cx>F.x0-2.2&&cx<F.x1+.6);if(!behind)continue;const q=E.id(i,j),v=E.O[q];if(!v||v==9||v==10)continue;bd.hid.push([q,v]);E.O[q]=0}}
    else if(bd.cut==0&&bd.hid){for(const[q,v]of bd.hid)if(!E.O[q])E.O[q]=v;bd.hid=null}}
  if(P._shopGo&&P.mv&&P.mv!==P._shopMv)P._shopGo=null;/* 들어가는 도중 다른 곳을 누르면 그쪽으로 감 */
  goTick(P);const bd=P._shopGo;if(bd&&!gw){const dd=Math.hypot(P.x-bd.door.x,P.y-bd.door.y);
    if(isIn(bd)){if(!P.mv||Math.hypot(P.x-P.mv.x,P.y-P.mv.y)<.25)P._shopGo=null}
    else if(dd<.6&&bd.op){const F=bd.F,[pa,pb]=F.A(P.x,P.y);
      /* line up with the doorway first (a step onto the threshold), then walk in */
      if(Math.abs(pb-F.bc)>.06){const[x,y]=F.W(Math.max(F.a1+.45,Math.min(pa,F.a1+.75)),F.bc);P.mv={x,y}}else{const[x,y]=F.W(F.aC+(F.a1-F.aC)*.5,F.bc);P.mv={x,y}}P._shopMv=P.mv}
    else if(!P.mv)P._shopGo=null}}

/* ---------------- art ---------------- */
/* offscreen canvas anchored at the building's front ground corner (x1,y1) */
function canvasFor(bd){const F=bd.V||bd.F,k=F.k,w=Math.ceil(190*k),h=Math.ceil(150*k)+40;const c=mk(w*S2,h*S2),g=c.getContext('2d');g.scale(S2,S2);const OX=w/2,OY=h-8;
  const Q=(x,y,z=0)=>[OX+((x-y)-(F.x1-F.y1))*HW,OY+((x+y)-(F.x1+F.y1))*HH-z];return{c,g,w,h,OX,OY,Q}}
function speck(g,pts,n,r,cols,rr){g.save();poly(g,pts);g.clip();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y]of pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  for(let k=0;k<n;k++){g.fillStyle=cols[rr()*cols.length|0];g.fillRect(x0+rr()*(x1-x0),y0+rr()*(y1-y0),r*(.5+rr()),r*(.4+rr()*.6))}g.restore()}

/* richer trade furnishing: wall-hung pieces on the back and side walls, a tall piece at the keeper's front end, and a few trade touches */
function rich(bd,g,Q,F,H,k,r,L){const kind=bd.kind,fp=(a,b,z=0)=>Q(...F.W(a,b),z),bk=(b,z)=>fp(F.a0,b,z),sd=(a,z)=>fp(a,F.b0,z);
  /* contact shade where the walls meet the floor */
  {g.save();g.globalAlpha=.5;for(let s=0;s<6;s++){const e=.02+s*.035;poly(g,[fp(F.a0,F.b0+e*0),fp(F.a0+e,F.b0+e),fp(F.a0+e,F.b1),fp(F.a0,F.b1)],'rgba(0,0,0,.09)');poly(g,[fp(F.a0,F.b0),fp(F.a1,F.b0),fp(F.a1,F.b0+e),fp(F.a0+e,F.b0+e)],'rgba(0,0,0,.09)')}g.restore()}
  const steel=(x0,x1)=>LG(g,x0,0,x1,0,['#5c646c','#e8eef2','#9aa4ac','#4a5258']);
  const cube=(a,b,wa,wb,h,top,side,front)=>{const p=(da,db,z)=>fp(a+da,b+db,z);poly(g,[p(wa,0,h),p(wa,wb,h),p(wa,wb,0),p(wa,0,0)],front,'rgba(20,12,6,.7)',.6);poly(g,[p(0,wb,h),p(wa,wb,h),p(wa,wb,0),p(0,wb,0)],side,'rgba(20,12,6,.7)',.6);poly(g,[p(0,0,h),p(wa,0,h),p(wa,wb,h),p(0,wb,h)],top,'rgba(20,12,6,.7)',.6)};
  const shadow=(a,b,rx)=>{const p=fp(a,b);g.fillStyle='rgba(0,0,0,.32)';g.beginPath();g.ellipse(p[0],p[1],rx*k,rx*.5*k,0,0,TAU);g.fill()};
  const eA=F.a0+.42,eB=F.b1-.5;/* keeper's front end, behind the counter */
  if(kind=='smith'){
    /* tools hung on the back wall: hammers and tongs on pegs */
    const rail=[bk(F.bc+.35,H*.78),bk(F.b1-.25,H*.78)];g.strokeStyle='#3a2414';g.lineWidth=2.2*k;g.beginPath();g.moveTo(...rail[0]);g.lineTo(...rail[1]);g.stroke();
    for(let m=0;m<4;m++){const p=bk(F.bc+.55+m*.36,H*.78);g.fillStyle='#2a1a0c';g.fillRect(p[0]-.8,p[1]-1,1.6,2.5);
      if(m%2==0){g.fillStyle='#6a4426';g.fillRect(p[0]-.9*k,p[1]+1,1.8*k,15*k);g.fillStyle=steel(p[0]-4*k,p[0]+4*k);g.fillRect(p[0]-4.5*k,p[1]+14*k,9*k,4.5*k)}
      else{g.strokeStyle='#4a4e54';g.lineWidth=1.3*k;g.beginPath();g.moveTo(p[0],p[1]+1);g.lineTo(p[0]-2.5*k,p[1]+17*k);g.moveTo(p[0],p[1]+1);g.lineTo(p[0]+2.5*k,p[1]+17*k);g.stroke();g.strokeStyle='#2a2e32';g.beginPath();g.arc(p[0],p[1]+3*k,2*k,0,TAU);g.stroke()}}
    /* two more shields on the side wall */
    for(const[t,c]of[[.42,['#4a6ab8','#2a3a78','#141c3a']],[.62,['#4a9a5a','#2a5a32','#10281a']]]){const p=sd(F.a0+t*(F.a1-F.a0),H*.66);g.fillStyle=RG(g,p[0]-2,p[1]-3,10*k,c);g.beginPath();g.moveTo(p[0]-6*k,p[1]-7*k);g.lineTo(p[0]+6*k,p[1]-7*k);g.lineTo(p[0]+6*k,p[1]+1*k);g.quadraticCurveTo(p[0]+5*k,p[1]+7*k,p[0],p[1]+10*k);g.quadraticCurveTo(p[0]-5*k,p[1]+7*k,p[0]-6*k,p[1]+1*k);g.closePath();g.fill();g.strokeStyle='#c9a24a';g.lineWidth=1.1;g.stroke();g.strokeStyle='rgba(230,210,150,.8)';g.lineWidth=1.4*k;g.beginPath();g.moveTo(p[0],p[1]-6*k);g.lineTo(p[0],p[1]+8*k);g.moveTo(p[0]-5*k,p[1]-1*k);g.lineTo(p[0]+5*k,p[1]-1*k);g.stroke()}
    /* coal heap beside the forge */
    {const p=fp(F.a0+.3,F.b0+1.25);shadow(F.a0+.3,F.b0+1.25,9);for(let m=0;m<22;m++){const ang=r()*TAU,rr=r()*7*k;g.fillStyle=rgb([30,28,30],.6+r()*.9);g.beginPath();g.arc(p[0]+Math.cos(ang)*rr,p[1]-2*k+Math.sin(ang)*rr*.45-(7*k-rr)*.5,1.6*k,0,TAU);g.fill()}}
    /* armour stand: helm with plume, plate cuirass over mail, on a wooden cross */
    {shadow(eA,eB,10);const p=fp(eA,eB),x=p[0],y=p[1],s=k;g.fillStyle='#5a3a20';g.fillRect(x-1.2*s,y-30*s,2.4*s,30*s);g.fillRect(x-7*s,y-2*s,14*s,2*s);
      g.fillStyle='#6a7078';for(let m=0;m<7;m++)for(let n=0;n<5;n++){g.beginPath();g.arc(x-6*s+n*3*s,y-17*s+m*1.6*s,1.1*s,0,Math.PI);g.fill()}
      g.fillStyle=steel(x-8*s,x+8*s);g.beginPath();g.moveTo(x-7.5*s,y-33*s);g.lineTo(x+7.5*s,y-33*s);g.lineTo(x+6.5*s,y-20*s);g.quadraticCurveTo(x,y-16*s,x-6.5*s,y-20*s);g.closePath();g.fill();g.strokeStyle='#2a2e32';g.lineWidth=.6;g.stroke();
      g.strokeStyle='rgba(40,44,48,.7)';g.beginPath();g.moveTo(x,y-32*s);g.lineTo(x,y-18*s);g.stroke();
      for(const d of[-1,1]){g.fillStyle=steel(x+d*11*s-4*s,x+d*11*s+4*s);g.beginPath();g.ellipse(x+d*8.5*s,y-32*s,4.4*s,3.2*s,0,0,TAU);g.fill();g.strokeStyle='#2a2e32';g.stroke()}
      g.fillStyle='#c9a24a';g.fillRect(x-7*s,y-21*s,14*s,1.4*s);
      g.fillStyle=steel(x-5*s,x+5*s);g.beginPath();g.moveTo(x-5*s,y-35*s);g.lineTo(x-5*s,y-41*s);g.quadraticCurveTo(x,y-47*s,x+5*s,y-41*s);g.lineTo(x+5*s,y-35*s);g.closePath();g.fill();g.strokeStyle='#2a2e32';g.stroke();g.fillStyle='#14161a';g.fillRect(x-4*s,y-40*s,8*s,1.3*s);
      g.fillStyle=LG(g,0,y-52*s,0,y-44*s,['#ff5a4a','#a01a14']);g.beginPath();g.moveTo(x,y-45*s);g.quadraticCurveTo(x+3*s,y-53*s,x+9*s,y-50*s);g.quadraticCurveTo(x+4*s,y-49*s,x+1*s,y-44*s);g.fill()}
    /* grindstone on the side wall end of the keeper's corner */
    {const a=F.a0+.35,b=F.b0+2.1;if(b<eB-.6){shadow(a,b,8);const p=fp(a,b);g.fillStyle='#4a2e18';g.fillRect(p[0]-6*k,p[1]-9*k,1.6*k,9*k);g.fillRect(p[0]+4.4*k,p[1]-9*k,1.6*k,9*k);g.fillStyle=RG(g,p[0]-2*k,p[1]-14*k,9*k,['#b0aaa0','#7a746a','#4a463e']);g.beginPath();g.ellipse(p[0],p[1]-12*k,3*k,7.5*k,0,0,TAU);g.fill();g.strokeStyle='#2a2620';g.lineWidth=.7;g.stroke()}}
  }
  else if(kind=='potion'){
    /* herb garlands along the side wall too */
    for(let t=.15;t<.9;t+=.18){const p=sd(F.a0+t*(F.a1-F.a0),H);g.strokeStyle='#5a4426';g.lineWidth=.8;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0],p[1]+5);g.stroke();for(let m=0;m<8;m++){g.strokeStyle=rgb([[100,150,60],[180,140,60],[150,80,140],[90,130,90]][(m+t*10|0)%4],.7+r()*.5);g.lineWidth=1;g.beginPath();g.moveTo(p[0],p[1]+5);g.quadraticCurveTo(p[0]+(r()-.5)*4,p[1]+9,p[0]+(r()-.5)*7,p[1]+12+r()*6);g.stroke()}}
    /* big storage jars by the back wall */
    for(const[b,c,s]of[[F.b0+1.15,[150,96,60],1],[F.b0+1.5,[110,120,96],.8]]){const p=fp(F.a0+.25,b);shadow(F.a0+.25,b,7*s);g.fillStyle=LG(g,p[0]-6*k*s,0,p[0]+6*k*s,0,[rgb(c,.6),rgb(c,1.25),rgb(c,.7)]);g.beginPath();g.ellipse(p[0],p[1]-7*k*s,6*k*s,7.5*k*s,0,0,TAU);g.fill();g.fillStyle=rgb(c,.5);g.fillRect(p[0]-3*k*s,p[1]-16*k*s,6*k*s,3*k*s);g.fillStyle='#e8dcc0';g.fillRect(p[0]-3.5*k*s,p[1]-9*k*s,7*k*s,4*k*s);g.fillStyle='#7a5a3a';g.fillRect(p[0]-2*k*s,p[1]-8*k*s,4*k*s,.8*k*s)}
    /* distilling bench: burner, round flask, glass coil and a receiving bottle */
    {shadow(eA,eB,13);const p=fp(eA,eB),x=p[0],y=p[1],s=k;g.fillStyle='#5a3a22';g.fillRect(x-12*s,y-15*s,24*s,3*s);g.fillStyle='#3e2814';g.fillRect(x-11*s,y-12*s,2*s,12*s);g.fillRect(x+9*s,y-12*s,2*s,12*s);g.fillRect(x-11*s,y-5*s,22*s,1.5*s);
      g.fillStyle='#2a2a2e';g.fillRect(x-8*s,y-19*s,6*s,4*s);bd.flames=(bd.flames||[]).concat([[x-5*s,y-20*s]]);
      g.fillStyle=RG(g,x-6.5*s,y-26*s,7*s,['rgba(255,255,255,.9)','rgba(120,220,160,.75)','rgba(40,120,80,.8)']);g.beginPath();g.arc(x-5*s,y-25*s,5.2*s,0,TAU);g.fill();g.strokeStyle='rgba(230,255,240,.7)';g.lineWidth=.6;g.stroke();g.fillStyle='rgba(200,240,220,.6)';g.fillRect(x-6*s,y-35*s,2*s,6*s);
      g.strokeStyle='rgba(210,240,230,.75)';g.lineWidth=1.1*s;g.beginPath();g.moveTo(x-5*s,y-35*s);g.quadraticCurveTo(x+2*s,y-40*s,x+5*s,y-30*s);for(let m=0;m<3;m++)g.quadraticCurveTo(x+9*s,y-28*s+m*3*s,x+5*s,y-27*s+m*3*s);g.stroke();
      g.fillStyle=LG(g,x+4*s,0,x+10*s,0,['rgba(150,60,180,.9)','rgba(220,140,255,.9)','rgba(110,40,140,.9)']);g.fillRect(x+4*s,y-23*s,6*s,8*s);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(x+5*s,y-22*s,1*s,5*s);bd.still=[x-5*s,y-27*s]}
    /* mortar on the floor by the jars */
  }
  else if(kind=='sage'){
    /* a scroll rack: lattice of pigeon-holes with rolled scrolls */
    {shadow(eA,eB,11);const p=fp(eA,eB),x=p[0],y=p[1],s=k;g.fillStyle=LG(g,x-11*s,0,x+11*s,0,['#3a2414','#6a4426','#3a2414']);g.fillRect(x-11*s,y-38*s,22*s,38*s);g.fillStyle='#1a0e06';
      for(let m=0;m<5;m++)for(let n=0;n<4;n++){const cx=x-8.2*s+n*5.5*s,cy=y-34*s+m*6.6*s;g.fillStyle='#1a0e06';g.fillRect(cx-2.2*s,cy-2.4*s,4.4*s,5*s);if(r()<.78){g.fillStyle=['#efe4c8','#e8d6a8','#d8c8a0'][r()*3|0];g.beginPath();g.arc(cx,cy,1.9*s,0,TAU);g.fill();g.strokeStyle='#8a6a44';g.lineWidth=.4;g.beginPath();g.arc(cx,cy,.9*s,0,TAU);g.stroke();if(r()<.3){g.fillStyle='#a02a2a';g.fillRect(cx-.6*s,cy+1.2*s,1.2*s,1.2*s)}}}
      g.strokeStyle='#2a1a0c';g.lineWidth=.8;g.strokeRect(x-11*s,y-38*s,22*s,38*s)}
    /* magic circle inlaid in the floor of the customer side */
    {const a=(F.aC+F.a1)/2+.1,b=F.bc,c=fp(a,b),R0=(F.a1-F.aC)*.36;const ring=(rad,col,lw)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();for(let m=0;m<=48;m++){const t=m/48*TAU,q=fp(a+Math.cos(t)*rad,b+Math.sin(t)*rad);m?g.lineTo(...q):g.moveTo(...q)}g.stroke()};
      ring(R0,'rgba(200,170,255,.55)',1.4);ring(R0*.86,'rgba(200,170,255,.35)',.8);ring(R0*.5,'rgba(200,170,255,.4)',.8);
      g.strokeStyle='rgba(210,185,255,.45)';g.lineWidth=.8;g.beginPath();for(let m=0;m<=5;m++){const t=m*2/5*TAU-Math.PI/2,q=fp(a+Math.cos(t)*R0*.86,b+Math.sin(t)*R0*.86);m?g.lineTo(...q):g.moveTo(...q)}g.stroke();
      g.fillStyle='rgba(225,205,255,.6)';for(let m=0;m<12;m++){const t=m/12*TAU,q=fp(a+Math.cos(t)*R0*.93,b+Math.sin(t)*R0*.93);g.fillRect(q[0]-1,q[1]-.6,2,1.2)}
      bd.circle=[c[0],c[1],R0]}
    /* floating books by the bookcase (animated in fx) */
    bd.books=[0,1,2].map(m=>{const q=fp(F.a0+.7,F.b0+.6+m*.5,H*(.55+m*.08));return[q[0],q[1],m]});
    /* hanging star lanterns along the side wall */
    for(const t of[.35,.7]){const p=sd(F.a0+t*(F.a1-F.a0),H*.86);g.strokeStyle='#3a2a1a';g.lineWidth=.6;g.beginPath();g.moveTo(p[0],p[1]-8);g.lineTo(p[0],p[1]);g.stroke();g.fillStyle='#2a1e3a';g.fillRect(p[0]-2.5*k,p[1],5*k,6*k);g.fillStyle='#e8dcff';g.fillRect(p[0]-1.5*k,p[1]+1*k,3*k,4*k);(bd.lamps=bd.lamps||[]).push([p[0],p[1]+4*k])}
  }
  else if(kind=='armor'){
    /* b414 armourer: a plumed plate harness by the keeper, a leather jerkin over a linen shirt on a second stand, a row of painted shields on the side wall */
    const harness=(a,b,plate)=>{shadow(a,b,10);const p=fp(a,b),x=p[0],y=p[1],s=k;g.fillStyle='#5a3a20';g.fillRect(x-1.2*s,y-30*s,2.4*s,30*s);g.fillRect(x-7*s,y-2*s,14*s,2*s);
      if(plate){g.fillStyle='#6a7078';for(let m=0;m<7;m++)for(let n=0;n<5;n++){g.beginPath();g.arc(x-6*s+n*3*s,y-17*s+m*1.6*s,1.1*s,0,Math.PI);g.fill()}
        g.fillStyle=steel(x-8*s,x+8*s);g.beginPath();g.moveTo(x-7.5*s,y-33*s);g.lineTo(x+7.5*s,y-33*s);g.lineTo(x+6.5*s,y-20*s);g.quadraticCurveTo(x,y-16*s,x-6.5*s,y-20*s);g.closePath();g.fill();g.strokeStyle='#2a2e32';g.lineWidth=.6;g.stroke();
        g.strokeStyle='#d8b050';g.lineWidth=.9*s;g.beginPath();g.moveTo(x-5*s,y-31*s);g.lineTo(x,y-25*s);g.lineTo(x+5*s,y-31*s);g.stroke();
        for(const d of[-1,1]){for(let m=0;m<3;m++){g.fillStyle=steel(x+d*9*s-4*s,x+d*9*s+4*s);g.beginPath();g.ellipse(x+d*(8.5+m*.6)*s,y-(32-m*2.2)*s,(4.6-m*.7)*s,(3.2-m*.4)*s,d*.2,0,TAU);g.fill();g.strokeStyle='#2a2e32';g.lineWidth=.5;g.stroke()}}
        g.fillStyle='#c9a24a';g.fillRect(x-7*s,y-21*s,14*s,1.4*s);
        g.fillStyle=steel(x-5*s,x+5*s);g.beginPath();g.moveTo(x-5*s,y-35*s);g.lineTo(x-5*s,y-41*s);g.quadraticCurveTo(x,y-47*s,x+5*s,y-41*s);g.lineTo(x+5*s,y-35*s);g.closePath();g.fill();g.strokeStyle='#2a2e32';g.stroke();g.fillStyle='#14161a';g.fillRect(x-4*s,y-40*s,8*s,1.3*s);g.fillRect(x-.5*s,y-40*s,1*s,4*s);
        g.fillStyle=LG(g,0,y-54*s,0,y-44*s,['#ffd86a','#c8902a']);g.beginPath();g.moveTo(x-1*s,y-45.5*s);g.quadraticCurveTo(x-2*s,y-54*s,x+6*s,y-55*s);g.quadraticCurveTo(x+11*s,y-53*s,x+10*s,y-47*s);g.quadraticCurveTo(x+6*s,y-51*s,x+1.2*s,y-45*s);g.fill()}
      else{/* linen shirt under a laced leather jerkin, a cloth cap on top */
        g.fillStyle=LG(g,x-8*s,0,x+8*s,0,['#cfc4ac','#f2ead8','#b8ac94']);g.beginPath();g.moveTo(x-9*s,y-32*s);g.lineTo(x+9*s,y-32*s);g.lineTo(x+7*s,y-26*s);g.lineTo(x+6*s,y-15*s);g.lineTo(x-6*s,y-15*s);g.lineTo(x-7*s,y-26*s);g.closePath();g.fill();
        g.fillStyle=LG(g,x-6*s,0,x+6*s,0,['#5a3418','#9a6236','#4a2a12']);g.beginPath();g.moveTo(x-6.5*s,y-31*s);g.lineTo(x-1.4*s,y-31*s);g.lineTo(x-1.4*s,y-17*s);g.lineTo(x-6.2*s,y-17*s);g.closePath();g.moveTo(x+6.5*s,y-31*s);g.lineTo(x+1.4*s,y-31*s);g.lineTo(x+1.4*s,y-17*s);g.lineTo(x+6.2*s,y-17*s);g.closePath();g.fill();
        g.strokeStyle='#e8d6a8';g.lineWidth=.5*s;for(let m=0;m<4;m++){g.beginPath();g.moveTo(x-1.4*s,y-(29-m*3)*s);g.lineTo(x+1.4*s,y-(27.5-m*3)*s);g.stroke()}
        g.fillStyle='#3a2414';g.fillRect(x-6.6*s,y-19*s,13.2*s,1.6*s);g.fillStyle='#c9a24a';g.fillRect(x-1*s,y-19.2*s,2*s,2*s);
        g.fillStyle=LG(g,0,y-42*s,0,y-35*s,['#7a3a2a','#4a1e14']);g.beginPath();g.ellipse(x,y-36*s,5*s,5*s,0,Math.PI,TAU);g.fill();g.fillRect(x-5.6*s,y-36.5*s,11.2*s,1.6*s)}};
    harness(eA,eB,1);harness(F.a0+.32,F.b0+1.2,0);
    /* shields on the side wall, each with its own device */
    for(const[t,c,dv]of[[.3,['#c8503a','#8a2a1e','#3a100a'],0],[.5,['#4a6ab8','#2a3a78','#141c3a'],1],[.7,['#4a9a5a','#2a5a32','#10281a'],2]]){const p=sd(F.a0+t*(F.a1-F.a0),H*.64);g.fillStyle=RG(g,p[0]-2,p[1]-3,10*k,c);g.beginPath();g.moveTo(p[0]-6*k,p[1]-7*k);g.lineTo(p[0]+6*k,p[1]-7*k);g.lineTo(p[0]+6*k,p[1]+1*k);g.quadraticCurveTo(p[0]+5*k,p[1]+7*k,p[0],p[1]+10*k);g.quadraticCurveTo(p[0]-5*k,p[1]+7*k,p[0]-6*k,p[1]+1*k);g.closePath();g.fill();g.strokeStyle='#c9a24a';g.lineWidth=1.1;g.stroke();
      g.strokeStyle='rgba(235,215,155,.85)';g.fillStyle='rgba(235,215,155,.85)';g.lineWidth=1.3*k;g.beginPath();if(dv==0){g.moveTo(p[0]-5*k,p[1]-6*k);g.lineTo(p[0]+5*k,p[1]+5*k);g.stroke()}else if(dv==1){g.moveTo(p[0],p[1]-6*k);g.lineTo(p[0],p[1]+8*k);g.moveTo(p[0]-5*k,p[1]-1*k);g.lineTo(p[0]+5*k,p[1]-1*k);g.stroke()}else{g.arc(p[0],p[1]-.5*k,2.6*k,0,TAU);g.fill()}}
  }
  else{/* jewel */
    /* gold damask on the upper walls */
    g.save();g.fillStyle='rgba(230,200,120,.22)';for(const w of[0,1]){const len=w?F.a1-F.a0:F.b1-F.b0;for(let s=.2;s<len-.1;s+=.28)for(let z=H*.48;z<H*.95;z+=7*k){const q=w?sd(F.a0+s+((z/(7*k)|0)%2)*.14,z):bk(F.b0+s+((z/(7*k)|0)%2)*.14,z);g.beginPath();g.moveTo(q[0],q[1]-2.2*k);g.lineTo(q[0]+1.4*k,q[1]);g.lineTo(q[0],q[1]+2.2*k);g.lineTo(q[0]-1.4*k,q[1]);g.fill()}}g.restore();
    /* tall glass cabinet with velvet shelves */
    {shadow(eA,eB,11);const p=fp(eA,eB),x=p[0],y=p[1],s=k;g.fillStyle=LG(g,x-10*s,0,x+10*s,0,['#4a2a14','#7a5030','#4a2a14']);g.fillRect(x-10*s,y-44*s,20*s,44*s);g.fillStyle='#c9a24a';g.fillRect(x-10.5*s,y-45.5*s,21*s,2*s);
      for(let m=0;m<4;m++){const cy=y-40*s+m*9.5*s;g.fillStyle='#5a1426';g.fillRect(x-8*s,cy,16*s,7.5*s);for(let n=0;n<3;n++){const gx=x-5*s+n*5*s,gy=cy+4*s,c=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a','#c07aff','#fff4e0'][(m*3+n)%6];if((m+n)%2){g.strokeStyle='#ffd65a';g.lineWidth=.9*s;g.beginPath();g.arc(gx,gy,1.8*s,0,TAU);g.stroke();g.fillStyle=c;g.beginPath();g.arc(gx,gy-2*s,1*s,0,TAU);g.fill()}else{g.fillStyle=c;g.beginPath();g.moveTo(gx,gy-2.6*s);g.lineTo(gx+2*s,gy-.4*s);g.lineTo(gx,gy+1.8*s);g.lineTo(gx-2*s,gy-.4*s);g.fill();g.fillStyle='rgba(255,255,255,.7)';g.fillRect(gx-.8*s,gy-1.6*s,.9*s,.9*s)}(bd.sp=bd.sp||[]).push([gx,gy-1*s])}}
      g.fillStyle='rgba(200,240,255,.16)';g.fillRect(x-8*s,y-41*s,16*s,38*s);g.strokeStyle='rgba(240,250,255,.55)';g.lineWidth=.5;g.strokeRect(x-8*s,y-41*s,16*s,38*s);g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.moveTo(x-7*s,y-40*s);g.lineTo(x-4*s,y-40*s);g.lineTo(x-7*s,y-30*s);g.fill()}
    /* necklace bust on a pedestal by the back wall */
    {const a=F.a0+.3,b=F.b0+1.25,p=fp(a,b),x=p[0],y=p[1],s=k;shadow(a,b,7);g.fillStyle=LG(g,x-4*s,0,x+4*s,0,['#c8c0b0','#f4efe4','#a8a090']);g.fillRect(x-3.5*s,y-14*s,7*s,14*s);g.fillStyle='#c9a24a';g.fillRect(x-4.5*s,y-15*s,9*s,1.6*s);
      g.fillStyle=LG(g,0,y-30*s,0,y-15*s,['#3a1a2a','#1a0a14']);g.beginPath();g.moveTo(x-7*s,y-15*s);g.quadraticCurveTo(x-7*s,y-24*s,x-2*s,y-25*s);g.lineTo(x-1.5*s,y-30*s);g.lineTo(x+1.5*s,y-30*s);g.lineTo(x+2*s,y-25*s);g.quadraticCurveTo(x+7*s,y-24*s,x+7*s,y-15*s);g.closePath();g.fill();
      g.strokeStyle='#ffd65a';g.lineWidth=.9*s;g.beginPath();g.ellipse(x,y-24*s,4*s,3*s,0,.1,Math.PI-.1);g.stroke();g.fillStyle='#ff4a6a';g.beginPath();g.moveTo(x,y-22.5*s);g.lineTo(x+1.6*s,y-20.5*s);g.lineTo(x,y-18.5*s);g.lineTo(x-1.6*s,y-20.5*s);g.fill();(bd.sp=bd.sp||[]).push([x,y-20.5*s])}
  }
}

function buildArt(bd){const F=bd.V||bd.F,L=LOOK[bd.kind],r=rng(bd.i*131+bd.j*7),k=F.k,H=Math.round(56*k);
  const B=canvasFor(bd),g=B.g,Q=B.Q,{x0,x1,y0,y1}=F;
  /* ---- floor ---- */
  const fl=[Q(x0,y0),Q(x1,y0),Q(x1,y1),Q(x0,y1)];poly(g,fl,rgb(L.fl,.8));
  g.save();poly(g,fl);g.clip();
  if(L.floor=='wood'){/* planks running along b */const n=Math.round((F.a1-F.a0)/.26);for(let s=0;s<n;s++){const a=lerp(F.a0,F.a1,s/n),a2=lerp(F.a0,F.a1,(s+1)/n),kk=.82+r()*.3;
      const p=[Q(...F.W(a,F.b0)),Q(...F.W(a2,F.b0)),Q(...F.W(a2,F.b1)),Q(...F.W(a,F.b1))];poly(g,p,rgb(L.fl,kk));
      let b=F.b0-r()*.8;while(b<F.b1){b+=.7+r()*.9;const q1=Q(...F.W(a,b)),q2=Q(...F.W(a2,b));g.strokeStyle='rgba(30,16,6,.55)';g.lineWidth=.8;g.beginPath();g.moveTo(...q1);g.lineTo(...q2);g.stroke()}
      for(let m=0;m<6;m++){const t=r(),q1=Q(...F.W(lerp(a,a2,.2+r()*.6),lerp(F.b0,F.b1,t))),q2=Q(...F.W(lerp(a,a2,.2+r()*.6),lerp(F.b0,F.b1,Math.min(1,t+.1+r()*.2))));g.strokeStyle=`rgba(40,20,8,${.12+r()*.12})`;g.lineWidth=.6;g.beginPath();g.moveTo(...q1);g.lineTo(...q2);g.stroke()}
      g.strokeStyle='rgba(20,10,4,.7)';g.lineWidth=.9;g.beginPath();g.moveTo(...p[0]);g.lineTo(...p[3]);g.stroke()}}
  else if(L.floor=='stone'){const n=Math.round((x1-x0)/.42),m=Math.round((y1-y0)/.42);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const ax=lerp(x0,x1,i/n),bx=lerp(x0,x1,(i+1)/n),ay=lerp(y0,y1,j/m),by=lerp(y0,y1,(j+1)/m),e=.025;
      const p=[Q(ax+e,ay+e),Q(bx-e,ay+e),Q(bx-e,by-e),Q(ax+e,by-e)];const kk=.75+r()*.4;poly(g,p,rgb(L.fl,kk));g.strokeStyle='rgba(255,240,220,.12)';g.lineWidth=.7;g.beginPath();g.moveTo(...p[3]);g.lineTo(...p[0]);g.lineTo(...p[1]);g.stroke()}
    g.fillStyle='rgba(16,10,6,.55)';}
  else{const n=Math.round((x1-x0)/.5),m=Math.round((y1-y0)/.5);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const ax=lerp(x0,x1,i/n),bx=lerp(x0,x1,(i+1)/n),ay=lerp(y0,y1,j/m),by=lerp(y0,y1,(j+1)/m);
      const p=[Q(ax,ay),Q(bx,ay),Q(bx,by),Q(ax,by)];poly(g,p,rgb((i+j)%2?L.fl:L.fl2,.9+r()*.12));g.strokeStyle=(i+j)%2?'rgba(120,110,100,.35)':'rgba(200,200,210,.18)';g.lineWidth=.5;g.beginPath();g.moveTo(...Q(lerp(ax,bx,r()),ay));g.lineTo(...Q(lerp(ax,bx,r()),by));g.stroke()}
    g.fillStyle='rgba(255,255,255,.06)';poly(g,fl);g.fill()}
  speck(g,fl,260,.9,['rgba(0,0,0,.18)','rgba(255,240,210,.1)','rgba(40,24,10,.2)'],r);
  /* rug on the customer side */
  if(L.rug){const ra=F.aC+.35,rb=F.a1-.45,c0=F.b0+.75,c1=F.b1-.75;if(rb>ra&&c1>c0){const p=[Q(...F.W(ra,c0)),Q(...F.W(rb,c0)),Q(...F.W(rb,c1)),Q(...F.W(ra,c1))];poly(g,p,rgb(L.rug),'rgba(230,190,110,.7)',1.2);
    const e=.12,p2=[Q(...F.W(ra+e,c0+e)),Q(...F.W(rb-e,c0+e)),Q(...F.W(rb-e,c1-e)),Q(...F.W(ra+e,c1-e))];poly(g,p2,null,'rgba(230,190,110,.45)',.8);const cc=Q(...F.W((ra+rb)/2,(c0+c1)/2));g.fillStyle='rgba(230,190,110,.35)';g.beginPath();g.ellipse(cc[0],cc[1],10*k,5*k,0,0,TAU);g.fill()}}
  /* shade towards the back walls */
  g.fillStyle=LG(g,0,Q(x0,y0)[1],0,Q(x1,y1)[1],['rgba(0,0,0,.45)','rgba(0,0,0,0)']);poly(g,fl);g.fill();
  g.restore();
  /* ---- back walls (inside faces) ---- */
  const wall=(p0,p1,shade,seed)=>{const rr=rng(seed),pts=[Q(...p0,0),Q(...p1,0),Q(...p1,H),Q(...p0,H)],at=(t,z)=>Q(lerp(p0[0],p1[0],t),lerp(p0[1],p1[1],t),z);
    poly(g,pts,rgb(L.up));const sb=H*.4;
    /* stone base */g.save();poly(g,[at(0,0),at(1,0),at(1,sb),at(0,sb)]);g.clip();poly(g,pts,rgb(L.wall,.8));
    for(let z=0,row=0;z<sb;z+=5.2*k,row++){let t=-(row%2)*.04;while(t<1){const tw=.07+rr()*.06,c=rgb(L.wall,.75+rr()*.35);const q=[at(t+.004,z+.6),at(t+tw-.004,z+.6),at(t+tw-.004,z+5.2*k-.6),at(t+.004,z+5.2*k-.6)];poly(g,q,c);g.strokeStyle='rgba(255,240,220,.15)';g.lineWidth=.5;g.beginPath();g.moveTo(...q[3]);g.lineTo(...q[2]);g.stroke();t+=tw}}g.restore();
    if(L.floor=='stone'){/* the smithy is stone all the way up */g.save();poly(g,[at(0,sb),at(1,sb),at(1,H),at(0,H)]);g.clip();for(let z=sb,row=1;z<H;z+=5.2*k,row++){let t=-(row%2)*.04;while(t<1){const tw=.07+rr()*.06;poly(g,[at(t+.004,z+.6),at(t+tw-.004,z+.6),at(t+tw-.004,z+5.2*k-.6),at(t+.004,z+5.2*k-.6)],rgb(L.wall,.7+rr()*.35));t+=tw}}g.restore()}
    else{speck(g,[at(0,sb),at(1,sb),at(1,H),at(0,H)],120,.8,['rgba(120,90,60,.18)','rgba(255,255,240,.15)'],rr);
      for(const t of[0,.33,.66,1]){poly(g,[at(Math.max(0,t-.015),sb),at(Math.min(1,t+.015),sb),at(Math.min(1,t+.015),H),at(Math.max(0,t-.015),H)],rgb(L.beam))}
      poly(g,[at(0,sb-1.5),at(1,sb-1.5),at(1,sb+2),at(0,sb+2)],rgb(L.beam))}
    if(shade)poly(g,pts,`rgba(10,8,20,${shade})`);
    /* cut top of the wall, showing its thickness */
    poly(g,[at(0,H),at(1,H),at(1,H+2.5),at(0,H+2.5)],rgb(L.beam,.7),'#1e140c',.6);
    g.fillStyle=LG(g,0,at(0,0)[1]-H*.25,0,at(0,0)[1],['rgba(0,0,0,0)','rgba(0,0,0,.3)']);poly(g,pts);g.fill();
    return at};
  const wX=wall([x0,y1],[x0,y0],.18,11),wY=wall([x0,y0],[x1,y0],0,12);/* wX: from front-left to the back corner; wY: back corner to the right */
  /* window with daylight on the lighter wall */
  {const at=wY,t0=.62,t1=.8,z0=H*.5,z1=H*.85;poly(g,[at(t0-.01,z0-1),at(t1+.01,z0-1),at(t1+.01,z1+1),at(t0-.01,z1+1)],rgb(L.beam,.6));const wq=[at(t0,z0),at(t1,z0),at(t1,z1),at(t0,z1)];poly(g,wq,LG(g,0,wq[2][1],0,wq[0][1],['#cfe6ff','#ffe6b0']));
    g.strokeStyle=rgb(L.beam,.6);g.lineWidth=1;g.beginPath();g.moveTo(...at((t0+t1)/2,z0));g.lineTo(...at((t0+t1)/2,z1));g.moveTo(...at(t0,(z0+z1)/2));g.lineTo(...at(t1,(z0+z1)/2));g.stroke();
    /* the patch of sunlight it throws on the floor */const fp=[Q(lerp(x0,x1,t0)+.2,y0+.5),Q(lerp(x0,x1,t1)+.35,y0+.5),Q(lerp(x0,x1,t1)+.55,y0+1.25),Q(lerp(x0,x1,t0)+.4,y0+1.25)];g.save();g.globalCompositeOperation='screen';poly(g,fp,'rgba(255,230,180,.22)');g.restore()}
  /* trade furnishing on the walls */
  const shelf=(at,t0,t1,z)=>{poly(g,[at(t0,z),at(t1,z),at(t1,z-1.8),at(t0,z-1.8)],rgb(L.beam,1.2),'rgba(0,0,0,.4)',.5)};
  const bottle=(x,y,s,c,sh)=>{const cc=hex(c);g.fillStyle=LG(g,x-s,0,x+s,0,[rgb(cc,1.25),rgb(cc,.8),rgb(cc,.45)]);if(sh){g.beginPath();g.arc(x,y-s,s,0,TAU);g.fill();g.fillRect(x-s*.35,y-s*2.6,s*.7,s*1.2)}else{g.fillRect(x-s*.7,y-s*2.4,s*1.4,s*2.4)}g.fillStyle='#8a6a44';g.fillRect(x-s*.35,y-s*(sh?3:2.9),s*.7,s*.6);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(x-s*.5,y-s*(sh?1.6:2),s*.25,s*.8)};
  const kind=bd.kind;
  if(kind=='potion'||kind=='sage'||kind=='jewel'){for(const[at,ta,tb]of[[wX,.08,.92],[wY,.06,.56]])for(const z of(kind=='sage'?[H*.32,H*.55,H*.78]:[H*.5,H*.72])){
      if(kind=='sage'){/* bookcase rows */const p0=at(ta,z-H*.2),p1=at(tb,z);poly(g,[at(ta,z-H*.21),at(tb,z-H*.21),at(tb,z+1),at(ta,z+1)],'#120a06');let t=ta+.01;while(t<tb-.02){const tw=.018+r()*.02,bh=H*(.12+r()*.07),c=[[110,40,40],[40,70,110],[70,60,110],[60,90,60],[120,100,50]][r()*5|0];poly(g,[at(t,z-H*.2),at(t+tw,z-H*.2),at(t+tw,z-H*.2+bh),at(t,z-H*.2+bh)],rgb(c,.8+r()*.4));t+=tw+.003}shelf(at,ta,tb,z-H*.2)}
      else{shelf(at,ta,tb,z);let t=ta+.03;while(t<tb-.03){const p=at(t,z);if(kind=='potion')bottle(p[0],p[1],1.4+r()*.8,['#c83a3a','#3a6ad0','#3aa85a','#d0a030','#9a40c0'][r()*5|0],r()<.5);else{const c=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a','#c07aff'][r()*5|0];g.fillStyle='#3a1420';g.fillRect(p[0]-3,p[1]-2.5,6,2.5);g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]-6);g.lineTo(p[0]+2.2,p[1]-3.5);g.lineTo(p[0],p[1]-1.5);g.lineTo(p[0]-2.2,p[1]-3.5);g.fill();(bd.sp=bd.sp||[]).push([p[0],p[1]-4])}t+=.06+r()*.03}}}}
  if(kind=='potion'){/* herb bundles hanging from the wall top */for(let t=.1;t<.95;t+=.16){const p=wY(t,H);g.strokeStyle='#5a4426';g.lineWidth=.8;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0],p[1]+5);g.stroke();for(let m=0;m<7;m++){g.strokeStyle=rgb([[120,150,60],[170,150,70],[140,90,150]][(t*10|0)%3],.7+r()*.5);g.beginPath();g.moveTo(p[0],p[1]+5);g.lineTo(p[0]+(r()-.5)*6,p[1]+11+r()*5);g.stroke()}}}
  if(kind=='smith'){/* weapon rack on the right back wall */const ta=.1,tb=.55;poly(g,[wY(ta,H*.35),wY(tb,H*.35),wY(tb,H*.9),wY(ta,H*.9)],rgb([96,64,38]),'#2a1a0c',.8);
    for(let m=0;m<5;m++){const p=wY(ta+.04+m*.065,H*.4);g.fillStyle=LG(g,p[0]-1.5,0,p[0]+1.5,0,['#8a929a','#eef2f4','#8a929a']);g.beginPath();g.moveTo(p[0]-1.4,p[1]);g.lineTo(p[0]+1.4,p[1]);g.lineTo(p[0]+1.4,p[1]-H*.36);g.lineTo(p[0],p[1]-H*.42);g.lineTo(p[0]-1.4,p[1]-H*.36);g.closePath();g.fill();g.fillStyle='#8a6a2a';g.fillRect(p[0]-3.5,p[1]-1.5,7,2);g.fillStyle='#4a2c16';g.fillRect(p[0]-.8,p[1],1.6,5)}
    const sp=wY(tb-.08,H*.66);g.fillStyle=RG(g,sp[0]-2,sp[1]-2,9,['#b84a3a','#7a2a22','#3a120c']);g.beginPath();g.ellipse(sp[0],sp[1],7,8,0,0,TAU);g.fill();g.strokeStyle='#c9a24a';g.lineWidth=1.2;g.stroke();g.fillStyle='#d8dde2';g.beginPath();g.arc(sp[0],sp[1],2,0,TAU);g.fill()}
  if(kind=='armor'){/* helm shelves on the long wall, gauntlets and boots on the low one */for(const[at,ta,tb]of[[wX,.08,.92],[wY,.06,.56]])for(const z of[H*.5,H*.74]){shelf(at,ta,tb,z);let t=ta+.05;
      while(t<tb-.05){const p=at(t,z),x=p[0],y=p[1],c=[['#7a828a','#e6ecf0'],['#8a6a3a','#d8b070'],['#6a5a4a','#a88a6a']][r()*3|0];
        if(z>H*.6){g.fillStyle=LG(g,x-3.4,0,x+3.4,0,[c[0],c[1],c[0]]);g.beginPath();g.ellipse(x,y-3.4,3.4,3.4,0,Math.PI,TAU);g.fill();g.fillRect(x-3.4,y-3.4,6.8,3);g.fillStyle='#14161a';g.fillRect(x-2.4,y-2.8,4.8,.8);if(r()<.4){g.fillStyle='#c83a2e';g.fillRect(x-.5,y-8.5,1,2.6)}}
        else{g.fillStyle=c[0];g.fillRect(x-3,y-5,2.4,5);g.fillRect(x+.6,y-5,2.4,5);g.fillRect(x-3,y-1.4,3.4,1.4);g.fillRect(x+.6,y-1.4,3.4,1.4);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x-2.6,y-4.6,.6,3.6);g.fillRect(x+1,y-4.6,.6,3.6)}
        t+=.09+r()*.03}}
    /* cloaks on pegs at the end of the low wall */for(const[t,c]of[[.72,['#7a2a3a','#3a1018']],[.84,['#2a4a7a','#10203a']]]){const p=wY(t,H*.86);g.fillStyle='#2a1a0c';g.fillRect(p[0]-1,p[1]-1,2,2);g.fillStyle=LG(g,0,p[1],0,p[1]+H*.4,c);g.beginPath();g.moveTo(p[0]-2,p[1]);g.lineTo(p[0]+2,p[1]);g.lineTo(p[0]+5,p[1]+H*.4);g.quadraticCurveTo(p[0],p[1]+H*.43,p[0]-5,p[1]+H*.4);g.closePath();g.fill()}}
  if(kind=='jewel'){/* gilded mirror */const p=wY(.86,H*.55);g.fillStyle=LG(g,p[0]-6,0,p[0]+6,0,['#8a6418','#f0d07a','#8a6418']);g.beginPath();g.ellipse(p[0],p[1],6.5,10,0,0,TAU);g.fill();g.fillStyle=LG(g,p[0]-5,p[1]-9,p[0]+5,p[1]+9,['#b8c8d0','#4a5a64']);g.beginPath();g.ellipse(p[0],p[1],5,8.5,0,0,TAU);g.fill()}
  if(kind=='sage'){/* star chart */const p=wY(.8,H*.6);g.fillStyle='#1a1830';g.beginPath();g.ellipse(p[0],p[1],8,9,-.45,0,TAU);g.fill();g.strokeStyle='#c9a24a';g.lineWidth=1;g.stroke();g.fillStyle='#e8e0ff';for(let m=0;m<10;m++){g.fillRect(p[0]+(r()-.5)*10,p[1]+(r()-.5)*11,1,1)}}
  /* keeper's corner: the trade centrepiece by the back corner */
  if(kind=='smith'){/* forge in the back corner with a stone hood */const c=[F.x0+.1,F.y0+.1],p0=Q(c[0],c[1]+.9,0),p1=Q(c[0]+.9,c[1],0),top=Q(c[0]+.5,c[1]+.5,26*k),base=Q(c[0]+.5,c[1]+.5,0);
    const bx=(x,y,w,d,h,col)=>{const a=Q(x,y,h),b2=Q(x+w,y,h),c2=Q(x+w,y+d,h),d2=Q(x,y+d,h),e=Q(x+w,y+d,0),f=Q(x,y+d,0),gg=Q(x+w,y,0);poly(g,[d2,c2,e,f],rgb([110,96,84],.75),'#1e140c',.6);poly(g,[c2,b2,gg,e],rgb([110,96,84],.95),'#1e140c',.6);poly(g,[a,b2,c2,d2],rgb([130,116,104]),'#1e140c',.6)};
    bx(F.x0+.12,F.y0+.12,.85,.85,20*k);const m=Q(F.x0+.55,F.y0+.97,9*k),m2=Q(F.x0+.97,F.y0+.55,9*k);g.fillStyle='#120804';g.beginPath();g.ellipse(m[0],m[1],5*k,4*k,0,0,TAU);g.fill();g.beginPath();g.ellipse(m2[0],m2[1],5*k,4*k,0,0,TAU);g.fill();bd.fire=[[m[0],m[1]],[m2[0],m2[1]]];
    const hb=Q(F.x0+.55,F.y0+.55,20*k);poly(g,[[hb[0]-16*k,hb[1]-4],[hb[0]+16*k,hb[1]-4],[hb[0]+7*k,hb[1]-(H-20*k)],[hb[0]-7*k,hb[1]-(H-20*k)]],rgb([90,80,72]),'#1e140c',.6)}
  else if(kind=='potion'){/* drying table with jars */const p=Q(...F.W(F.a0+.35,F.b0+.4),0);g.fillStyle='#5a3a22';g.fillRect(p[0]-9,p[1]-12,18,4);g.fillRect(p[0]-8,p[1]-8,2,8);g.fillRect(p[0]+6,p[1]-8,2,8);for(let m=0;m<4;m++)bottle(p[0]-6+m*4,p[1]-12,1.3,['#c83a3a','#3a6ad0','#3aa85a','#d0a030'][m],m%2)}
  else if(kind=='sage'){/* tall candle stand */const p=Q(...F.W(F.a0+.35,F.b0+.35),0);g.fillStyle='#3a2a1a';g.fillRect(p[0]-1,p[1]-24,2,24);g.fillRect(p[0]-5,p[1]-2,10,2);g.fillStyle='#f2e8cc';g.fillRect(p[0]-1.4,p[1]-30,2.8,6);bd.flames=[[p[0],p[1]-32]]}
  else if(kind=='armor'){/* whetstone bench with a polishing cloth */const p=Q(...F.W(F.a0+.35,F.b0+.35),0);g.fillStyle='#5a3a22';g.fillRect(p[0]-8,p[1]-10,16,3);g.fillRect(p[0]-7,p[1]-7,2,7);g.fillRect(p[0]+5,p[1]-7,2,7);g.fillStyle='#8a8478';g.fillRect(p[0]-5,p[1]-13,7,3);g.fillStyle='#e8dcc0';g.fillRect(p[0]+3,p[1]-12,4,2)}
  else{/* small safe */const p=Q(...F.W(F.a0+.35,F.b0+.35),0);g.fillStyle='#3a3e44';g.fillRect(p[0]-7,p[1]-14,14,14);g.strokeStyle='#c9a24a';g.lineWidth=1;g.strokeRect(p[0]-5.5,p[1]-12.5,11,11);g.fillStyle='#c9a24a';g.beginPath();g.arc(p[0],p[1]-7,1.6,0,TAU);g.fill()}
  rich(bd,g,Q,F,H,k,r,L);
  /* floor props on the customer side (solid) */
  for(const[a,b,rad,t]of bd.props){const p=Q(...F.W(a,b),0);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(p[0],p[1],rad*30,rad*15,0,0,TAU);g.fill();
    if(t=='anvil'){g.fillStyle=LG(g,p[0]-5,0,p[0]+5,0,['#3a2414','#6a4426','#2a180c']);g.fillRect(p[0]-5,p[1]-10,10,10);g.fillStyle=LG(g,0,p[1]-17,0,p[1]-10,['#8a9298','#3a3e42']);g.beginPath();g.moveTo(p[0]-4,p[1]-10);g.lineTo(p[0]+4,p[1]-10);g.lineTo(p[0]+3,p[1]-13);g.lineTo(p[0]+10,p[1]-15);g.lineTo(p[0]+9,p[1]-18);g.lineTo(p[0]-7,p[1]-18);g.quadraticCurveTo(p[0]-13,p[1]-17,p[0]-14,p[1]-15);g.lineTo(p[0]-3,p[1]-13);g.closePath();g.fill()}
    else if(t=='barrel'||t=='sacks'){const c=t=='barrel'?['#3a2412','#7a5030','#3a2412']:['#7a6040','#b8986a','#6a5034'];g.fillStyle=LG(g,p[0]-8,0,p[0]+8,0,c);g.beginPath();g.ellipse(p[0],p[1]-8,8,10,0,0,TAU);g.fill();if(t=='barrel'){g.fillStyle='#2a2a2a';g.fillRect(p[0]-8,p[1]-14,16,1.6);g.fillRect(p[0]-8,p[1]-4,16,1.6);g.fillStyle='#1a2a32';g.beginPath();g.ellipse(p[0],p[1]-17,6.5,2.6,0,0,TAU);g.fill()}else{g.fillStyle='#c84a3a';for(let m=0;m<5;m++){g.beginPath();g.arc(p[0]+(m-2)*2.2,p[1]-17,1.6,0,TAU);g.fill()}}}
    else if(t=='cauldron'){for(let m=0;m<3;m++){g.strokeStyle='#2a2420';g.lineWidth=1.2;g.beginPath();g.moveTo(p[0]+(m-1)*9,p[1]);g.lineTo(p[0]+(m-1)*3,p[1]-12);g.stroke()}g.fillStyle=RG(g,p[0]-3,p[1]-14,14,['#4a4640','#1e1c1a','#0a0908']);g.beginPath();g.ellipse(p[0],p[1]-11,11,9,0,0,TAU);g.fill();g.fillStyle=RG(g,p[0],p[1]-18,10,['#c8ff9a','#5ac85a','#2a6a2a']);g.beginPath();g.ellipse(p[0],p[1]-18,9.5,3,0,0,TAU);g.fill();bd.brew=[p[0],p[1]-18]}
    else if(t=='orb'){g.fillStyle=LG(g,p[0]-3,0,p[0]+3,0,['#3a3440','#7a7488','#2a2430']);g.fillRect(p[0]-2.5,p[1]-16,5,16);g.fillRect(p[0]-5,p[1]-3,10,3);bd.orb=[p[0],p[1]-21]}
    else if(t=='lectern'){g.fillStyle='#4a2e18';g.fillRect(p[0]-1.5,p[1]-14,3,14);poly(g,[[p[0]-8,p[1]-14],[p[0]+8,p[1]-18],[p[0]+8,p[1]-15],[p[0]-8,p[1]-11]],'#6a4426','#1e140c',.6);g.fillStyle='#efe4c8';g.fillRect(p[0]-6,p[1]-16,11,3)}
    else if(t=='case'){const top=p[1]-14;g.fillStyle=LG(g,0,top,0,p[1],['#5a3a22','#3a2414']);g.fillRect(p[0]-11,top+4,22,10);g.fillStyle='rgba(200,240,255,.25)';g.fillRect(p[0]-11,top-4,22,8);g.strokeStyle='rgba(230,250,255,.6)';g.lineWidth=.6;g.strokeRect(p[0]-11,top-4,22,8);g.fillStyle='#3a1420';g.fillRect(p[0]-10,top+2,20,2);for(let m=0;m<4;m++){const x=p[0]-7.5+m*5,c=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a'][m];g.fillStyle=c;g.beginPath();g.moveTo(x,top-2);g.lineTo(x+1.8,top);g.lineTo(x,top+2);g.lineTo(x-1.8,top);g.fill();(bd.sp=bd.sp||[]).push([x,top-1])}}
    else if(t=='manikin'){/* tailor's dummy wearing a mail shirt over a tunic */g.fillStyle='#3a2414';g.fillRect(p[0]-1,p[1]-12,2,12);g.fillRect(p[0]-5,p[1]-1.5,10,1.5);g.fillStyle=LG(g,p[0]-6,0,p[0]+6,0,['#8a3a2a','#c8604a','#7a2e20']);g.beginPath();g.moveTo(p[0]-6,p[1]-26);g.lineTo(p[0]+6,p[1]-26);g.lineTo(p[0]+5,p[1]-11);g.lineTo(p[0]-5,p[1]-11);g.closePath();g.fill();
      g.fillStyle='#8a929a';for(let m=0;m<6;m++)for(let n=0;n<4;n++){g.beginPath();g.arc(p[0]-4.2+n*2.8,p[1]-24+m*2,1,0,Math.PI);g.fill()}g.fillStyle='#d8c8a8';g.beginPath();g.ellipse(p[0],p[1]-28,3,2.4,0,0,TAU);g.fill();g.fillStyle='#3a2414';g.fillRect(p[0]-5.4,p[1]-13.6,10.8,1.4)}
    else if(t=='chest'){g.fillStyle=LG(g,p[0]-8,0,p[0]+8,0,['#4a2a14','#8a5a32','#4a2a14']);g.fillRect(p[0]-8,p[1]-9,16,9);g.beginPath();g.ellipse(p[0],p[1]-9,8,3.4,0,Math.PI,TAU);g.fill();g.fillStyle='#2a2a2e';g.fillRect(p[0]-8,p[1]-6,16,1.2);g.fillRect(p[0]-5,p[1]-12,1.4,12);g.fillRect(p[0]+3.6,p[1]-12,1.4,12);g.fillStyle='#e8c060';g.fillRect(p[0]-1.2,p[1]-8,2.4,2.6)}
    else if(t=='plant'){g.fillStyle='#8a4a2a';g.fillRect(p[0]-5,p[1]-8,10,8);for(let m=0;m<9;m++){g.strokeStyle=rgb([60,130,60],.7+r()*.5);g.lineWidth=1.4;g.beginPath();g.moveTo(p[0],p[1]-8);g.quadraticCurveTo(p[0]+(r()-.5)*10,p[1]-16,p[0]+(r()-.5)*14,p[1]-14-r()*10);g.stroke()}}}
  /* wall sconces with warm light pools */
  g.save();g.globalCompositeOperation='screen';const lc=L.light;for(const[at,t]of[[wX,.5],[wY,.3]]){const p=at(t,H*.62);g.fillStyle=RG(g,p[0],p[1],38*k,[rgb(lc,1,.32),rgb(lc,1,0)]);g.fillRect(p[0]-40*k,p[1]-40*k,80*k,80*k);bd.lamps=(bd.lamps||[]).concat([[p[0],p[1]]])}
  const cf=Q(...F.W((F.aC+F.a1)/2,F.bc),0);g.fillStyle=RG(g,cf[0],cf[1],70*k,[rgb(lc,1,.2),rgb(lc,1,0)]);g.fillRect(cf[0]-80*k,cf[1]-80*k,160*k,160*k);g.restore();
  for(const[px,py]of bd.lamps){g.fillStyle='#2a1c10';g.fillRect(px-1.5,py-1,3,5);g.fillStyle='#ffe2a0';g.fillRect(px-1,py-4,2,3)}
  /* ---- counter (separate layer: drawn after the keeper) ---- */
  const C=canvasFor(bd),c=C.g,Qc=C.Q,ca0=F.aC-.32,ca1=F.aC,cb0=F.b0+.12,cb1=F.b1-.12,ch=15*k;
  const T=(a,b,z)=>Qc(...F.W(a,b),z);
  const top=[T(ca0,cb0,ch),T(ca1,cb0,ch),T(ca1,cb1,ch),T(ca0,cb1,ch)];
  /* front face (towards the customer) and the end face nearest the camera */
  poly(c,[T(ca1,cb0,ch),T(ca1,cb1,ch),T(ca1,cb1,0),T(ca1,cb0,0)],LG(c,0,top[1][1],0,top[1][1]+ch+20,[rgb([124,84,50]),rgb([70,44,24])]),'#1e140c',.7);
  poly(c,[T(ca0,cb1,ch),T(ca1,cb1,ch),T(ca1,cb1,0),T(ca0,cb1,0)],rgb([80,52,30]),'#1e140c',.7);
  for(let m=1;m<6;m++){const b=lerp(cb0,cb1,m/6);c.strokeStyle='rgba(30,16,6,.6)';c.lineWidth=1;c.beginPath();c.moveTo(...T(ca1,b,ch-1));c.lineTo(...T(ca1,b,1));c.stroke()}
  poly(c,top,LG(c,top[0][0],top[0][1],top[2][0],top[2][1],['#a07048','#7a5232']),'#1e140c',.8);
  c.strokeStyle='rgba(255,220,170,.25)';c.lineWidth=.8;c.beginPath();c.moveTo(...top[1]);c.lineTo(...top[2]);c.stroke();
  /* things on the counter */
  const on=(t,dz=0)=>T((ca0+ca1)/2,lerp(cb0,cb1,t),ch+dz);
  {const p=on(.78);for(let m=0;m<3;m++){c.fillStyle='#8a5a0e';c.beginPath();c.ellipse(p[0],p[1]-m*1.3+.6,3,1.2,0,0,TAU);c.fill();c.fillStyle='#ffd65a';c.beginPath();c.ellipse(p[0],p[1]-m*1.3,3,1.2,0,0,TAU);c.fill()}}
  if(kind=='smith'){const p=on(.25);c.fillStyle=RG(c,p[0]-1,p[1]-5,7,['#e6ecef','#8a949c','#3a3e42']);c.beginPath();c.ellipse(p[0],p[1]-2,5,5,0,Math.PI,TAU);c.fill();c.fillStyle='#2a2e32';c.fillRect(p[0]-5,p[1]-2.5,10,1.4)}
  else if(kind=='potion'){const p=on(.3);c.fillStyle='#c83a3a';c.beginPath();c.arc(p[0],p[1]-2,2,0,TAU);c.fill();c.fillStyle='#3a6ad0';c.fillRect(p[0]+4,p[1]-5,2.6,5);c.fillStyle='#efe4c8';c.fillRect(p[0]-9,p[1]-1.5,6,2)}
  else if(kind=='sage'){const p=on(.25);for(let m=0;m<3;m++){c.fillStyle='#f2e8cc';c.fillRect(p[0]-4+m*3.5,p[1]-5+m*.6,1.8,5-m*.8);(bd.flames=bd.flames||[]).push([p[0]-3.1+m*3.5,p[1]-6+m*.6])}const s=on(.5);c.fillStyle='#e6d8b0';c.fillRect(s[0]-5,s[1]-1.5,10,2.5)}
  else if(kind=='armor'){const p=on(.28);c.fillStyle=RG(c,p[0]-1,p[1]-5,6,['#ffe08a','#c8902a','#6a4410']);c.beginPath();c.ellipse(p[0],p[1]-2,4,4,0,Math.PI,TAU);c.fill();c.fillRect(p[0]-4,p[1]-2,8,1.6);c.fillStyle='#e8dcc0';c.fillRect(p[0]+5,p[1]-2,6,2)}
  else{const p=on(.3);c.fillStyle='#3a1420';c.fillRect(p[0]-7,p[1]-2,14,3);for(let m=0;m<4;m++){c.fillStyle=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a'][m];c.beginPath();c.arc(p[0]-5+m*3.3,p[1]-1.5,1.1,0,TAU);c.fill();(bd.sp=bd.sp||[]).push([p[0]-5+m*3.3,p[1]-2])}}
  /* ---- front walls cut down to a low stub, with the doorway; plus a faint outline of where they stood ---- */
  const Fr=canvasFor(bd),f=Fr.g,Qf=Fr.Q,stub=7*k;
  const face=(p0,p1,isDoor)=>{const at=(t,z)=>Qf(lerp(p0[0],p1[0],t),lerp(p0[1],p1[1],t),z),len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),g0=isDoor?.5-.44/len:2,g1=isDoor?.5+.44/len:2;
    const seg=(t0,t1)=>{if(t1<=t0)return;poly(f,[at(t0,0),at(t1,0),at(t1,stub),at(t0,stub)],LG(f,0,at(t0,stub)[1],0,at(t0,0)[1],[rgb(L.wall,1.05),rgb(L.wall,.7)]),'#1e140c',.7);poly(f,[at(t0,stub),at(t1,stub),at(t1,stub+2),at(t0,stub+2)],rgb(L.beam,.8))};
    seg(0,Math.min(1,g0));seg(Math.max(0,g1),1);
    f.save();f.globalAlpha=.16;poly(f,[at(0,0),at(1,0),at(1,H),at(0,H)],'rgba(255,240,220,.35)','rgba(255,240,220,.9)',1);f.restore();
    if(isDoor){poly(f,[at(g0,0),at(g1,0),at(g1,1),at(g0,1)],'#6a6660');for(const t of[g0,g1])poly(f,[at(t-.012,0),at(t+.012,0),at(t+.012,H*.6),at(t-.012,H*.6)],rgb(L.beam,.9),'#1e140c',.5)}};
  face([F.x0,F.y1],[F.x1,F.y1],!F.R);face([F.x1,F.y1],[F.x1,F.y0],F.R);
  bd.art={B,C,Fr,H};bd.sp=bd.sp||[];return bd.art}

function blit(ctx,L,bd,alpha){const F=bd.F,z=bd.z||1,[X,Y]=E.iso(F.x1,F.y1);ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(L.c,X-L.OX*z,Y-L.OY*z,L.w*z,L.h*z);ctx.restore()}

/* the house seen from outside, grown with the building: the original sprite scaled about the front corner */
function drawOutside(ctx,bd,alpha){const s=E.spr(bd),F=bd.F,k=F.k,[X,Y]=E.iso(F.x1,F.y1),P=E.P(),[PX,PY]=E.iso(P.x,P.y);
  let a=alpha;if(P.x+P.y<F.x1+F.y1&&Math.abs(X-PX)<110*k&&PY<Y-HH*2.5*k+8&&PY>Y-HH*2.5*k-180*k)a*=.45;
  ctx.save();ctx.globalAlpha=a;ctx.translate(X,Y);ctx.scale(k,k);ctx.drawImage(s.c,-s.ax,-s.ay-40,s.w,s.h);ctx.restore();
  /* b333 at night the windows are lit from inside */
  const nk=E.night?E.night():0;if(nk>.02&&s.win&&E.light){const t=E.time();for(const[wx,wy]of s.win)E.light([X+k*wx,Y+k*(wy-40),36*k,'255,186,104',.36*nk*alpha*(.92+.08*Math.sin(t*2.1+wx))])}}

function fx(ctx,bd,alpha){const F=bd.V||bd.F,z=bd.z||1,[X,Y]=E.iso(bd.F.x1,bd.F.y1),o=[-bd.art.B.OX,-bd.art.B.OY],t=E.time();ctx.save();ctx.translate(X,Y);ctx.scale(z,z);ctx.globalAlpha=alpha;ctx.globalCompositeOperation='lighter';
  const fl=.75+.15*Math.sin(t*9.1)+.1*Math.sin(t*23.7+1);
  if(bd.fire)for(const[x,y]of bd.fire){ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,14*F.k*fl,['rgba(255,170,60,.9)','rgba(255,90,20,.35)','rgba(255,60,10,0)']);ctx.beginPath();ctx.arc(o[0]+x,o[1]+y,14*F.k,0,TAU);ctx.fill();
    for(let m=0;m<3;m++){const ph=(t*1.7+m*.37+x*.01)%1;ctx.fillStyle=`rgba(255,${200-ph*120|0},80,${1-ph})`;ctx.fillRect(o[0]+x+Math.sin(m*7+t*3)*4,o[1]+y-4-ph*22,1.2,1.2)}}
  if(bd.brew){const[x,y]=bd.brew;ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,22,['rgba(150,255,140,.35)','rgba(150,255,140,0)']);ctx.beginPath();ctx.arc(o[0]+x,o[1]+y,22,0,TAU);ctx.fill();ctx.strokeStyle='rgba(220,255,190,.8)';ctx.lineWidth=.7;
    for(let m=0;m<4;m++){const ph=(t*1.3+m*.27)%1;ctx.globalAlpha=alpha*(1-ph);ctx.beginPath();ctx.arc(o[0]+x+(m-1.5)*3.5,o[1]+y-ph*4,1+ph*1.2,0,TAU);ctx.stroke()}ctx.globalAlpha=alpha;
    for(let m=0;m<3;m++){const ph=(t*.35+m*.33)%1;ctx.fillStyle=`rgba(200,255,200,${.18*Math.sin(ph*Math.PI)})`;ctx.beginPath();ctx.arc(o[0]+x+Math.sin(t+m)*4,o[1]+y-6-ph*28,4+ph*6,0,TAU);ctx.fill()}}
  if(bd.orb){const[x,y]=bd.orb,X2=o[0]+x,Y2=o[1]+y;ctx.globalCompositeOperation='source-over';ctx.fillStyle=RG(ctx,X2-1.5,Y2-1.5,6,['#fff','#c8b0ff','#5a2ac0']);ctx.beginPath();ctx.arc(X2,Y2,5,0,TAU);ctx.fill();ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=RG(ctx,X2,Y2,26,[`rgba(170,140,255,${.35+.1*Math.sin(t*2)})`,'rgba(170,140,255,0)']);ctx.beginPath();ctx.arc(X2,Y2,26,0,TAU);ctx.fill();ctx.strokeStyle='rgba(220,200,255,.6)';ctx.lineWidth=.6;ctx.beginPath();ctx.ellipse(X2,Y2,4,1.6,t*1.5,0,TAU);ctx.stroke()}
  if(bd.flames)for(const[x,y]of bd.flames){const s=1+.2*Math.sin(t*13+x);ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,3*s,['rgba(255,250,220,1)','rgba(255,170,60,.6)','rgba(255,120,30,0)']);ctx.beginPath();ctx.ellipse(o[0]+x,o[1]+y,1.2*s,2.6*s,0,0,TAU);ctx.fill();ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,14,[`rgba(255,200,120,${.25*fl})`,'rgba(255,200,120,0)']);ctx.fillRect(o[0]+x-14,o[1]+y-14,28,28)}
  if(bd.still){const[x,y]=bd.still;for(let m=0;m<3;m++){const ph=(t*1.6+m*.33)%1;ctx.fillStyle=`rgba(200,255,220,${.8*(1-ph)})`;ctx.beginPath();ctx.arc(o[0]+x+Math.sin(m*5+t*2)*2,o[1]+y-ph*6,.7+ph*.6,0,TAU);ctx.fill()}}
  if(bd.circle){const[x,y,R0]=bd.circle,pu=.5+.5*Math.sin(t*1.8);ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,R0*HW*1.5,[`rgba(170,130,255,${.16+.12*pu})`,'rgba(170,130,255,0)']);ctx.beginPath();ctx.ellipse(o[0]+x,o[1]+y,R0*HW*1.5,R0*HH*1.5,0,0,TAU);ctx.fill();
    for(let m=0;m<5;m++){const ph=(t*.4+m*.2)%1,an=m*1.3+t*.5;ctx.fillStyle=`rgba(220,200,255,${.7*Math.sin(ph*Math.PI)})`;ctx.fillRect(o[0]+x+Math.cos(an)*R0*HW*1.2,o[1]+y+Math.sin(an)*R0*HH*1.2-ph*30,1.3,1.3)}}
  if(bd.books){ctx.globalCompositeOperation='source-over';for(const[x,y,m]of bd.books){const bob=Math.sin(t*1.4+m*2.1)*2.5,X2=o[0]+x,Y2=o[1]+y+bob,fl2=Math.sin(t*3+m)*.6;ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(X2,Y2+12,4,1.4,0,0,TAU);ctx.fill();
      ctx.fillStyle=['#7a2a2a','#2a4a7a','#3a6a3a'][m];ctx.beginPath();ctx.moveTo(X2-5,Y2);ctx.lineTo(X2,Y2+2);ctx.lineTo(X2+5,Y2);ctx.lineTo(X2+5,Y2-1.2);ctx.lineTo(X2,Y2+.8);ctx.lineTo(X2-5,Y2-1.2);ctx.fill();
      ctx.fillStyle='#f4ead0';ctx.beginPath();ctx.moveTo(X2-4.6,Y2-1.4);ctx.lineTo(X2,Y2+.6-fl2);ctx.lineTo(X2+4.6,Y2-1.4);ctx.lineTo(X2+4.4,Y2-2.6);ctx.lineTo(X2,Y2-.8-fl2);ctx.lineTo(X2-4.4,Y2-2.6);ctx.fill()}
    ctx.globalCompositeOperation='lighter';for(const[x,y,m]of bd.books){ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,9,['rgba(190,160,255,.35)','rgba(190,160,255,0)']);ctx.fillRect(o[0]+x-9,o[1]+y-9,18,18)}}
  for(const[x,y]of bd.lamps||[]){ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y-2,9,[`rgba(255,210,140,${.5*fl})`,'rgba(255,210,140,0)']);ctx.fillRect(o[0]+x-9,o[1]+y-11,18,18)}
  for(const[x,y]of bd.sp){const ph=(t*1.1+x*.07+y*.03)%3;if(ph>.5)continue;const s=Math.sin(ph/.5*Math.PI)*3;ctx.strokeStyle=`rgba(255,255,255,${.9*s/3})`;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(o[0]+x-s,o[1]+y);ctx.lineTo(o[0]+x+s,o[1]+y);ctx.moveTo(o[0]+x,o[1]+y-s);ctx.lineTo(o[0]+x,o[1]+y+s);ctx.stroke()}
  ctx.restore()}

/* b503 painted interiors (art/shop/KIND-b.webp under the keeper, KIND-c.webp over the keeper): gpt-image-2 repaints of the
   code-drawn rooms above, registered back onto them by tools/build_shopint.py, so walls, counter and wares stay where they were.
   Each was made for one room size (k0) and door side (R0); other shops of the same trade get it scaled and mirrored. ?shop2=0 = old look. */
const P2M={smith:[1.4,1],armor:[1.4,1],potion:[1.4,0],sage:[1,0],jewel:[1.4,1]},P2I={};
function p2img(kind,hr){if(hr)kind='big/'+kind;if(!SHOP2||!P2M[kind.replace('big/','')])return null;let o=P2I[kind];if(!o){o=P2I[kind]={b:new Image(),c:new Image()};for(const n of['b','c']){o[n].decoding='async';o[n].src='art/shop/'+kind+'-'+n+'.webp?v=503'}}
  return o.b.complete&&o.b.naturalWidth&&o.c.complete&&o.c.naturalWidth?o:null}
function paint2(bd){const A=bd.art,im=p2img(bd.kind,bd.z);if(!A||bd.p2||!im)return;/* big: painted at twice the pixels */const hr=bd.z?2:1,S3=S2*hr,[k0,R0]=P2M[bd.kind],F=bd.V||bd.F,f=F.k/k0,mir=(F.R?1:0)!==R0;
  for(const[n,L]of[['b',A.B],['c',A.C]]){const c=mk(L.w*S3,L.h*S3),g=c.getContext('2d'),I=im[n],w0=I.naturalWidth/S3,h0=I.naturalHeight/S3,OX0=w0/2,OY0=h0-8;
    g.scale(S3,S3);g.translate(L.OX,L.OY);if(mir)g.scale(-1,1);g.drawImage(I,-OX0*f,-OY0*f,w0*f,h0*f);L.c=c}
  bd.p2=1}
/* add this shop's pieces to the frame's depth-sorted draw list. k:9 items carry their own draw function. */
/* ---------- b617 사람 크기 상점 그림: art/shop/low/KIND.webp 닫힌 문, KIND-o 열린 문, KIND-b 실내. 월드 1px = 그림 3px, 앞 모서리 바닥이 (LOX,LOY) */
const LS=3,LOY=952/4,LOWI={},LOWC=new Map();
function lowImg(kind){let o=LOWI[kind];if(!o){o=LOWI[kind]={};for(const[n,t]of[['c',''],['o','-o'],['b','-b']]){const m=o[n]=new Image();m.decoding='async';m.src=(window.RELIEF?RELIEF.src('art/shop/low/'+kind+t):'art/shop/low/'+kind+t)+'.webp?v=617'}}return o}
const ok=m=>m.complete&&m.naturalWidth>0;
const lox=bd=>192-(bd.F.R?1:-1)*(bd.low.w-bd.low.d)*16;
function lowDraw(ctx,bd,m,alpha){const F=bd.F,[X,Y]=E.iso(F.x1,F.y1);ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(m,X-lox(bd),Y-LOY,384,256);ctx.restore()}
function lowSharp(bd,n){const o=lowImg(bd.kind),m=o[n];if(!ok(m))return n=='o'?lowSharp(bd,'c'):null;const k=bd.kind+n;let c=LOWC.get(k);if(!c){c=E.look?E.look(m,bd):m;LOWC.set(k,c)}return c}
function lowPush(list,bd){const F=bd.F,c=bd.cut,P=E.P(),ps=P.x+P.y,S=F.x1+F.y1,base=F.x0+F.y0-.5,im=lowImg(bd.kind),nk=E.night?E.night():0;
  /* 네모반듯하지 않은 건물이라 내 캐릭터가 앞에 있으면 캐릭터보다 먼저, 뒤에 있으면 나중에 그림 */
  const fr=P.x>=F.x1-.05||P.y>=F.y1-.05;let d=S-4.6;if(fr)d=Math.min(d,ps-.05);else if(!inBox(bd,P.x,P.y))d=Math.max(d,ps+.05);
  const df=fr?Math.min(S+.6,ps-.04):S+.6;/* 문을 막 나설 때 앞 턱이 발을 덮지 않게 */bd.dO=c>0?df:d;bd.dB=c>0?base:d;
  if(c<1)list.push({d,k:9,f:ctx=>{const m=lowSharp(bd,bd.op||bd.ot?'o':'c');if(!m)return;const[X,Y]=E.iso(F.x1,F.y1),[PX,PY]=E.iso(P.x,P.y),R=F.R?1:-1,dx=(PX-X)*R;
    /* 지붕이나 벽에 가려지면 옅게 */
    const t=dx>0?dx/32:-dx/32,far=dx>0?bd.low.w:bd.low.d,hid=!inBox(bd,P.x,P.y)&&P.x<F.x1&&P.y<F.y1&&t<far+.3&&PY<Y-t*16&&PY>Y-t*16-32*Math.max(0,dx>0?Math.min(bd.low.w-t,bd.low.d):Math.min(bd.low.d-t,bd.low.w))-70;
    lowDraw(ctx,bd,m,(1-c)*(hid?.45:1));if(nk>.02&&E.light){const W=(a,b,z)=>{const[x,y]=E.iso(...F.W(F.a1+a,F.b1+b));return[x,y-z]},T=E.time();
      for(const[x,y]of[W(-bd.low.d/2,0,32),W(0,bd.low.w>4?-1.1:-bd.low.w+.65,32),W(.1,F.bc-F.b1+.86,42)])E.light([x,y,36,'255,186,104',.36*nk*(1-c)*(.92+.08*Math.sin(T*2.1+x))])}}});
  if(c>0&&ok(im.b)){list.push({d:base,k:9,f:ctx=>lowDraw(ctx,bd,im.b,c)});list.push({d:base+.05,k:4,e:bd.npc});
    /* 계산대만 오려 상인 앞에 한 번 더 */
    list.push({d:base+.1,k:9,f:ctx=>{const q=(a,b,z)=>{const[x,y]=E.iso(...F.W(a,b));return[x,y-z]},a0=F.aC-.4,a1=F.aC,b0=F.b0+.12,b1=F.b1-.12;ctx.save();ctx.beginPath();[q(a0,b0,20),q(a1,b0,20),q(a1,b0,0),q(a1,b1,0),q(a0,b1,0),q(a0,b1,20)].forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.clip();lowDraw(ctx,bd,im.b,c);ctx.restore()}});
    /* 앞 벽은 낮은 턱과 문기둥만 */
    list.push({d:df,k:9,f:ctx=>{const q=(a,b,z=0)=>{const[x,y]=E.iso(...F.W(a,b));return[x,y-z]},w=.62;ctx.save();ctx.globalAlpha=c;
      const seg=(p0,p1)=>{const s=[q(...p0),q(...p1),q(...p1,7),q(...p0,7)];poly(ctx,s,'#6a5440','#1e140c',.8);poly(ctx,[q(...p0,7),q(...p1,7),q(...p1,9),q(...p0,9)],'#8a6440','#1e140c',.6)};
      seg([F.a1,F.b0],[F.a1,F.bc-w]);seg([F.a1,F.bc+w],[F.a1,F.b1]);seg([F.a0,F.b1],[F.a1,F.b1]);
      for(const b of[F.bc-w,F.bc+w])poly(ctx,[q(F.a1,b-.05),q(F.a1,b+.05),q(F.a1,b+.05,26),q(F.a1,b-.05,26)],'#7a5232','#1e140c',.6);ctx.restore()}})}}
function push(list,bd){if(bd.low)return lowPush(list,bd);const F=bd.F,c=bd.cut,base=F.x0+F.y0-.5;
  if(c<1)list.push({d:bd.i+bd.j+(bd.n||3)-.1,k:9,f:ctx=>drawOutside(ctx,bd,1-c)});
  if(c>0){if(!bd.art)buildArt(bd);paint2(bd);const A=bd.art;
    list.push({d:base,k:9,f:ctx=>{blit(ctx,A.B,bd,c)}});
    list.push({d:base+.05,k:4,e:bd.npc});
    list.push({d:base+.1,k:9,f:ctx=>{blit(ctx,A.C,bd,c);fx(ctx,bd,c)}});
    list.push({d:F.x1+F.y1+.6,k:9,f:ctx=>blit(ctx,A.Fr,bd,c)})}}
/* is this shop seen opened up (so its keeper is drawn by push) */
const shows=bd=>!!bd&&bd.cut>0;


/* standing right against a shop's outside wall (or on its doorstep): trading works from there too */
function boxDist(bd,x,y){const F=bd.F,dx=Math.max(F.x0-x,0,x-F.x1),dy=Math.max(F.y0-y,0,y-F.y1);return Math.hypot(dx,dy)}
function near(bd){if(!E||!bd||!bd.F)return false;const P=E.P();return!inBox(bd,P.x,P.y)&&boxDist(bd,P.x,P.y)<1.15}
function nearShop(){if(!E)return null;for(const bd of SH)if(bd.npc&&near(bd))return bd.npc;return null}
/* b599 what a press on the shop means (screen coords without zoom, like iso()).
   seen: the shop is opened up and this point is not covered by the counter in front of the keeper */
function seen(bd,sx,sy){if(!E||!bd||!bd.F||bd.cut<.5)return false;const F=bd.F,a=F.aC-(bd.low?.4:.32*(bd.z||1)),z=bd.low?20:15*F.k,[X0,Y0]=E.iso(...F.W(a,F.b0)),[X1,Y1]=E.iso(...F.W(a,F.b1));
  return sy<Y0+(Y1-Y0)*(sx-X0)/(X1-X0)-z}
/* doorHit: the point is on the front door of the closed house, r px of slack (the painted door stands about .75 tile off the middle of the wall, away from the front corner) */
function doorHit(bd,sx,sy,r){if(!E||!bd||!bd.F||bd.cut>=.5)return false;const F=bd.F,s=bd.z||1,c=bd.low?F.bc:F.bc-.74*s,w=.5*(bd.low?1:s),hh=bd.low?57:40*F.k,[X0,Y0]=E.iso(...F.W(F.a1,c-w)),[X1,Y1]=E.iso(...F.W(F.a1,c+w)),t=(sx-X0)/(X1-X0),m=r/Math.abs(X1-X0);
  if(t<-m||t>1+m)return false;const y=Y0+(Y1-Y0)*t;return sy<y+r&&sy>y-hh-r}

/* 다른 모험가와 바닥 물건의 그리는 순서: 사람 크기 상점 앞에 있으면 건물 위에, 뒤에 있으면 건물 아래에 */
function depth(x,y,d){for(const bd of SH){if(!bd.low||bd.dB==null)continue;const F=bd.F;if(x<F.x0-4||y<F.y0-4||x>F.x1+3||y>F.y1+3||inBox(bd,x,y))continue;
    return x>=F.x1-.05||y>=F.y1-.05?Math.max(d,bd.dO+.02+(x+y)*1e-5):Math.min(d,bd.dB-.02)}return d}
/* 지붕이 덮인 상점 안에 있는 다른 모험가는 보이지 않음 */
function hides(x,y){if(!E)return false;for(const bd of SH)if(bd.cut<.5&&inBox(bd,x,y))return true;return false}
window.SHOPW={init,depth,hides,solid,push,tick,isIn,enter,leave,steer,here,shows,near,nearShop,seen,doorHit,owns:(i,j)=>byTile.has(key(i,j)),get shops(){return SH}};
})();

/* ---------- shop signs: one hanging sign per trade, drawn into the building sprite ----------
   g: the sprite context, (sx,sy): where the old sign hung, R: door on the right wall. */
(function(){
const TAU=Math.PI*2;
const LG=(g,x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const RG=(g,x,y,r,st)=>{const q=g.createRadialGradient(x,y,0,x,y,r);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const BOARD={armor:['#7a3a34','#3e1a16'],smith:['#5a5f68','#2c3038'],potion:['#3f7a4c','#1f4428'],sage:['#5a3c86','#2c1a48'],jewel:['#2f7f86','#15474c']};
function sword(g,x,y,len,ang){g.save();g.translate(x,y);g.rotate(ang);g.fillStyle=LG(g,-1.4,0,1.4,0,['#9aa4ac','#ffffff','#b8c2ca']);g.beginPath();g.moveTo(-1.3,0);g.lineTo(1.3,0);g.lineTo(1.3,-len*.78);g.lineTo(0,-len);g.lineTo(-1.3,-len*.78);g.closePath();g.fill();
  g.strokeStyle='rgba(20,24,30,.8)';g.lineWidth=.5;g.stroke();g.fillStyle='rgba(60,70,80,.5)';g.fillRect(-.25,-len*.78,.5,len*.72);
  g.fillStyle=LG(g,-4,0,4,0,['#8a5a12','#ffd86a','#8a5a12']);g.fillRect(-4.2,-.2,8.4,1.6);g.fillStyle='#4a2a14';g.fillRect(-.8,1.4,1.6,4);g.fillStyle='#ffd86a';g.beginPath();g.arc(0,6.2,1.2,0,TAU);g.fill();g.restore()}
window.SHOPSIGN=function(g,kind,sx,sy,R){const cx=sx,cy=sy+4,w=26,h=24,dir=R?1:-1;g.save();g.lineCap='round';g.lineJoin='round';
  /* wrought-iron bracket from the wall with a curl, and two short chains */
  g.strokeStyle='#1c140e';g.lineWidth=2.2;g.beginPath();g.moveTo(cx+dir*15,cy-h/2-9);g.lineTo(cx-dir*13,cy-h/2-9);g.stroke();
  g.lineWidth=1.2;g.beginPath();g.moveTo(cx+dir*14,cy-h/2-9);g.quadraticCurveTo(cx+dir*14,cy-h/2-1,cx+dir*7,cy-h/2-5);g.arc(cx+dir*8.5,cy-h/2-6.5,1.8,0,TAU*.8);g.stroke();
  g.fillStyle='#1c140e';g.beginPath();g.arc(cx-dir*13,cy-h/2-9,1.6,0,TAU);g.fill();
  for(const ox of[-8,8]){g.strokeStyle='#3a3330';g.lineWidth=.9;for(let k=0;k<3;k++){g.beginPath();g.ellipse(cx+ox,cy-h/2-7.5+k*2.2,.8,1.2,0,0,TAU);g.stroke()}}
  /* board: shadow, gilded rim, painted field, bevel light */
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.roundRect(cx-w/2+1.5,cy-h/2+2,w,h,4);g.fill();
  g.fillStyle=LG(g,0,cy-h/2,0,cy+h/2,['#f6dc8a','#b8862a','#6a4410']);g.beginPath();g.roundRect(cx-w/2,cy-h/2,w,h,4);g.fill();
  const B=BOARD[kind]||['#8a6a44','#4a3420'];g.fillStyle=LG(g,0,cy-h/2+2,0,cy+h/2-2,B);g.beginPath();g.roundRect(cx-w/2+2,cy-h/2+2,w-4,h-4,3);g.fill();
  g.fillStyle=RG(g,cx-4,cy-6,16,['rgba(255,255,255,.22)','rgba(255,255,255,0)']);g.beginPath();g.roundRect(cx-w/2+2,cy-h/2+2,w-4,h-4,3);g.fill();
  g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.6;g.beginPath();g.roundRect(cx-w/2+2,cy-h/2+2,w-4,h-4,3);g.stroke();
  for(const[px,py]of[[-w/2+3.2,-h/2+3.2],[w/2-3.2,-h/2+3.2],[-w/2+3.2,h/2-3.2],[w/2-3.2,h/2-3.2]]){g.fillStyle='#ffe9a8';g.beginPath();g.arc(cx+px,cy+py,.9,0,TAU);g.fill()}
  /* emblem */
  if(kind=='smith'){/* a round shield behind two crossed swords */
    g.fillStyle=RG(g,cx-2,cy-2,9,['#d8584a','#8a2a20','#4a120c']);g.beginPath();g.arc(cx,cy+1,6.5,0,TAU);g.fill();g.strokeStyle='#e8c060';g.lineWidth=1;g.stroke();g.fillStyle='#e8c060';g.beginPath();g.arc(cx,cy+1,1.6,0,TAU);g.fill();
    sword(g,cx-4.5,cy+7,15,.62);sword(g,cx+4.5,cy+7,15,-.62)}
  else if(kind=='potion'){/* a round red flask with cork, label leaf and glint */
    g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(cx+.8,cy+5.8,6.5,6.2,0,0,TAU);g.fill();
    g.fillStyle='#e8f4ff';g.fillRect(cx-2.2,cy-8.5,4.4,5.2);g.fillStyle=RG(g,cx-2,cy+2,9,['#ffb0a0','#e0382c','#7a1010']);g.beginPath();g.arc(cx,cy+4,6.6,0,TAU);g.fill();
    g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.ellipse(cx,cy-1.3,5.2,1.3,0,0,TAU);g.fill();g.strokeStyle='#f2f6fa';g.lineWidth=.8;g.beginPath();g.arc(cx,cy+4,6.6,0,TAU);g.stroke();
    g.fillStyle=LG(g,cx-2.6,0,cx+2.6,0,['#8a5a32','#c8945a','#7a4a26']);g.fillRect(cx-2.6,cy-10.8,5.2,2.8);
    g.fillStyle='#7ed06a';g.beginPath();g.ellipse(cx+3.6,cy-7,2.6,1.2,-.6,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(cx-3,cy+2,1,2.2,.5,0,TAU);g.fill()}
  else if(kind=='sage'){/* an open spellbook with a glowing star above */
    g.fillStyle=RG(g,cx,cy-5,9,['rgba(200,170,255,.9)','rgba(160,120,255,0)']);g.beginPath();g.arc(cx,cy-5,9,0,TAU);g.fill();
    g.fillStyle='#fff6d0';g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*TAU/10,r=k%2?1.5:4;g.lineTo(cx+Math.cos(a)*r,cy-6+Math.sin(a)*r)}g.closePath();g.fill();
    g.fillStyle='#6a2a1a';g.beginPath();g.moveTo(cx-10,cy+1);g.quadraticCurveTo(cx-5,cy-1,cx,cy+1.5);g.quadraticCurveTo(cx+5,cy-1,cx+10,cy+1);g.lineTo(cx+10,cy+8);g.quadraticCurveTo(cx+5,cy+6,cx,cy+8.5);g.quadraticCurveTo(cx-5,cy+6,cx-10,cy+8);g.closePath();g.fill();
    g.fillStyle='#f4ead0';g.beginPath();g.moveTo(cx-9,cy+.5);g.quadraticCurveTo(cx-5,cy-1.6,cx-.4,cy+.8);g.lineTo(cx-.4,cy+7.2);g.quadraticCurveTo(cx-5,cy+5,cx-9,cy+6.8);g.closePath();g.fill();
    g.beginPath();g.moveTo(cx+9,cy+.5);g.quadraticCurveTo(cx+5,cy-1.6,cx+.4,cy+.8);g.lineTo(cx+.4,cy+7.2);g.quadraticCurveTo(cx+5,cy+5,cx+9,cy+6.8);g.closePath();g.fill();
    g.strokeStyle='rgba(90,60,140,.8)';g.lineWidth=.5;for(let k=0;k<3;k++){g.beginPath();g.moveTo(cx-7.5,cy+2.2+k*1.5);g.lineTo(cx-2,cy+2.6+k*1.5);g.moveTo(cx+2,cy+2.6+k*1.5);g.lineTo(cx+7.5,cy+2.2+k*1.5);g.stroke()}}
  else if(kind=='armor'){/* a steel great helm with a gold crest and a red plume */
    g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(cx+.8,cy+6.5,7,2,0,0,TAU);g.fill();
    g.fillStyle=LG(g,cx-9,cy-10,cx+3,cy+4,['#ff8a70','#c82a1e','#6a0e08']);g.beginPath();g.moveTo(cx,cy-5);g.quadraticCurveTo(cx+2,cy-12,cx+9,cy-10.5);g.quadraticCurveTo(cx+6,cy-8,cx+1.6,cy-4);g.fill();
    g.fillStyle=LG(g,cx-7,0,cx+7,0,['#5c646c','#eef2f6','#9aa4ac','#4a5258']);g.beginPath();g.moveTo(cx-6.5,cy+6);g.lineTo(cx-6.5,cy-1);g.quadraticCurveTo(cx-6.5,cy-7.5,cx,cy-7.5);g.quadraticCurveTo(cx+6.5,cy-7.5,cx+6.5,cy-1);g.lineTo(cx+6.5,cy+6);g.closePath();g.fill();g.strokeStyle='#22262a';g.lineWidth=.6;g.stroke();
    g.fillStyle='#14161a';g.fillRect(cx-5,cy-.8,10,1.5);g.fillRect(cx-.6,cy-.8,1.2,5.5);for(let m=0;m<3;m++){g.beginPath();g.arc(cx-3+m*1.2,cy+3.6,.4,0,TAU);g.arc(cx+1.8+m*1.2,cy+3.6,.4,0,TAU);g.fill()}
    g.fillStyle='#e8c060';g.fillRect(cx-.7,cy-7.4,1.4,6.4);g.fillRect(cx-6.5,cy+5,13,1.2)}
  else if(kind=='jewel'){/* a gold ring set with a large faceted gem, and a sparkle */
    g.strokeStyle=LG(g,cx-7,0,cx+7,0,['#8a5a12','#ffe48a','#b8861a','#ffe48a']);g.lineWidth=2.6;g.beginPath();g.ellipse(cx,cy+4,6.4,4.6,0,0,TAU);g.stroke();g.strokeStyle='rgba(60,30,0,.6)';g.lineWidth=.5;g.beginPath();g.ellipse(cx,cy+4,5,3.3,0,0,TAU);g.stroke();
    const gy=cy-3;g.fillStyle='#e8c060';g.fillRect(cx-3.5,gy+2.4,7,1.6);
    g.fillStyle='#1a5ab8';g.beginPath();g.moveTo(cx-5,gy-1);g.lineTo(cx-2.6,gy-4.4);g.lineTo(cx+2.6,gy-4.4);g.lineTo(cx+5,gy-1);g.lineTo(cx,gy+3.2);g.closePath();g.fill();
    g.fillStyle='#5ac0ff';g.beginPath();g.moveTo(cx-5,gy-1);g.lineTo(cx-2.6,gy-4.4);g.lineTo(cx+2.6,gy-4.4);g.lineTo(cx+5,gy-1);g.closePath();g.fill();
    g.fillStyle='#bfeaff';g.beginPath();g.moveTo(cx-2.6,gy-4.4);g.lineTo(cx,gy-1);g.lineTo(cx-1.6,gy-1);g.closePath();g.fill();g.strokeStyle='rgba(10,30,70,.7)';g.lineWidth=.4;g.beginPath();g.moveTo(cx-5,gy-1);g.lineTo(cx+5,gy-1);g.stroke();
    g.strokeStyle='#fff';g.lineWidth=.7;g.beginPath();g.moveTo(cx+7,cy-8);g.lineTo(cx+7,cy-3);g.moveTo(cx+4.5,cy-5.5);g.lineTo(cx+9.5,cy-5.5);g.stroke()}
  g.restore()};
})();

/* ---------- shop fronts: awning over the door, a pair of door lanterns, a stone step and a trade piece by the wall ----------
   drawn into the building sprite after the sign. g: sprite context, R: door on the right wall, hw/hh/h: sprite box. */
(function(){
const TAU=Math.PI*2;
const LG=(g,x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const RG=(g,x,y,r,st)=>{const q=g.createRadialGradient(x,y,0,x,y,r);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const AWN={armor:['#8a3a34','#e8dcc0'],smith:['#5a6474','#2c323c'],potion:['#3f8a54','#e8dcc0'],sage:['#5a3c86','#d8c89a'],jewel:['#1f7078','#f2e4b8']};
window.SHOPDECO=function(g,kind,R,hw,hh,h){if(!AWN[kind])return;const L=hw,dy=R?-.5:.5,ox=R?0:-hw,oy=R?hh:0,sx=R?1:-1;
  /* face-local (x along the wall, y up negative) plus an outward step d -> sprite space */
  const P=(x,y,d=0)=>[ox+x+sx*2*d,oy+y+dy*x+d];
  const quad=(p,f,s)=>{g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=.8;g.stroke()}};
  const dc=L/2;g.save();g.lineJoin='round';
  /* stone step */
  quad([P(dc-13,0),P(dc+13,0),P(dc+13,0,5),P(dc-13,0,5)],'#8a857c','#3a342c');quad([P(dc-13,0,5),P(dc+13,0,5),P(dc+13,2,5),P(dc-13,2,5)],'#5e5950');
  /* awning: striped cloth sloping out over the door, scalloped hem */
  const A=AWN[kind],n=6,z0=-41,z1=-33;for(let i=0;i<n;i++){const x0=dc-15+i*30/n,x1=x0+30/n;quad([P(x0,z0),P(x1,z0),P(x1,z1,7),P(x0,z1,7)],LG(g,0,P(x0,z0)[1],0,P(x0,z1,7)[1],[i%2?A[1]:A[0],i%2?A[1]:A[0],'rgba(0,0,0,.25)']))}
  quad([P(dc-15,z0),P(dc+15,z0),P(dc+15,z1,7),P(dc-15,z1,7)],null,'#1e140c');
  for(let i=0;i<n;i++){const x=dc-15+(i+.5)*30/n,c=P(x,z1,7);g.fillStyle=i%2?A[1]:A[0];g.beginPath();g.arc(c[0],c[1],2.5,0,Math.PI);g.fill();g.strokeStyle='#1e140c';g.lineWidth=.6;g.stroke()}
  g.strokeStyle='#2a1c12';g.lineWidth=1;for(const x of[dc-15,dc+15]){g.beginPath();g.moveTo(...P(x,z0+8));g.lineTo(...P(x,z1,7));g.stroke()}
  /* door lanterns on iron arms */
  for(const x of[dc-19,dc+19]){const w=P(x,-30),l=P(x,-27,4);g.strokeStyle='#1e1a16';g.lineWidth=1.3;g.beginPath();g.moveTo(...w);g.quadraticCurveTo(w[0],w[1]-4,l[0],l[1]-6);g.stroke();
    g.fillStyle='#1e1a16';g.fillRect(l[0]-3,l[1]-6,6,1.6);g.fillStyle=LG(g,0,l[1]-5,0,l[1]+3,['#fff2c0','#ffb850']);g.fillRect(l[0]-2.2,l[1]-4.5,4.4,7);g.strokeStyle='#1e1a16';g.lineWidth=.7;g.strokeRect(l[0]-2.2,l[1]-4.5,4.4,7);g.fillRect(l[0]-2.6,l[1]+2.5,5.2,1.4);
    g.save();g.globalCompositeOperation='lighter';g.fillStyle=RG(g,l[0],l[1]-1,11,['rgba(255,200,110,.35)','rgba(255,200,110,0)']);g.fillRect(l[0]-11,l[1]-12,22,22);g.restore()}
  /* trade piece against the wall, away from the door */
  const bx=R?L*.86:L*.14,b=P(bx,0,4);g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(b[0],b[1],8,3.4,0,0,TAU);g.fill();
  if(kind=='smith'){/* barrel of spare blades */g.fillStyle=LG(g,b[0]-6,0,b[0]+6,0,['#3a2412','#8a5a32','#3a2412']);g.fillRect(b[0]-6,b[1]-12,12,12);g.fillStyle='#2a2a2a';g.fillRect(b[0]-6.4,b[1]-10,12.8,1.4);g.fillRect(b[0]-6.4,b[1]-3,12.8,1.4);g.fillStyle='#1e120a';g.beginPath();g.ellipse(b[0],b[1]-12,6,2,0,0,TAU);g.fill();
    for(const[dx,a,c]of[[-3,-.18,'#d8dee2'],[0,.05,'#eef2f4'],[3,.22,'#c8ced2']]){g.save();g.translate(b[0]+dx,b[1]-12);g.rotate(a);g.fillStyle=LG(g,-1,0,1,0,['#8a929a',c,'#8a929a']);g.beginPath();g.moveTo(-1,0);g.lineTo(1,0);g.lineTo(1,-12);g.lineTo(0,-14);g.lineTo(-1,-12);g.fill();g.fillStyle='#b8902a';g.fillRect(-2.6,-.6,5.2,1.4);g.restore()}}
  else if(kind=='potion'){/* herb pots */for(const[dx,c]of[[-4,'#a85a3a'],[4,'#8a4a2e']]){const x=b[0]+dx,y=b[1];g.fillStyle=c;g.beginPath();g.moveTo(x-3.5,y-7);g.lineTo(x+3.5,y-7);g.lineTo(x+2.6,y);g.lineTo(x-2.6,y);g.fill();for(let m=0;m<7;m++){g.strokeStyle=['#4a8a3a','#6aaa4a','#3a7a3a'][m%3];g.lineWidth=1.2;g.beginPath();g.moveTo(x,y-7);g.quadraticCurveTo(x+(m-3)*1.2,y-11,x+(m-3)*2,y-13-(m%2)*3);g.stroke()}g.fillStyle=dx<0?'#e86a8a':'#f0d050';g.beginPath();g.arc(x+1,y-14,1.4,0,TAU);g.fill()}}
  else if(kind=='sage'){/* rune stone with a faint glow */g.fillStyle=LG(g,b[0]-5,0,b[0]+5,0,['#6a6878','#9a98a8','#4a4858']);g.beginPath();g.moveTo(b[0]-5,b[1]);g.lineTo(b[0]-4,b[1]-13);g.quadraticCurveTo(b[0],b[1]-17,b[0]+4,b[1]-13);g.lineTo(b[0]+5,b[1]);g.closePath();g.fill();g.strokeStyle='#2a2838';g.lineWidth=.7;g.stroke();
    g.strokeStyle='#c8b0ff';g.lineWidth=.9;g.beginPath();g.moveTo(b[0],b[1]-12);g.lineTo(b[0],b[1]-4);g.moveTo(b[0]-2.4,b[1]-10);g.lineTo(b[0]+2.4,b[1]-6);g.moveTo(b[0]+2.4,b[1]-10);g.lineTo(b[0]-2.4,b[1]-6);g.stroke();g.save();g.globalCompositeOperation='lighter';g.fillStyle=RG(g,b[0],b[1]-8,10,['rgba(170,140,255,.35)','rgba(170,140,255,0)']);g.fillRect(b[0]-10,b[1]-18,20,20);g.restore()}
  else if(kind=='armor'){/* a kite shield and a helm propped by the wall */g.fillStyle=LG(g,b[0]-6,0,b[0]+6,0,['#8a2a1e','#d8584a','#6a1a12']);g.beginPath();g.moveTo(b[0]-6,b[1]-15);g.lineTo(b[0]+6,b[1]-15);g.lineTo(b[0]+6,b[1]-8);g.quadraticCurveTo(b[0]+4,b[1]-2,b[0],b[1]);g.quadraticCurveTo(b[0]-4,b[1]-2,b[0]-6,b[1]-8);g.closePath();g.fill();g.strokeStyle='#e8c060';g.lineWidth=1;g.stroke();g.strokeStyle='#f0e0b0';g.beginPath();g.moveTo(b[0],b[1]-13);g.lineTo(b[0],b[1]-3);g.moveTo(b[0]-4,b[1]-9);g.lineTo(b[0]+4,b[1]-9);g.stroke();
    const hx=b[0]+(R?-9:9);g.fillStyle=LG(g,hx-4,0,hx+4,0,['#6a7078','#eef2f4','#7a828a']);g.beginPath();g.ellipse(hx,b[1]-4,4,4,0,Math.PI,TAU);g.fill();g.fillRect(hx-4,b[1]-4,8,4);g.fillStyle='#14161a';g.fillRect(hx-3,b[1]-3.4,6,.9)}
  else{/* trimmed bay tree in a gilded tub */g.fillStyle=LG(g,b[0]-5,0,b[0]+5,0,['#6a4a1a','#d8b050','#6a4a1a']);g.fillRect(b[0]-4.5,b[1]-7,9,7);g.fillStyle='#4a2a14';g.fillRect(b[0]-.7,b[1]-12,1.4,5);g.fillStyle=RG(g,b[0]-2,b[1]-18,8,['#7ac85a','#3a8a3a','#1e4a22']);g.beginPath();g.arc(b[0],b[1]-16,6,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(b[0]-2,b[1]-18,1.6,0,TAU);g.fill()}
  g.restore()};
})();
