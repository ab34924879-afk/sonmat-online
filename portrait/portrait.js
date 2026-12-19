/* 손맛 온라인 — 캐릭터 선택창 2D 초상화 (빌드 342)
   직업(견습·여명기사·숲그림자·별술사) × 성별마다 손으로 그린 일러스트 한 장.
   모두 SVG 벡터로 그려서 한 번만 캔버스에 구워 쓰므로 폰에서도 가볍다.
   분위기만 반실사 판타지 MMO 일러스트를 참고했고, 얼굴·옷·장비는 이 게임 직업 색과 문양으로 새로 디자인했다. */
(function(){
'use strict';
const CX=300,W=600,H=1000,VX=90,VY=30,VW=420,VH=800;
const n=v=>Math.round(v*10)/10;
const P=(x,y)=>n(x)+','+n(y);
let UID=0;const uid=s=>s+(++UID);

/* ---------- palettes ---------- */
const SKIN={
  warm:{b:'#f0cdb4',l:'#fbe4d2',s:'#d49c84',d:'#a8695a',bl:'#e58f86',lip:'#c46a62'},
  fair:{b:'#f6dccb',l:'#fff1e6',s:'#dcaa96',d:'#ad7468',bl:'#ef9a96',lip:'#d0737a'},
  pale:{b:'#f7e3d8',l:'#fff6f0',s:'#d9b0a6',d:'#9c7270',bl:'#efa2a8',lip:'#cf7d8a'},
  tan:{b:'#e2b796',l:'#f3d2b6',s:'#bd8466',d:'#8a553f',bl:'#d98a74',lip:'#b0624f'}
};
const HAIR={
  brown:{d:'#1e130d',b:'#4a2f20',m:'#6e4a32',l:'#a47a58',h:'#e2c4a2'},
  auburn:{d:'#2a110c',b:'#5e2a1e',m:'#8a4330',l:'#c4704e',h:'#f3b894'},
  gold:{d:'#5a3e14',b:'#a8823e',m:'#cfaa5e',l:'#ecd08e',h:'#fff4d2'},
  plat:{d:'#6e6248',b:'#b9ab86',m:'#ddd0aa',l:'#f2e9cc',h:'#ffffff'},
  silver:{d:'#3c3850',b:'#7c7896',m:'#a8a4c2',l:'#d4d2e6',h:'#ffffff'},
  violet:{d:'#1c0f2e',b:'#432566',m:'#62398e',l:'#9068c0',h:'#d6c0f4'},
  dark:{d:'#0e0a08',b:'#2a1d16',m:'#43302a',l:'#6d5246',h:'#b4a090'},
  chest:{d:'#24140c',b:'#5a3620',m:'#7c4e2e',l:'#b0784c',h:'#e8c098'}
};

/* ---------- shared defs ---------- */
function defs(C){
  const h=C.hair,s=C.skin;
  return `<defs>
  <filter id="b2" filterUnits="userSpaceOnUse" x="-100" y="-100" width="800" height="1200"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="b4" filterUnits="userSpaceOnUse" x="-100" y="-100" width="800" height="1200"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="b8" filterUnits="userSpaceOnUse" x="-100" y="-100" width="800" height="1200"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="b16" filterUnits="userSpaceOnUse" x="-100" y="-100" width="800" height="1200"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="b1" filterUnits="userSpaceOnUse" x="-100" y="-100" width="800" height="1200"><feGaussianBlur stdDeviation="1"/></filter>
  <linearGradient id="skinG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${s.l}"/><stop offset=".55" stop-color="${s.b}"/><stop offset="1" stop-color="${s.s}"/></linearGradient>
  <linearGradient id="hairG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${h.l}"/><stop offset=".35" stop-color="${h.m}"/><stop offset="1" stop-color="${h.b}"/></linearGradient>
  <linearGradient id="hairGL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${h.m}"/><stop offset=".6" stop-color="${h.b}"/><stop offset="1" stop-color="${h.d}"/></linearGradient>
  <linearGradient id="hairLong" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${h.m}"/><stop offset=".5" stop-color="${h.b}"/><stop offset="1" stop-color="${h.d}"/></linearGradient>
  <linearGradient id="met" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9eef6"/><stop offset=".18" stop-color="#fbfdff"/><stop offset=".42" stop-color="#b3bccb"/><stop offset=".7" stop-color="#6e778a"/><stop offset="1" stop-color="#3b404c"/></linearGradient>
  <linearGradient id="metV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fb"/><stop offset=".45" stop-color="#a9b2c2"/><stop offset="1" stop-color="#4a5060"/></linearGradient>
  <radialGradient id="metR" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#c8d0dc"/><stop offset=".75" stop-color="#6c7588"/><stop offset="1" stop-color="#363a46"/></radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".4" stop-color="#e0b45a"/><stop offset="1" stop-color="#8a5c1c"/></linearGradient>
  <linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2c0"/><stop offset=".5" stop-color="#d6a54c"/><stop offset="1" stop-color="#7a4f16"/></linearGradient>
  <linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1="${VY}" x2="0" y2="${VY+VH}"><stop offset="0" stop-color="#fff"/><stop offset=".66" stop-color="#fff"/><stop offset=".86" stop-color="#777"/><stop offset="1" stop-color="#000"/></linearGradient>
  <linearGradient id="fadeX" gradientUnits="userSpaceOnUse" x1="${VX}" y1="0" x2="${VX+VW}" y2="0"><stop offset="0" stop-color="#000"/><stop offset=".07" stop-color="#fff"/><stop offset=".93" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
  <mask id="fadeX0"><rect x="0" y="0" width="${W}" height="${H}" fill="url(#fadeX)"/></mask>
  <mask id="fadeM"><rect x="0" y="0" width="${W}" height="${H}" fill="url(#fade)" mask="url(#fadeX0)"/></mask>
  ${C.defs||''}
  </defs>`;
}

/* ---------- face ---------- */
function faceD(F){
  const{tw,ty,cw,cy,jw,jy,chw,chy}=F,c=CX;
  const r=(sgn)=>{const x=v=>c+sgn*v;return[x(tw),x(cw),x(jw),x(chw)]};
  return `M${P(c-tw,ty)} C${P(c-tw-2,ty+34)} ${P(c-cw,cy-34)} ${P(c-cw,cy)} C${P(c-cw+1,cy+F.k1)} ${P(c-jw-4,jy-24)} ${P(c-jw,jy)} C${P(c-jw+F.k2,jy+F.k3)} ${P(c-chw-F.k4,chy)} ${P(c-chw,chy)} L${P(c+chw,chy)} C${P(c+chw+F.k4,chy)} ${P(c+jw-F.k2,jy+F.k3)} ${P(c+jw,jy)} C${P(c+jw+4,jy-24)} ${P(c+cw-1,cy+F.k1)} ${P(c+cw,cy)} C${P(c+cw,cy-34)} ${P(c+tw+2,ty+34)} ${P(c+tw,ty)} C${P(c+tw,ty-96)} ${P(c-tw,ty-96)} ${P(c-tw,ty)} Z`;
}
function ear(F,side,elf,s,LN){
  const x0=CX+side*(F.cw-4),y0=F.ey-8,y1=F.ey+44;
  let d;
  if(elf){d=`M${P(x0,y0+6)} C${P(x0+side*12,y0-2)} ${P(x0+side*46,y0-40)} ${P(x0+side*70,y0-66)} C${P(x0+side*56,y0-28)} ${P(x0+side*26,y1-16)} ${P(x0+side*18,y1-2)} C${P(x0+side*12,y1+8)} ${P(x0+side*2,y1+6)} ${P(x0-side*2,y1)} Z`;}
  else d=`M${P(x0,y0)} C${P(x0+side*14,y0-10)} ${P(x0+side*22,y0+12)} ${P(x0+side*16,y0+30)} C${P(x0+side*14,y1-2)} ${P(x0+side*6,y1+6)} ${P(x0-side*2,y1)} Z`;
  const inner=elf?`M${P(x0+side*6,y0+8)} C${P(x0+side*24,y0-10)} ${P(x0+side*40,y0-30)} ${P(x0+side*54,y0-48)} M${P(x0+side*8,y0+14)} C${P(x0+side*16,y0+22)} ${P(x0+side*12,y1-10)} ${P(x0+side*6,y1-6)}`
    :`M${P(x0+side*4,y0+6)} C${P(x0+side*14,y0+2)} ${P(x0+side*15,y0+18)} ${P(x0+side*10,y0+26)} C${P(x0+side*8,y0+32)} ${P(x0+side*10,y1-8)} ${P(x0+side*4,y1-4)}`;
  return `<path d="${d}" fill="${side<0?s.b:s.s}"/><path d="${d}" fill="${s.d}" opacity=".18"/><path d="${d}" fill="none" stroke="${LN}" stroke-width="2.2" opacity=".8"/><path d="${inner}" fill="none" stroke="${s.d}" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>`;
}

function eye(x,y,d,E,C){
  const w=E.w,h=E.h,t=E.tilt;
  const I=[x-d*w,y+E.inY],O=[x+d*w,y+t];
  const U1=[x-d*w*.42,y-h*1.28],U2=[x+d*w*.46,y-h*1.18+t*.5];
  const L1=[x-d*w*.3,y+h*.78],L2=[x+d*w*.5,y+h*.62+t*.4];
  const up=`M${P(...I)} C${P(...U1)} ${P(...U2)} ${P(...O)}`;
  const white=`${up} C${P(...L2)} ${P(...L1)} ${P(...I)} Z`;
  const id=uid('ew');
  const ix=x+d*E.look,iy=y+h*.12,r=E.ir;
  const lt=E.lash;
  const lash=`M${P(I[0]+d*1,I[1]+1)} C${P(U1[0],U1[1]+1)} ${P(U2[0],U2[1]+1)} ${P(O[0],O[1]+1.5)} L${P(O[0]+d*E.wing,O[1]-E.wingUp)} C${P(O[0]-d*2,O[1]-lt*1.2)} ${P(U2[0],U2[1]-lt)} ${P(U2[0]-d*w*.2,U2[1]-lt*.9)} C${P(U1[0],U1[1]-lt*.7)} ${P(I[0]+d*3,I[1]-lt*.6)} ${P(I[0]-d*1,I[1]-1)} Z`;
  const crease=`M${P(I[0]+d*w*.25,I[1]-h*1.05)} C${P(U1[0]+d*2,U1[1]-E.cr)} ${P(U2[0],U2[1]-E.cr)} ${P(O[0]+d*2,O[1]-E.cr*.8)}`;
  const lower=`M${P(O[0]-d*1,O[1]+1.5)} C${P(L2[0],L2[1]+1)} ${P(L1[0]+d*4,L1[1]+1)} ${P(I[0]+d*w*.3,I[1]+h*.5)}`;
  const ic=E.ic;
  let lashes='';
  if(E.fem){for(let k=0;k<3;k++){const bx=O[0]-d*(k*6+1),by=O[1]-lt*.6-k*2.2;lashes+=`<path d="M${P(bx,by)} q${n(d*7)},${n(-4-k)} ${n(d*11-k*d*2)},${n(-10+k*1.5)}" stroke="${E.lc}" stroke-width="${2.2-k*.4}" fill="none" stroke-linecap="round"/>`}}
  return `<clipPath id="${id}"><path d="${white}"/></clipPath>
  <path d="${white}" fill="#f6eee8"/>
  <g clip-path="url(#${id})">
    <path d="${up} L${P(O[0],O[1]+h*.9)} L${P(I[0],I[1]+h*.9)} Z" fill="${C.skin.d}" opacity=".35" filter="url(#b2)"/>
    <circle cx="${n(ix)}" cy="${n(iy)}" r="${r}" fill="${ic[2]}"/>
    <circle cx="${n(ix)}" cy="${n(iy+r*.22)}" r="${n(r*.86)}" fill="url(#${id}i)"/>
    <circle cx="${n(ix)}" cy="${n(iy)}" r="${n(r*.42)}" fill="#0b0708"/>
    <circle cx="${n(ix)}" cy="${n(iy)}" r="${r}" fill="none" stroke="${ic[3]}" stroke-width="1.6"/>
    <path d="M${P(ix-r,iy-r*.15)} A${r},${r} 0 0 1 ${P(ix+r,iy-r*.15)} L${P(ix+r,iy-r*1.4)} L${P(ix-r,iy-r*1.4)} Z" fill="#000" opacity=".45" filter="url(#b1)"/>
    <ellipse cx="${n(ix-r*.38)}" cy="${n(iy-r*.38)}" rx="${n(r*.3)}" ry="${n(r*.22)}" fill="#fff" opacity=".95"/>
    <circle cx="${n(ix+r*.42)}" cy="${n(iy+r*.42)}" r="${n(r*.13)}" fill="#fff" opacity=".75"/>
  </g>
  <radialGradient id="${id}i" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="${ic[0]}"/><stop offset=".6" stop-color="${ic[1]}"/><stop offset="1" stop-color="${ic[2]}"/></radialGradient>
  <path d="${crease}" fill="none" stroke="${C.skin.d}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
  <path d="${lower}" fill="none" stroke="${C.skin.d}" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>
  <path d="${lash}" fill="${E.lc}"/>${lashes}`;
}
function brow(x,y,d,B,col){
  const a=[x-d*B.w*.95,y-B.yi],pk=[x+d*B.w*.35,y-B.yp],o=[x+d*B.w*1.1,y-B.yo];
  const at=[a[0],a[1]-B.t*1.05],pkt=[pk[0],pk[1]-B.t*.9];
  return `<path d="M${P(...a)} Q${P(pk[0]-d*B.w*.25,pk[1]+1)} ${P(...pk)} Q${P(o[0]-d*6,o[1]-2)} ${P(...o)} Q${P(pkt[0]+d*B.w*.3,pkt[1]-1)} ${P(...pkt)} Q${P(at[0]+d*B.w*.5,at[1]-2)} ${P(...at)} Z" fill="${col}"/>
  <path d="M${P(a[0]+d*3,a[1]-B.t*.5)} Q${P(pk[0]-d*6,pk[1]-B.t*.5)} ${P(pk[0]+d*6,pk[1]-B.t*.45)}" stroke="${col}" stroke-width="1" opacity=".5" fill="none"/>`;
}

function head(C){
  const F=C.F,s=C.skin,E=C.E,hc=C.hair,LN=C.line||'#5a2a1c';
  const fd=faceD(F);const ex=F.ex,ey=F.ey,ny=F.ny,my=F.my,nw=F.nw;
  let o='';
  /* neck, with the jaw's cel shadow across it */
  const neck=`M${P(CX-nw,F.jy-10)} C${P(CX-nw+2,F.chy+30)} ${P(CX-nw-4,F.chy+70)} ${P(CX-nw-24,F.chy+104)} L${P(CX+nw+24,F.chy+104)} C${P(CX+nw+4,F.chy+70)} ${P(CX+nw-2,F.chy+30)} ${P(CX+nw,F.jy-10)} Z`;
  const nid=uid('nk');
  o+=`<clipPath id="${nid}"><path d="${neck}"/></clipPath><path d="${neck}" fill="${s.b}"/><g clip-path="url(#${nid})">
   <path d="M${P(CX-nw-30,F.jy-30)} L${P(CX-nw-30,F.chy+16)} Q${P(CX-12,F.chy+42)} ${P(CX+nw*.3,F.chy+28)} L${P(CX+nw+30,F.chy+40)} L${P(CX+nw+30,F.jy-30)} Z" fill="${s.s}"/>
   <path d="M${P(CX+nw*.42,F.chy+26)} C${P(CX+nw*.5,F.chy+60)} ${P(CX+nw*.72,F.chy+82)} ${P(CX+nw+12,F.chy+104)} L${P(CX+nw+30,F.chy+104)} L${P(CX+nw+30,F.chy)} Z" fill="${s.s}"/>
   <path d="M${P(CX-nw-30,F.chy+2)} Q${P(CX,F.chy+28)} ${P(CX+nw+30,F.chy+2)}" stroke="${s.d}" stroke-width="12" opacity=".4" fill="none" filter="url(#b4)"/>
   <ellipse cx="${CX-nw*.4}" cy="${F.chy+70}" rx="${nw*.4}" ry="18" fill="${s.l}" opacity=".5" filter="url(#b8)"/>
  </g><path d="M${P(CX-nw,F.jy-10)} C${P(CX-nw+2,F.chy+30)} ${P(CX-nw-4,F.chy+70)} ${P(CX-nw-24,F.chy+104)} M${P(CX+nw,F.jy-10)} C${P(CX+nw-2,F.chy+30)} ${P(CX+nw+4,F.chy+70)} ${P(CX+nw+24,F.chy+104)}" stroke="${LN}" stroke-width="2.2" fill="none" opacity=".75"/>`;
  if(F.adam)o+=`<path d="M${P(CX-2,F.chy+38)} q4,9 1,18" stroke="${s.d}" stroke-width="2" opacity=".45" fill="none"/>`;
  if(F.clav)o+=`<path d="M${P(CX-nw-20,F.chy+98)} Q${P(CX-20,F.chy+88)} ${P(CX-6,F.chy+96)} M${P(CX+nw+20,F.chy+98)} Q${P(CX+20,F.chy+88)} ${P(CX+6,F.chy+96)}" stroke="${s.d}" stroke-width="2" opacity=".5" fill="none"/>`;
  o+=ear(F,-1,C.elf,s,LN)+ear(F,1,C.elf,s,LN);
  /* face */
  const fid=uid('fc');
  o+=`<clipPath id="${fid}"><path d="${fd}"/></clipPath><path d="${fd}" fill="url(#skinG)"/>`;
  o+=`<g clip-path="url(#${fid})">`;
  o+=`<path d="M${P(CX+F.cw-30,F.ty-30)} C${P(CX+F.cw-40,F.cy)} ${P(CX+F.jw-30,F.jy)} ${P(CX+F.chw,F.chy+10)} L${P(CX+F.cw+40,F.chy+20)} L${P(CX+F.cw+40,F.ty-30)} Z" fill="${s.s}" opacity=".55" filter="url(#b8)"/>`;
  /* hard cel shadow down the right side, tucked under the cheekbone */
  o+=`<path d="M${P(CX+F.tw-16,F.ty-40)} C${P(CX+F.tw-22,F.ty+20)} ${P(CX+F.cw-14,F.cy-30)} ${P(CX+F.cw-18,F.cy-6)} C${P(CX+F.cw-30,F.cy+10)} ${P(CX+F.cw-40,F.cy+26)} ${P(CX+F.cw-34,F.cy+40)} C${P(CX+F.jw-16,F.jy-6)} ${P(CX+F.jw-20,F.jy+10)} ${P(CX+F.chw+4,F.chy-4)} L${P(CX+F.chw+4,F.chy+20)} L${P(CX+F.cw+40,F.chy+20)} L${P(CX+F.cw+40,F.ty-40)} Z" fill="${s.s}" filter="url(#b1)"/>`;
  o+=`<path d="M${P(CX+F.cw-4,F.cy-40)} L${P(CX+F.cw-6,F.cy+10)} L${P(CX+F.jw,F.jy)}" stroke="${s.d}" stroke-width="10" opacity=".3" fill="none" filter="url(#b4)"/>`;
  /* cast shadow of the fringe */
  const lift=(x,y)=>(Math.abs(x-CX)<74&&y>165&&y<270)?y-(y-165)*.45:y;
  if(C.hairShadow)C.hairShadow=C.hairShadow.replace(/(-?[\d.]+),(-?[\d.]+)/g,(m,a,b)=>a+','+n(lift(+a,+b)));
  o+=`<path d="${C.hairShadow||`M${CX-130},${F.ty-70} L${CX+130},${F.ty-70} L${CX+130},${F.ty+12} C${CX+60},${F.ty+24} ${CX-60},${F.ty+24} ${CX-130},${F.ty+12} Z`}" fill="${s.s}" filter="url(#b1)"/>`;
  for(const sd of[-1,1])o+=`<ellipse cx="${CX+sd*ex}" cy="${ey-8}" rx="${E.w+6}" ry="${E.h+7}" fill="${s.s}" opacity="${sd>0?.6:.45}" filter="url(#b4)"/>`;
  for(const sd of[-1,1])o+=`<ellipse cx="${CX+sd*(ex+4)}" cy="${ey+30}" rx="20" ry="10" fill="${s.bl}" opacity="${C.blush||.18}" filter="url(#b8)"/>`;
  o+=`<ellipse cx="${CX-22}" cy="${F.ty+14}" rx="30" ry="18" fill="${s.l}" opacity=".6" filter="url(#b8)"/>`;
  o+=`<ellipse cx="${CX-4}" cy="${F.chy-12}" rx="11" ry="5" fill="${s.l}" opacity=".7" filter="url(#b4)"/>`;
  o+=`<ellipse cx="${CX-ex-4}" cy="${ey+26}" rx="15" ry="9" fill="${s.l}" opacity=".6" filter="url(#b4)"/>`;
  /* nose: a cel wedge down the shaded side, a light bridge, a crisp tip */
  o+=`<path d="M${P(CX+4,ey+2)} C${P(CX+7,ey+24)} ${P(CX+11,ny-16)} ${P(CX+12,ny-2)} L${P(CX+4,ny+3)} C${P(CX+6,ny-14)} ${P(CX+4,ey+26)} ${P(CX+4,ey+2)} Z" fill="${s.s}" filter="url(#b1)"/>`;
  o+=`<path d="M${P(CX-3,ey+6)} C${P(CX-4,ey+20)} ${P(CX-3,ny-20)} ${P(CX-2,ny-8)}" stroke="${s.l}" stroke-width="2.6" opacity=".9" fill="none" filter="url(#b1)"/>`;
  o+=`<path d="M${P(CX-F.nw2+2,ny+2)} Q${P(CX,ny+8)} ${P(CX+F.nw2,ny+1)}" stroke="${LN}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".8"/>`;
  o+=`<path d="M${P(CX+F.nw2-1,ny+1)} q4,-3 1,-9" stroke="${LN}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".5"/>`;
  o+=`<ellipse cx="${CX+8}" cy="${ny+9}" rx="12" ry="4" fill="${s.d}" opacity=".4" filter="url(#b2)"/>`;
  o+=`<ellipse cx="${CX-3}" cy="${ny-4}" rx="4" ry="2.4" fill="${s.l}" opacity=".9" filter="url(#b1)"/>`;
  /* mouth */
  const mw=F.mw;
  if(C.lips){
    o+=`<path d="M${P(CX-mw,my)} Q${P(CX-mw*.5,my-5)} ${P(CX-2,my-3)} Q${P(CX,my-1.5)} ${P(CX+2,my-3)} Q${P(CX+mw*.5,my-5)} ${P(CX+mw,my)} Q${P(CX,my+1)} ${P(CX-mw,my)} Z" fill="${s.lip}" opacity=".8"/>`;
    o+=`<path d="M${P(CX-mw+3,my+1)} Q${P(CX,my+12)} ${P(CX+mw-3,my+1)} Q${P(CX,my+3)} ${P(CX-mw+3,my+1)} Z" fill="${s.lip}" opacity=".6"/>`;
    o+=`<ellipse cx="${CX-3}" cy="${my+5.5}" rx="5" ry="2" fill="#fff" opacity=".5" filter="url(#b1)"/>`;
  }
  const mc=C.smile?-2.5:F.mc;o+=`<path d="M${P(CX-mw,my+mc)} Q${P(CX-mw*.45,my+.5)} ${P(CX,my+1.4)} Q${P(CX+mw*.45,my+.5)} ${P(CX+mw,my+mc)}" stroke="${LN}" stroke-width="${C.lips?2:2.4}" fill="none" stroke-linecap="round" opacity=".9"/>`;
  o+=`<path d="M${P(CX-mw*.5,my+12)} Q${P(CX,my+15)} ${P(CX+mw*.5,my+12)}" stroke="${s.s}" stroke-width="4" fill="none" opacity=".9" filter="url(#b1)"/>`;
  if(F.chinDimple)o+=`<path d="M${P(CX+1,F.chy-16)} q2,5 0,9" stroke="${s.d}" stroke-width="1.6" opacity=".35" fill="none"/>`;
  o+=`</g>`;
  o+=`<path d="${fd}" fill="none" stroke="${LN}" stroke-width="2.4" opacity=".85"/>`;
  o+=eye(CX-ex,ey,-1,E,C)+eye(CX+ex,ey,1,E,C);
  o+=brow(CX-ex,ey,-1,C.B,hc.d)+brow(CX+ex,ey,1,C.B,hc.d);
  if(C.mark)o+=C.mark;
  return o;
}

/* ---------- hair helpers ---------- */
function strands(list,col,w,op){return list.map(d=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`).join('')}

/* ---------- characters ---------- */
const CH={};
const FM={tw:72,ty:150,cw:74,cy:226,jw:58,jy:284,chw:15,chy:322,k1:28,k2:14,k3:24,k4:16,ex:40,ey:212,ny:256,my:284,mw:15,mc:1.5,nw:36,nw2:10,hollow:1,adam:1,chinDimple:1,clav:1};
const FF={tw:70,ty:152,cw:71,cy:228,jw:46,jy:282,chw:5,chy:310,k1:26,k2:16,k3:16,k4:18,ex:39,ey:214,ny:252,my:277,mw:12,mc:2,nw:28,nw2:8,clav:1};

/* 여명기사 남: 매서운 눈매, 각진 턱 / 여: 날 선 눈꼬리, 높이 묶은 머리 */
CH.knight_m={skin:SKIN.warm,hair:HAIR.brown,F:Object.assign({},FM,{jw:62,chw:18}),
  E:{w:24.2,h:11.4,tilt:-4,inY:2,look:1,ir:13.9,lash:5.4,wing:5,wingUp:2,cr:7,lc:'#1a0e0a',ic:['#a8d0ff','#3e74c0','#152a52','#0a1430']},
  B:{w:26,yi:17,yp:25,yo:23,t:8},blush:.08};
CH.knight_f={skin:SKIN.fair,hair:HAIR.auburn,F:Object.assign({},FF),lips:1,
  E:{w:26.3,h:16.3,tilt:-5,inY:2,look:1,ir:16.7,lash:5.8,wing:8,wingUp:5,cr:8,lc:'#1c0a06',fem:1,ic:['#ffd890','#c07a2a','#5a2c0c','#2a1206']},
  B:{w:24,yi:25,yp:32,yo:28,t:5},blush:.2};
/* 숲그림자: 신비롭고 아름다운 얼굴, 긴 귀 */
CH.elf_m={skin:SKIN.pale,hair:HAIR.gold,elf:1,F:Object.assign({},FM,{tw:70,cw:71,jw:52,chw:10,chy:320,chinDimple:0}),
  E:{w:23.1,h:11.4,tilt:-3,inY:2,look:1,ir:13.2,lash:4.6,wing:6,wingUp:3,cr:8,lc:'#2e1e0c',ic:['#d2ffe4','#3cae7c','#11503a','#082a1e']},
  B:{w:24,yi:24,yp:30,yo:29,t:4.6},blush:.1};
CH.elf_f={skin:SKIN.pale,hair:HAIR.plat,elf:1,smile:1,F:Object.assign({},FF,{jw:44}),lips:1,
  E:{w:25.2,h:16.3,tilt:-2,inY:2,look:0,ir:17.4,lash:5.2,wing:8,wingUp:3,cr:9,lc:'#2e2014',fem:1,ic:['#e0fff4','#4ec4a4','#13584a','#0a2e28']},
  B:{w:23,yi:29,yp:35,yo:31,t:3.4},blush:.24};
/* 별술사: 지적이고 고고한 얼굴, 내리깐 눈꺼풀 */
CH.mage_m={skin:SKIN.fair,hair:HAIR.silver,F:Object.assign({},FM,{tw:70,cw:71,jw:54,chw:12,chy:320,chinDimple:0}),
  E:{w:23.1,h:9.0,tilt:-2,inY:1,look:2,ir:12.7,lash:4.8,wing:5,wingUp:1,cr:5,lc:'#16142a',ic:['#ead8ff','#8a5ed8','#2e1a5e','#160c30']},
  B:{w:24,yi:22,yp:27,yo:26,t:4.6},blush:.08};
CH.mage_f={skin:SKIN.fair,hair:HAIR.violet,F:Object.assign({},FF,{jw:45}),lips:1,
  E:{w:25.2,h:12.7,tilt:-3,inY:1,look:2,ir:15.5,lash:5.6,wing:9,wingUp:4,cr:6,lc:'#120818',fem:1,ic:['#ffe6b0','#e0a040','#6e3a10','#2a1404']},
  B:{w:23,yi:27,yp:33,yo:30,t:3.6},blush:.18};
/* 견습 모험가: 앳되고 씩씩한 얼굴 */
CH.squire_m={skin:SKIN.tan,hair:HAIR.chest,smile:1,F:Object.assign({},FM,{jw:58,chw:16,chinDimple:0,hollow:0}),
  E:{w:23.1,h:12.1,tilt:-1,inY:2,look:0,ir:13.9,lash:4.6,wing:4,wingUp:1,cr:8,lc:'#1e120a',ic:['#e8c088','#9a6430','#42260e','#1c1006']},
  B:{w:25,yi:24,yp:31,yo:28,t:6.5},blush:.14};
CH.squire_f={skin:SKIN.warm,hair:HAIR.chest,smile:1,F:Object.assign({},FF),lips:1,
  E:{w:25.2,h:16.3,tilt:-1,inY:2,look:0,ir:17.4,lash:5,wing:6,wingUp:2,cr:9,lc:'#1e120a',fem:1,ic:['#e8c088','#9a6430','#42260e','#1c1006']},
  B:{w:23,yi:28,yp:34,yo:30,t:4},blush:.26};

function render(key){
  const C=CH[key]||CH.squire_m;UID=0;
  const [cls,g]=key.split('_');
  const parts=(BUILD[cls]||BUILD.squire)(C,g);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VX} ${VY} ${VW} ${VH}" width="${VW}" height="${VH}">${defs(C)}<g mask="url(#fadeM)">${parts.back||''}${parts.body||''}${head(C)}${parts.collar||''}${parts.hair||''}${parts.front||''}</g></svg>`;
}

/* ---------- outfits and hair, per class ---------- */
const BUILD={};
window.PORTRAIT_PARTS={CH,BUILD,SKIN,HAIR,head,strands,P,n,CX,W,H,uid};
window.PORTRAIT={svg:(cls,g)=>render((cls||'squire')+'_'+(g==='f'?'f':'m')),
  canvas(cls,g,h){const s=this.svg(cls,g),hh=Math.round(h||800),ww=Math.round(hh*VW/VH);
    return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=ww;c.height=hh;c.getContext('2d').drawImage(im,0,0,ww,hh);res(c)};im.onerror=rej;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)})}};
})();
