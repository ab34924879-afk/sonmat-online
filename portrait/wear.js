/* 손맛 온라인 — 초상화 옷·머리·장비 (portrait.js 다음에 읽는다) */
(function(){
'use strict';
const{BUILD,strands,P,n,CX,W,H,uid}=window.PORTRAIT_PARTS;
const HIP=1000,GND=1740;

/* ===== common body pieces ===== */
function rivet(x,y,r){r=r||3.2;return `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="url(#gold)"/><circle cx="${n(x-r*.3)}" cy="${n(y-r*.3)}" r="${n(r*.35)}" fill="#fff8e0"/>`}
/* a hard-edged piece (metal, leather) with a cel shadow on the side away from the light and a dark ink outline */
function plate(d,cx,o){o=o||{};const id=uid('pl'),off=o.off==null?8:o.off;
  const sh=o.shD||`M${P(cx+off,-10)} C${P(cx+off+(o.bow||0),H*.3)} ${P(cx+off+(o.bow||0),H*.6)} ${P(cx+off,H+10)} L${W+400},${H+10} L${W+400},-10 Z`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${o.fill||'url(#met)'}"/><g clip-path="url(#${id})"><path d="${sh}" fill="${o.shc||'#141a2c'}" opacity="${o.sh==null?.34:o.sh}"/>${o.extra||''}</g><path d="${d}" fill="none" stroke="${o.line||'#141824'}" stroke-width="${o.lw||2.2}" stroke-linejoin="round"/>`}
function mirror(s){return `<g transform="translate(${2*CX},0) scale(-1,1)">${s}</g>`}


/* anime-style hair: each lock is a tapered clump from a root to a sharp tip */
function clumpD(x0,y0,x1,y1,w,bend,tw,open){
  const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy,ny=ux;tw=tw||0;
  const mx=x0+dx*.45+nx*bend,my=y0+dy*.45+ny*bend,m2x=x0+dx*.8+nx*bend*.7,m2y=y0+dy*.8+ny*bend*.7;
  const A=P(x0+nx*w/2,y0+ny*w/2),B=P(x0-nx*w/2,y0-ny*w/2);
  const sides=`M${A} C${P(mx+nx*w*.55,my+ny*w*.55)} ${P(m2x+nx*w*.22,m2y+ny*w*.22)} ${P(x1+nx*tw,y1+ny*tw)} C${P(m2x-nx*w*.12,m2y-ny*w*.12)} ${P(mx-nx*w*.4,my-ny*w*.4)} ${B}`;
  return open?sides:`${sides} Q${P(x0-ux*w*.7,y0-uy*w*.7)} ${A} Z`;
}
function clumps(list,C,fill,o){o=o||{};const h=C.hair;let s='';
  for(const c0 of list){const c=c0.slice();if(!o.noLift&&Math.abs(c[2]-CX)<74&&c[3]>165&&c[3]<270)c[3]=c[3]-(c[3]-165)*.45;const[x0,y0,x1,y1,w,b,tw]=c,d=clumpD(x0,y0,x1,y1,w,b,tw);
    s+=`<path d="${d}" fill="${c[7]||fill||'url(#hairG)'}"/><path d="${clumpD(x0,y0,x1,y1,w,b,tw,1)}" fill="none" stroke="${h.d}" stroke-width="${o.sw||1.8}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,mx=x0+dx*.5+nx*b,my=y0+dy*.5+ny*b;
    s+=`<path d="M${P(x0-nx*w*.2+dx*.1,y0-ny*w*.2+dy*.1)} Q${P(mx-nx*w*.18,my-ny*w*.18)} ${P(x1,y1)}" stroke="${h.d}" stroke-width="${Math.max(1.4,w*.12)}" fill="none" opacity=".28" stroke-linecap="round"/>`;
    if(!o.noLight)s+=`<path d="M${P(x0+nx*w*.18+dx*.15,y0+ny*w*.18+dy*.15)} Q${P(mx+nx*w*.16,my+ny*w*.16)} ${P(x0+dx*.82+nx*b*.5,y0+dy*.82+ny*b*.5)}" stroke="${h.l}" stroke-width="${Math.max(1,w*.05)}" fill="none" opacity=".35" stroke-linecap="round"/>`;}
  return s}
function ring(cx,cy,rx,ry,a0,a1,C,k){/* the glossy band across the crown: one soft crescent, notched where the locks part */const h=C.hair;
  const pt=(t,r)=>P(cx+Math.cos(t)*(rx+r),cy+Math.sin(t)*(ry+r));let d=`M${pt(a0,0)}`;k=k||7;
  for(let i=1;i<=k;i++){const t=a0+(a1-a0)*i/k,tm=a0+(a1-a0)*(i-.5)/k;d+=` Q${pt(tm,4)} ${pt(t,i%2?-2:1)}`}
  for(let i=k;i>=0;i--){const t=a0+(a1-a0)*i/k;d+=` L${pt(t,-(9+(i*5)%7))}`}
  return `<path d="${d} Z" fill="${h.h}" opacity=".42" filter="url(#b1)"/>`}
function skull(C,top,side,bot){/* the scalp mass every hairstyle sits on, open over the face */
  const F=C.F,hl=F.ty-6,ix=F.tw-2;
  return `<path d="M${P(CX-side,bot)} C${P(CX-side-8,top+70)} ${P(CX-60,top)} ${P(CX,top)} C${P(CX+60,top)} ${P(CX+side+8,top+70)} ${P(CX+side,bot)} Q${P(CX+side-6,bot+10)} ${P(CX+ix,bot-6)} C${P(CX+ix+2,hl+40)} ${P(CX+ix-10,hl)} ${P(CX+ix-30,hl-8)} C${P(CX+20,hl-22)} ${P(CX-20,hl-22)} ${P(CX-ix+30,hl-8)} C${P(CX-ix+10,hl)} ${P(CX-ix-2,hl+40)} ${P(CX-ix,bot-6)} Q${P(CX-side+6,bot+10)} ${P(CX-side,bot)} Z" fill="url(#hairGL)" stroke="${C.hair.d}" stroke-width="2"/>`}

/* ===== 여명기사 ===== */
BUILD.knight=(C,g)=>{
  const f=g==='f',h=C.hair,F=C.F;
  const sw=f?128:150; // shoulder half width
  let back='',body='',hair='',front='';
  const ys=F.chy+(f?70:80),hy=f?ys+300:ys+320,bw=f?92:112,ink='#141824',BL='#28488c',BLL='#5c86d8';
  // crimson cape behind
  const cp=`M${P(CX-sw+30,ys-6)} C${P(CX-sw-50,ys+150)} ${P(CX-sw-84,ys+420)} ${P(CX-sw-150,GND-20)} L${P(CX+sw+150,GND-20)} C${P(CX+sw+84,ys+420)} ${P(CX+sw+50,ys+150)} ${P(CX+sw-30,ys-6)} Z`;
  back+=plate(cp,CX,{fill:'url(#capeG)',off:40,bow:30,sh:.3,shc:'#1a0204',line:'#2a0406',extra:strands([`M${CX-sw-30},${ys+200} Q${CX-sw-80},${ys+700} ${CX-sw-110},${GND-20}`,`M${CX-sw},${ys+260} Q${CX-sw-30},${ys+760} ${CX-sw-50},${GND-20}`,`M${CX+sw+20},${ys+220} Q${CX+sw+70},${ys+700} ${CX+sw+100},${GND-20}`],'#3a0608',10,.55)+strands([`M${CX-sw-14},${ys+180} Q${CX-sw-60},${ys+700} ${CX-sw-90},${GND-20}`],'#e05050',3,.4)});
  if(f){back+=clumps([[CX+70,84,CX+186,380,70,40],[CX+80,90,CX+150,470,60,30],[CX+60,100,CX+226,560,50,60],[CX+90,100,CX+120,520,40,20]],C,'url(#hairLong)');}
  body+=legs(C,f,{leg:'url(#met)',boot:'url(#metV)',bootTop:1300,shc:'#141a2c',line:'#141824',cuffC:'#28488c',bootX:(x,c,lw,bt)=>`<ellipse cx="${n(x(c))}" cy="${bt-10}" rx="${n(lw*.75)}" ry="30" fill="url(#metR)" stroke="#141824" stroke-width="2"/>`+rivet(x(c),bt-10,4)});
  // padded doublet underneath
  body+=`<path d="M${P(CX-sw+10,ys)} C${P(CX-sw,ys+160)} ${P(CX-bw-10,ys+320)} ${P(CX-bw-20,HIP)} L${P(CX+bw+20,HIP)} C${P(CX+bw+10,ys+320)} ${P(CX+sw,ys+160)} ${P(CX+sw-10,ys)} Z" fill="#1a2238" stroke="${ink}" stroke-width="2"/>`;
  // arms: rerebrace, couter, vambrace running in to the hilt
  for(const s of[-1,1]){
    const ax=CX+s*(sw-24),ey2=ys+230;
    body+=plate(`M${P(ax-s*34,ys+40)} C${P(ax+s*30,ys+40)} ${P(ax+s*38,ys+150)} ${P(ax+s*30,ey2)} L${P(ax-s*30,ey2+10)} C${P(ax-s*38,ys+150)} ${P(ax-s*44,ys+70)} ${P(ax-s*34,ys+40)} Z`,ax,{off:s>0?-6:14});
    const fa=`M${P(ax+s*28,ey2-6)} C${P(ax+s*20,ey2+60)} ${P(CX+s*90,hy-4)} ${P(CX+s*40,hy-30)} L${P(CX+s*30,hy+18)} C${P(CX+s*100,hy+30)} ${P(ax-s*30,ey2+70)} ${P(ax-s*34,ey2+6)} Z`;
    body+=plate(fa,ax,{fill:'url(#metV)',off:0,shD:`M${P(ax+s*28,ey2-6)} C${P(ax+s*20,ey2+60)} ${P(CX+s*90,hy-4)} ${P(CX+s*40,hy-30)} L${P(CX+s*40,hy+40)} L${P(ax+s*60,hy+40)} Z`});
    body+=`<path d="M${P(ax+s*22,ey2+20)} C${P(ax+s*6,ey2+70)} ${P(CX+s*90,hy-14)} ${P(CX+s*44,hy-34)}" stroke="${BL}" stroke-width="5" fill="none"/>`;
    body+=plate(`M${P(ax-s*40,ey2+4)} C${P(ax-s*40,ey2-30)} ${P(ax+s*36,ey2-34)} ${P(ax+s*38,ey2)} C${P(ax+s*36,ey2+30)} ${P(ax-s*36,ey2+34)} ${P(ax-s*40,ey2+4)} Z`,ax,{fill:'url(#metR)',off:12})+rivet(ax,ey2,4.5);
  }
  // breastplate
  const bt=ys+250,bp=`M${P(CX-bw+6,ys-12)} C${P(CX-bw-18,ys+60)} ${P(CX-bw-12,ys+170)} ${P(CX-bw+10,bt)} Q${P(CX-40,bt+26)} ${P(CX,bt+40)} Q${P(CX+40,bt+26)} ${P(CX+bw-10,bt)} C${P(CX+bw+12,ys+170)} ${P(CX+bw+18,ys+60)} ${P(CX+bw-6,ys-12)} Q${P(CX,ys+30)} ${P(CX-bw+6,ys-12)} Z`;
  let bx='';
  if(f){bx+=`<path d="M${P(CX-bw+14,ys+70)} C${P(CX-70,ys+24)} ${P(CX-16,ys+40)} ${P(CX-4,ys+104)} C${P(CX-26,ys+140)} ${P(CX-74,ys+136)} ${P(CX-bw+12,ys+112)} Z" fill="#fff" opacity=".28"/>`;
    bx+=`<path d="M${P(CX-bw+10,ys+120)} C${P(CX-70,ys+150)} ${P(CX-22,ys+144)} ${P(CX-4,ys+108)} M${P(CX+bw-10,ys+120)} C${P(CX+70,ys+150)} ${P(CX+22,ys+144)} ${P(CX+4,ys+108)}" stroke="${ink}" stroke-width="2.2" fill="none" opacity=".7"/>`;}
  else{bx+=`<path d="M${P(CX-bw+10,ys+40)} C${P(CX-60,ys+30)} ${P(CX-20,ys+40)} ${P(CX-6,ys+70)} L${P(CX-6,ys+130)} C${P(CX-40,ys+140)} ${P(CX-80,ys+130)} ${P(CX-bw+4,ys+110)} Z" fill="#fff" opacity=".3"/>`;
    bx+=`<path d="M${P(CX-bw+8,ys+124)} C${P(CX-60,ys+146)} ${P(CX-24,ys+146)} ${P(CX,ys+132)} C${P(CX+24,ys+146)} ${P(CX+60,ys+146)} ${P(CX+bw-8,ys+124)}" stroke="${ink}" stroke-width="2.2" fill="none" opacity=".6"/>`;}
  bx+=`<path d="M${P(CX,ys+20)} L${P(CX,bt+40)}" stroke="#fff" stroke-width="3" opacity=".7"/>`;
  body+=plate(bp,CX,{off:2,extra:bx});
  body+=`<path d="${bp}" fill="none" stroke="${BL}" stroke-width="6" stroke-dasharray="0" opacity=".95" transform="translate(${CX},${ys+120}) scale(.96) translate(${-CX},${-(ys+120)})"/>`;
  // sun crest
  const sy=f?ys+170:ys+180;
  body+=`<g transform="translate(${CX},${sy})"><circle r="17" fill="none" stroke="url(#gold)" stroke-width="4"/>${Array.from({length:12},(_,k)=>{const a=k/12*Math.PI*2-Math.PI/2;return `<path d="M${P(Math.cos(a)*21,Math.sin(a)*21)} L${P(Math.cos(a)*(k%2?28:36),Math.sin(a)*(k%2?28:36))}" stroke="url(#gold)" stroke-width="3.4" stroke-linecap="round"/>`}).join('')}<circle r="7" fill="url(#gold)" stroke="#5a3a10" stroke-width="1"/></g>`;
  // faulds
  for(let k=1;k>=0;k--){const y=bt+14+k*30,w2=bw+8+k*10;body+=plate(`M${P(CX-w2,y)} Q${P(CX,y+26)} ${P(CX+w2,y)} L${P(CX+w2+4,y+38)} Q${P(CX,y+62)} ${P(CX-w2-4,y+38)} Z`,CX,{off:30,extra:`<path d="M${P(CX-w2-4,y+38)} Q${P(CX,y+62)} ${P(CX+w2+4,y+38)}" stroke="${BL}" stroke-width="5" fill="none"/>`})}
  // tabard
  body+=plate(`M${P(CX-46,bt+30)} L${P(CX+46,bt+30)} L${P(CX+62,1260)} L${P(CX,1290)} L${P(CX-62,1260)} Z`,CX,{fill:'url(#tabG)',off:14,sh:.3,extra:`<path d="M${P(CX-38,bt+30)} L${P(CX-46,H)} M${P(CX+38,bt+30)} L${P(CX+46,H)}" stroke="url(#goldH)" stroke-width="4"/>`});
  // gorget (over the neck)
  const gt=F.chy+24;let collar='';
  collar+=plate(`M${P(CX-F.nw-14,gt)} Q${P(CX,gt+22)} ${P(CX+F.nw+14,gt)} L${P(CX+F.nw+74,ys+18)} Q${P(CX,ys+54)} ${P(CX-F.nw-74,ys+18)} Z`,CX,{off:10,extra:`<path d="M${P(CX-F.nw-30,gt+24)} Q${P(CX,gt+46)} ${P(CX+F.nw+30,gt+24)}" stroke="${ink}" stroke-width="2" fill="none" opacity=".6"/>`});
  collar+=`<path d="M${P(CX-F.nw-74,ys+18)} Q${P(CX,ys+54)} ${P(CX+F.nw+74,ys+18)}" stroke="${BL}" stroke-width="5" fill="none"/>`;
  // pauldrons
  for(const s of[-1,1]){
    const px=CX+s*(sw-38),R=f?62:74;
    for(let k=2;k>=0;k--){const y=ys-6+k*32,r=R-k*5,d=`M${P(px-s*r*.85,y+6)} C${P(px-s*r*.55,y-r*.8)} ${P(px+s*r*1.15,y-r*.72)} ${P(px+s*r*1.2,y+r*.5)} C${P(px+s*r*.7,y+r*.3)} ${P(px,y+r*.2)} ${P(px-s*r*.85,y+6)} Z`;
      body+=plate(d,px,{fill:'url(#metR)',off:s>0?r*.2:r*.5,extra:`<path d="M${P(px+s*r*1.2,y+r*.5)} C${P(px+s*r*.7,y+r*.3)} ${P(px,y+r*.2)} ${P(px-s*r*.85,y+6)}" stroke="${BL}" stroke-width="7" fill="none"/>`});
      body+=rivet(px+s*r*.72,y+r*.26,3.6);}
    body+=`<path d="M${P(px-s*R*.4,ys-R*.5)} C${P(px,ys-R*.78)} ${P(px+s*R*.6,ys-R*.6)} ${P(px+s*R*.9,ys-R*.2)}" stroke="#fff" stroke-width="5" opacity=".75" fill="none" stroke-linecap="round"/>`;
  }
  // the greatsword, point down, gauntlets on the pommel
  const gx=CX,gy=hy;
  front+=plate(`M${P(gx-11,gy+40)} L${P(gx+11,gy+40)} L${P(gx+13,GND-60)} L${P(gx,GND-10)} L${P(gx-13,GND-60)} Z`,gx,{off:0,sh:.4,extra:`<path d="M${gx-2},${gy+60} L${gx-2},${GND-50}" stroke="#fff" stroke-width="2" opacity=".8"/>`});
  front+=plate(`M${P(gx-90,gy+34)} Q${P(gx-40,gy+26)} ${P(gx,gy+28)} Q${P(gx+40,gy+26)} ${P(gx+90,gy+34)} L${P(gx+84,gy+52)} Q${P(gx,gy+44)} ${P(gx-84,gy+52)} Z`,gx,{fill:'url(#gold)',off:30,sh:.25,line:'#3a2408'})+rivet(gx-86,gy+43,7)+rivet(gx+86,gy+43,7);
  front+=`<circle cx="${gx}" cy="${gy+40}" r="12" fill="${BL}" stroke="#3a2408" stroke-width="2"/><circle cx="${gx}" cy="${gy+40}" r="8" fill="none" stroke="url(#gold)" stroke-width="3"/><circle cx="${gx-3}" cy="${gy+37}" r="2.6" fill="#dbe8ff"/>`;
  front+=plate(`M${P(gx-9,gy-40)} L${P(gx+9,gy-40)} L${P(gx+10,gy+30)} L${P(gx-10,gy+30)} Z`,gx,{fill:'#3a2414',off:0,line:'#140a04'});
  for(const s of[-1,1]){const x0=gx+s*2,gw=f?42:50;
    const gd=`M${P(x0,gy-38)} C${P(x0+s*gw*.8,gy-46)} ${P(x0+s*gw*1.05,gy-10)} ${P(x0+s*gw*.92,gy+18)} C${P(x0+s*gw*.6,gy+30)} ${P(x0+s*10,gy+26)} ${P(x0,gy+18)} Z`;
    front+=plate(gd,x0+s*gw*.5,{fill:'url(#metV)',off:s>0?0:12});
    for(let k=0;k<3;k++)front+=`<path d="M${P(x0+s*4,gy-24+k*13)} Q${P(x0+s*gw*.5,gy-30+k*13)} ${P(x0+s*gw*.9,gy-20+k*13)}" stroke="${ink}" stroke-width="2" fill="none" opacity=".8"/>`;
    front+=plate(`M${P(x0+s*gw*.6,gy-46)} C${P(x0+s*gw*1.4,gy-56)} ${P(x0+s*gw*1.5,gy-10)} ${P(x0+s*gw*1.1,gy+14)} C${P(x0+s*gw*1.05,gy-10)} ${P(x0+s*gw*.95,gy-30)} ${P(x0+s*gw*.6,gy-46)} Z`,x0+s*gw,{fill:'url(#metR)',off:0,extra:`<path d="M${P(x0+s*gw*.7,gy-44)} C${P(x0+s*gw*1.3,gy-52)} ${P(x0+s*gw*1.4,gy-12)} ${P(x0+s*gw*1.12,gy+10)}" stroke="${BL}" stroke-width="4" fill="none"/>`});
  }
  front+=`<circle cx="${gx}" cy="${gy-52}" r="17" fill="url(#gold)" stroke="#3a2408" stroke-width="2"/><circle cx="${gx}" cy="${gy-52}" r="7" fill="${BL}"/><circle cx="${gx-5}" cy="${gy-57}" r="4" fill="#fff6d0"/>`;
  // hair
  if(!f){
    back+=clumps([[CX-60,190,CX-100,312,46,-8],[CX+60,190,CX+104,306,46,8],[CX-30,210,CX-58,330,40,-4],[CX+30,210,CX+62,322,40,4]],C,'url(#hairLong)');
    hair+=skull(C,54,92,206);
    // swept-back top, the tips flicking out past the crown
    hair+=clumps([[CX-20,100,CX-108,128,58,-16],[CX+20,100,CX+112,122,58,16],[CX-10,96,CX-70,58,48,-10],[CX+10,96,CX+72,56,48,10],[CX,100,CX-10,50,44,-4]],C);
    // temples and sideburns
    hair+=clumps([[CX-62,110,CX-96,236,42,-6],[CX+62,110,CX+98,240,42,6],[CX-50,120,CX-84,214,34,-4],[CX+52,120,CX+88,222,34,4]],C);
    // a few loose locks across the brow, parted off-centre
    hair+=clumps([[CX+54,96,CX+86,206,34,10],[CX+30,92,CX+56,192,36,8],[CX-50,96,CX-74,186,38,-8],
      [CX+8,90,CX-30,198,46,-16],[CX+34,96,CX+8,182,34,-10],[CX-20,94,CX-56,170,36,-12]],C);
    hair+=ring(CX-6,150,76,80,-2.5,-.8,C,7);
    C.hairShadow=`M${CX-130},60 L${CX+130},60 L${CX+130},210 L${CX+90},222 L${CX+58},202 L${CX+40},196 L${CX+10},192 L${CX-30},208 L${CX-56},182 L${CX-76},196 L${CX-130},230 Z`;
  }else{
    // high ponytail
    back+=clumps([[CX-60,200,CX-94,360,40,-6],[CX+60,200,CX+96,350,40,6]],C,'url(#hairLong)');
    hair+=skull(C,54,94,250);
    hair+=clumps([[CX-40,72,CX-108,150,50,-8],[CX+40,72,CX+110,150,50,8],[CX-70,120,CX-100,260,38,-6],[CX+70,120,CX+102,262,38,6]],C);
    // long locks framing the face
    hair+=clumps([[CX-66,140,CX-86,370,30,-10],[CX+66,140,CX+90,364,30,12],[CX-58,150,CX-74,300,24,-6]],C);
    // side-swept fringe
    hair+=clumps([[CX+50,84,CX+78,210,40,8],[CX+20,80,CX+44,196,40,6],[CX-10,80,CX-50,200,48,-14],[CX-40,90,CX-72,190,40,-8],[CX+70,100,CX+92,230,30,6]],C);
    hair+=ring(CX-4,152,72,78,-2.6,-.7,C,8);
    // gold hair band where the tail is tied
    hair+=`<path d="M${P(CX+56,70)} C${P(CX+74,58)} ${P(CX+94,62)} ${P(CX+104,78)} L${P(CX+96,92)} C${P(CX+86,78)} ${P(CX+72,76)} ${P(CX+60,84)} Z" fill="url(#gold)" stroke="#5a3a10" stroke-width="1.5"/>`;
    C.hairShadow=`M${CX-130},60 L${CX+130},60 L${CX+130},220 L${CX+80},214 L${CX+44},200 L${CX+30},176 L${CX-50},208 L${CX-72},196 L${CX-130},230 Z`;
  }
  return{back,body,hair,front,collar};
};
const extraDefs=`<linearGradient id="capeG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a1416"/><stop offset=".35" stop-color="#b42628"/><stop offset=".7" stop-color="#6a0e12"/><stop offset="1" stop-color="#3a0608"/></linearGradient>
<linearGradient id="cloakG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a5434"/><stop offset=".4" stop-color="#3a7044"/><stop offset="1" stop-color="#10281a"/></linearGradient>
<linearGradient id="tunicG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a8c4e"/><stop offset=".45" stop-color="#3e6a3a"/><stop offset="1" stop-color="#22401f"/></linearGradient>
<linearGradient id="leatherG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a8764a"/><stop offset=".5" stop-color="#6a4426"/><stop offset="1" stop-color="#3a2210"/></linearGradient>
<linearGradient id="bowG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c89a5a"/><stop offset=".5" stop-color="#8a5a2a"/><stop offset="1" stop-color="#5a3414"/></linearGradient>
<linearGradient id="robeG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3a8e"/><stop offset=".45" stop-color="#3a2066"/><stop offset="1" stop-color="#1a0c34"/></linearGradient>
<linearGradient id="mantleG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2a62"/><stop offset=".45" stop-color="#22184a"/><stop offset="1" stop-color="#0e0a22"/></linearGradient>
<linearGradient id="staffG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a30"/><stop offset=".5" stop-color="#5a3418"/><stop offset="1" stop-color="#2a1608"/></linearGradient>
<linearGradient id="capeB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2a"/><stop offset=".5" stop-color="#4a3018"/><stop offset="1" stop-color="#22140a"/></linearGradient>
<linearGradient id="gambG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ecdcb4"/><stop offset=".45" stop-color="#cdb486"/><stop offset="1" stop-color="#8a7048"/></linearGradient>
<linearGradient id="scarfG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c44a3a"/><stop offset=".5" stop-color="#9a2a22"/><stop offset="1" stop-color="#5a1410"/></linearGradient>
<linearGradient id="legG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a4a32"/><stop offset=".5" stop-color="#2e3022"/><stop offset="1" stop-color="#181a12"/></linearGradient>
<linearGradient id="trouG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5a3e"/><stop offset=".5" stop-color="#5a4028"/><stop offset="1" stop-color="#2e2014"/></linearGradient>
<linearGradient id="tabG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a62b8"/><stop offset=".5" stop-color="#26468e"/><stop offset="1" stop-color="#14264e"/></linearGradient>`;
for(const k in window.PORTRAIT_PARTS.CH)window.PORTRAIT_PARTS.CH[k].defs=extraDefs;


/* ===== shared: torso and hanging arms in cloth ===== */
function torso(C,f,sw,ys,fill,o){o=o||{};const F=C.F,bw=f?(o.bw||84):(o.bw||104),nx=F.nw+6,ny=F.chy+48;
  const d=`M${P(CX-nx,ny)} C${P(CX-nx-40,ys-14)} ${P(CX-sw+34,ys-12)} ${P(CX-sw+10,ys+20)} C${P(CX-sw+2,ys+120)} ${P(CX-bw-4,ys+220)} ${P(CX-bw+4,ys+290)} C${P(CX-bw,ys+380)} ${P(CX-bw-14,ys+480)} ${P(CX-bw-20-(o.flare||0),o.bottom||HIP)} L${P(CX+bw+20+(o.flare||0),o.bottom||HIP)} C${P(CX+bw+14,ys+480)} ${P(CX+bw,ys+380)} ${P(CX+bw-4,ys+290)} C${P(CX+bw+4,ys+220)} ${P(CX+sw-2,ys+120)} ${P(CX+sw-10,ys+20)} C${P(CX+sw-34,ys-12)} ${P(CX+nx+40,ys-14)} ${P(CX+nx,ny)} Z`;
  return plate(d,CX,{fill,off:34,bow:-14,shc:o.shc||'#10140c',sh:o.sh||.42,line:o.line||'#120c06',extra:o.extra||''})}
function armD(sd,sw,ys,L,aw){const o=x=>CX+sd*x;
  return `M${P(o(sw-44),ys-6)} C${P(o(sw+6),ys-10)} ${P(o(sw+22),ys+44)} ${P(o(sw+18),ys+130)} C${P(o(sw+16),ys+260)} ${P(o(sw+22),ys+L*.75)} ${P(o(sw+20),ys+L)} L${P(o(sw+20-aw),ys+L)} C${P(o(sw+18-aw),ys+L*.75)} ${P(o(sw+14-aw),ys+250)} ${P(o(sw+16-aw),ys+120)} C${P(o(sw+14-aw),ys+60)} ${P(o(sw-30-aw*.2),ys+16)} ${P(o(sw-44),ys-6)} Z`}
function arms(C,f,sw,ys,fill,o){o=o||{};let s='';const L=o.len||520,aw=f?46:56;
  for(const sd of[-1,1]){const ax=CX+sd*(sw+18-aw/2);
    if(o.skip===sd)continue;
    s+=plate(armD(sd,sw,ys,L,aw),ax,{fill,off:sd>0?4:14,shc:o.shc||'#10140c',sh:.42,line:o.line||'#120c06',extra:`<path d="M${P(CX+sd*(sw+18-aw*.8),ys+250)} q${n(sd*aw*.3)},10 ${n(sd*aw*.6)},2" stroke="${o.line||'#120c06'}" stroke-width="2" opacity=".5" fill="none"/>`});
    if(o.hands)s+=hand(C,ax+sd*2,ys+L+(o.cuff?40:-6),sd,f?.85:1);
    if(o.cuff)s+=o.cuff(sd,ax,ys+L,aw);
    if(o.bracer){const x0=CX+sd*(sw+20),x1=CX+sd*(sw+20-aw),y0=ys+300;
      s+=plate(`M${P(x0+sd*3,y0)} L${P(x0+sd*2,ys+L)} L${P(x1-sd*2,ys+L)} L${P(x1-sd*3,y0+4)} Q${P(ax,y0-10)} ${P(x0+sd*3,y0)} Z`,ax,{fill:o.bracer,off:sd>0?4:14,shc:'#1a0a02',sh:.45,line:'#1a0c04',extra:[40,90,140].map(t=>`<path d="M${P(x1,y0+t)} Q${P(ax,y0+t+6)} ${P(x0,y0+t)}" stroke="#2a1608" stroke-width="2" opacity=".7" fill="none"/>`).join('')});}}
  return s}
/* a closed hand round a vertical shaft at (x,y) */
function fist(C,x,y,sd,sc){sc=sc||1;const s=C.skin,w=20*sc,h=26*sc;
  const d=`M${P(x-w,y-h*.8)} C${P(x-w*.4,y-h*1.15)} ${P(x+w*.9,y-h)} ${P(x+w*1.05,y-h*.3)} C${P(x+w*1.15,y+h*.4)} ${P(x+w*.8,y+h)} ${P(x,y+h*1.02)} C${P(x-w*.8,y+h)} ${P(x-w*1.2,y+h*.3)} ${P(x-w,y-h*.8)} Z`;
  return plate(d,x,{fill:s.b,off:sd>0?w*.3:w*.4,shc:s.d,sh:.38,line:'#5a2a1c',extra:[0,1,2].map(k=>`<path d="M${P(x-w*.95,y-h*.38+k*h*.42)} Q${P(x,y-h*.5+k*h*.42)} ${P(x+w*.95,y-h*.3+k*h*.42)}" stroke="#7a3a2a" stroke-width="1.8" fill="none" opacity=".75"/>`).join('')+`<ellipse cx="${n(x-w*.3)}" cy="${n(y-h*.6)}" rx="${n(w*.5)}" ry="${n(h*.2)}" fill="${s.l}" opacity=".7" filter="url(#b2)"/>`})+
   `<path d="M${P(x-sd*w*.2,y-h*.85)} C${P(x+sd*w*.6,y-h*.95)} ${P(x+sd*w*1.1,y-h*.6)} ${P(x+sd*w*.9,y-h*.2)}" stroke="#5a2a1c" stroke-width="2" fill="none"/>`}

/* legs from the hip to the floor, front view: o.leg = trouser fill, o.boot = boot fill, o.bootTop = where boots start */
function legs(C,f,o){let s='';const lw=f?48:58,gap=f?4:8,top=HIP-80,knee=1350,ank=GND-90;
  for(const sd of[-1,1]){const x=v=>CX+sd*v,c=gap+lw;const ax=v=>CX+sd*(v+14);
    const d=`M${P(x(gap),top)} L${P(x(c+lw+6),top)} C${P(x(c+lw+8),top+200)} ${P(x(c+lw*.7),knee-60)} ${P(x(c+lw*.62),knee)} C${P(x(c+lw*.6),knee+140)} ${P(x(c+lw*.42),ank-60)} ${P(x(c+lw*.36),ank)} L${P(x(c-lw*.42),ank)} C${P(x(c-lw*.5),ank-80)} ${P(x(c-lw*.66),knee+120)} ${P(x(c-lw*.62),knee)} C${P(x(c-lw*.66),knee-140)} ${P(x(gap-2),top+240)} ${P(x(gap),top)} Z`;
    s+=plate(d,x(c),{fill:o.leg,off:sd>0?-8:lw*.5,shc:o.shc||'#100804',sh:.45,line:o.line||'#120a04'});
    const bt=o.bootTop||1440,bw0=lw*.78,fw=lw*.95;
    const b=`M${P(x(c-bw0),bt)} Q${P(x(c),bt-14)} ${P(x(c+bw0),bt)} C${P(x(c+bw0-2),bt+120)} ${P(x(c+lw*.44),ank-40)} ${P(x(c+lw*.5),ank+10)} C${P(x(c+fw),GND-30)} ${P(x(c+fw+4),GND)} ${P(x(c+fw*.6),GND+6)} L${P(x(c-fw*.6),GND+6)} C${P(x(c-fw-4),GND)} ${P(x(c-fw),GND-30)} ${P(x(c-lw*.5),ank+10)} C${P(x(c-lw*.46),ank-40)} ${P(x(c-bw0+2),bt+120)} ${P(x(c-bw0),bt)} Z`;
    s+=plate(b,x(c),{fill:o.boot,off:sd>0?-6:lw*.4,shc:'#0a0402',sh:.45,line:'#0e0602',extra:(o.bootX?o.bootX(x,c,lw,bt):'')+`<path d="M${P(x(c-bw0),bt+10)} Q${P(x(c),bt-4)} ${P(x(c+bw0),bt+10)}" stroke="${o.cuffC||'#2a1608'}" stroke-width="6" fill="none"/>`});}
  return `<ellipse cx="${CX}" cy="${GND+6}" rx="150" ry="18" fill="#000" opacity=".45" filter="url(#b8)"/>`+s}
/* a relaxed hand hanging at the end of a sleeve */
function hand(C,x,y,sd,sc){sc=sc||1;const s=C.skin,w=19*sc,h=34*sc;
  const d=`M${P(x-w,y)} C${P(x-w*1.1,y+h*.5)} ${P(x-w*.7,y+h)} ${P(x,y+h*1.05)} C${P(x+w*.8,y+h)} ${P(x+w*1.1,y+h*.5)} ${P(x+w,y)} Z`;
  return plate(d,x,{fill:s.b,off:sd>0?0:w*.3,shc:s.d,sh:.38,line:'#5a2a1c',extra:`<path d="M${P(x-w*.35,y+h*.4)} L${P(x-w*.3,y+h*.95)} M${P(x+w*.15,y+h*.45)} L${P(x+w*.15,y+h*1)}" stroke="#7a3a2a" stroke-width="1.6" opacity=".6"/>`})+
    `<path d="M${P(x+sd*w*.7,y+h*.1)} q${n(sd*w*.5)},${n(h*.3)} ${n(sd*w*.1)},${n(h*.6)}" stroke="#5a2a1c" stroke-width="2" fill="${s.b}"/>`}

/* ===== 숲그림자 (요정) ===== */
BUILD.elf=(C,g)=>{
  const f=g==='f',h=C.hair,F=C.F,ys=F.chy+(f?70:78),sw=f?120:142,G='#3e6a3a',LT='#6a4426';
  let back='',body='',hair='',front='',collar='';
  // bow slung behind the left shoulder, quiver behind the right
  {const bw2=`M${P(CX-118,70)} C${P(CX-230,220)} ${P(CX-250,560)} ${P(CX-170,840)}`;
   back+=`<path d="M${P(CX-118,70)} L${P(CX-170,840)}" stroke="#efe6cc" stroke-width="1.6" opacity=".8"/><path d="${bw2}" stroke="#1a0c04" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${bw2}" stroke="url(#bowG)" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M${P(CX-126,84)} C${P(CX-220,230)} ${P(CX-236,450)} ${P(CX-222,560)}" stroke="#f0d8a8" stroke-width="2" fill="none" opacity=".6"/><path d="M${P(CX-118,70)} q-6,-30 22,-38" stroke="url(#gold)" stroke-width="6" fill="none" stroke-linecap="round"/>`;}
  back+=`<g>${[0,1,2,3].map(k=>{const x=CX+118+k*14,y=250+k*8-(k%2)*16;return `<path d="M${P(x-20,y+150)} L${P(x,y)}" stroke="#4a2c12" stroke-width="4"/><path d="M${P(x,y)} l-8,-34 l10,10 l6,-14 l2,40 Z" fill="${k%2?'#e8e2d0':'#b83a2a'}" stroke="#1a0c04" stroke-width="1.5"/>`}).join('')}</g>`;
  back+=plate(`M${P(CX+90,330)} L${P(CX+190,280)} L${P(CX+230,360)} L${P(CX+140,420)} Z`,CX+160,{fill:'#5a3418',off:20,line:'#1a0c04',shc:'#1a0a02',extra:`<path d="M${P(CX+96,346)} L${P(CX+196,296)}" stroke="url(#gold)" stroke-width="4"/>`});
  // cloak
  const ck=`M${P(CX-sw+20,ys-14)} C${P(CX-sw-50,ys+150)} ${P(CX-sw-76,ys+420)} ${P(CX-sw-120,GND-120)} L${P(CX+sw+120,GND-120)} C${P(CX+sw+76,ys+420)} ${P(CX+sw+50,ys+150)} ${P(CX+sw-20,ys-14)} Z`;
  back+=plate(ck,CX,{fill:'url(#cloakG)',off:40,bow:24,sh:.35,shc:'#04100a',line:'#06140c',extra:strands([`M${CX-sw-26},${ys+200} Q${CX-sw-70},${ys+700} ${CX-sw-100},${GND-120}`,`M${CX+sw+20},${ys+220} Q${CX+sw+60},${ys+700} ${CX+sw+96},${GND-120}`],'#0a1e12',10,.6)});
  // long hair behind
  if(f)back+=clumps([[CX-60,120,CX-150,640,90,-30],[CX+60,120,CX+156,660,90,30],[CX-40,140,CX-100,760,80,-10],[CX+40,140,CX+110,740,80,10],[CX,140,CX-20,700,80,0]],C,'url(#hairLong)');
  else back+=clumps([[CX-60,120,CX-126,470,80,-20],[CX+60,120,CX+130,470,80,20],[CX-20,140,CX-60,520,70,-6],[CX+20,140,CX+66,516,70,6]],C,'url(#hairLong)');
  body+=legs(C,f,{leg:'url(#legG)',boot:'url(#leatherG)',bootTop:1330,bootX:(x,c,lw,bt)=>[60,140,220].map(t=>`<path d="M${P(x(c-lw*.6),bt+t)} L${P(x(c+lw*.6),bt+t+10)}" stroke="#2a1608" stroke-width="2" opacity=".7"/>`).join('')});
  // tunic
  body+=torso(C,f,sw,ys,'url(#tunicG)',{bottom:HIP+90,flare:16,extra:strands([`M${CX-60},${ys+120} Q${CX-50},${ys+300} ${CX-70},${HIP+80}`,`M${CX+40},${ys+140} Q${CX+50},${ys+300} ${CX+60},${HIP+80}`],'#1a3218',5,.35)});
  // leather bodice with lacing
  const lb=ys+170,lw=f?84:100;
  body+=plate(`M${P(CX-lw,lb)} Q${P(CX,lb+20)} ${P(CX+lw,lb)} L${P(CX+lw-6,lb+150)} Q${P(CX,lb+176)} ${P(CX-lw+6,lb+150)} Z`,CX,{fill:'url(#leatherG)',off:20,shc:'#1a0a02',sh:.4,line:'#1a0c04',extra:Array.from({length:5},(_,k)=>`<path d="M${P(CX-12,lb+30+k*24)} L${P(CX+12,lb+44+k*24)} M${P(CX+12,lb+30+k*24)} L${P(CX-12,lb+44+k*24)}" stroke="#e8d8b0" stroke-width="2.4"/>`).join('')+`<path d="M${P(CX-lw+4,lb+8)} Q${P(CX,lb+28)} ${P(CX+lw-4,lb+8)}" stroke="url(#gold)" stroke-width="3" fill="none"/>`});
  // quiver strap across the chest
  body+=plate(`M${P(CX+sw-30,ys-4)} L${P(CX+sw-4,ys+24)} L${P(CX-lw+10,lb+160)} L${P(CX-lw-18,lb+132)} Z`,CX,{fill:'url(#leatherG)',off:400,line:'#1a0c04'})+`<path d="M${P(CX+sw-26,ys+8)} L${P(CX-lw-6,lb+144)}" stroke="#c8a060" stroke-width="1.5" stroke-dasharray="5 5" opacity=".8"/>`+rivet(CX+20,ys+120,5)+rivet(CX-30,ys+170,5);
  // high leaf collar
  collar+=plate(`M${P(CX-F.nw-6,F.chy+20)} C${P(CX-F.nw-30,F.chy+50)} ${P(CX-70,ys+10)} ${P(CX-100,ys+20)} L${P(CX-20,ys+60)} L${P(CX,ys+90)} L${P(CX+20,ys+60)} L${P(CX+100,ys+20)} C${P(CX+70,ys+10)} ${P(CX+F.nw+30,F.chy+50)} ${P(CX+F.nw+6,F.chy+20)} Q${P(CX,F.chy+60)} ${P(CX-F.nw-6,F.chy+20)} Z`,CX,{fill:'url(#tunicG)',off:6,shc:'#04100a',line:'#06140c',extra:`<path d="M${P(CX-100,ys+20)} L${P(CX-20,ys+60)} L${P(CX,ys+90)} L${P(CX+20,ys+60)} L${P(CX+100,ys+20)}" stroke="url(#gold)" stroke-width="3" fill="none"/>`});
  // leather pauldron of overlapping leaves on the left shoulder
  for(let k=0;k<3;k++){const px=CX-sw+18+k*14,py=ys+8+k*26,r=60-k*8;
    body+=plate(`M${P(px+r*.6,py-r*.5)} C${P(px-r*.2,py-r*.9)} ${P(px-r*1.2,py-r*.2)} ${P(px-r*.9,py+r*.7)} C${P(px-r*.4,py+r*.4)} ${P(px+r*.3,py+r*.1)} ${P(px+r*.6,py-r*.5)} Z`,px,{fill:'url(#leatherG)',off:10,shc:'#1a0a02',line:'#1a0c04',extra:`<path d="M${P(px+r*.5,py-r*.4)} Q${P(px-r*.3,py)} ${P(px-r*.8,py+r*.6)}" stroke="#2a1608" stroke-width="2" fill="none"/>`});}
  body+=arms(C,f,sw,ys,'url(#tunicG)',{bracer:'url(#leatherG)',hands:1});
  front+=`<g transform="translate(${CX-62},${ys+30})"><path d="M0,-16 C12,-10 14,8 0,18 C-14,8 -12,-10 0,-16 Z" fill="url(#gold)" stroke="#3a2408" stroke-width="1.5"/><path d="M0,-12 L0,14" stroke="#7a5418" stroke-width="1.5"/><circle r="5" cy="-2" fill="#3cae7c" stroke="#0c3a22" stroke-width="1"/></g>`;
  // hair
  hair+=skull(C,56,90,f?240:226);
  hair+=clumps([[CX-30,80,CX-104,150,56,-14],[CX+30,80,CX+108,150,56,14],[CX-66,120,CX-98,280,40,-6],[CX+66,120,CX+100,280,40,6]],C);
  // long locks in front of the shoulders
  hair+=clumps(f?[[CX-70,170,CX-110,560,40,-14],[CX+70,170,CX+116,580,40,14],[CX-60,200,CX-84,460,28,-4],[CX+60,200,CX+90,470,28,4]]
                :[[CX-70,170,CX-100,420,38,-10],[CX+70,170,CX+106,430,38,10]],C);
  // centre-parted fringe sweeping aside
  hair+=clumps([[CX-6,84,CX-64,206,44,-18],[CX+6,84,CX+66,208,44,18],[CX-30,90,CX-84,232,34,-10],[CX+30,90,CX+88,234,34,10],[CX-2,90,CX-28,170,26,-8]],C);
  hair+=ring(CX-4,150,74,80,-2.55,-.6,C,8);
  if(f){hair+=`<path d="M${P(CX-74,150)} Q${P(CX,120)} ${P(CX+74,150)}" stroke="url(#gold)" stroke-width="3.4" fill="none"/><g transform="translate(${CX},${130})"><path d="M0,-14 C10,-6 10,8 0,14 C-10,8 -10,-6 0,-14 Z" fill="url(#gold)" stroke="#3a2408" stroke-width="1.2"/><circle r="4.5" fill="#6ae0b8" stroke="#0c3a22" stroke-width="1"/></g>`;}
  C.hairShadow=`M${CX-130},60 L${CX+130},60 L${CX+130},250 L${CX+88},242 L${CX+66},216 L${CX+20},180 L${CX},164 L${CX-20},180 L${CX-64},214 L${CX-84},240 L${CX-130},250 Z`;
  return{back,body,hair,front,collar};
};

/* ===== 별술사 (법사) ===== */
BUILD.mage=(C,g)=>{
  const f=g==='f',h=C.hair,F=C.F,ys=F.chy+(f?70:78),sw=f?118:138;
  let back='',body='',hair='',front='',collar='';
  // long hair behind
  if(f)back+=clumps([[CX-60,130,CX-140,620,80,-24],[CX+60,130,CX+146,640,80,24],[CX-30,150,CX-80,700,70,-8],[CX+30,150,CX+90,690,70,8]],C,'url(#hairLong)');
  else back+=clumps([[CX-60,130,CX-116,390,70,-14],[CX+60,130,CX+120,392,70,14],[CX-20,150,CX-54,420,60,-4],[CX+20,150,CX+58,418,60,4]],C,'url(#hairLong)');
  // staff on the right: the shaft, the crescent head and its star-orb
  const sx=CX+sw+(f?-6:-4);
  back+=`<defs><radialGradient id="orbG" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#cdb8ff"/><stop offset=".75" stop-color="#6a3ad0"/><stop offset="1" stop-color="#2a0e60"/></radialGradient><radialGradient id="orbGlow"><stop offset="0" stop-color="#b89cff" stop-opacity=".9"/><stop offset="1" stop-color="#6a3ad0" stop-opacity="0"/></radialGradient></defs>`;
  back+=''+plate(`M${P(sx-8,170)} L${P(sx+8,170)} L${P(sx+10,GND)} L${P(sx-10,GND)} Z`,sx,{fill:'url(#staffG)',off:0,shc:'#0a0402',line:'#140804'});
  back+=`<circle cx="${sx}" cy="110" r="70" fill="url(#orbGlow)"/>`;
  back+=plate(`M${P(sx-6,180)} C${P(sx-70,170)} ${P(sx-80,60)} ${P(sx-20,30)} C${P(sx-50,70)} ${P(sx-46,150)} ${P(sx,160)} C${P(sx+46,150)} ${P(sx+50,70)} ${P(sx+20,30)} C${P(sx+80,60)} ${P(sx+70,170)} ${P(sx+6,180)} Z`,sx,{fill:'url(#gold)',off:0,sh:.3,shc:'#3a1a04',line:'#3a2408'});
  back+=`<circle cx="${sx}" cy="106" r="24" fill="url(#orbG)" stroke="#2a0e60" stroke-width="2"/><path d="M${P(sx,82)} L${P(sx+4,102)} L${P(sx+22,106)} L${P(sx+4,110)} L${P(sx,130)} L${P(sx-4,110)} L${P(sx-22,106)} L${P(sx-4,102)} Z" fill="#fff" opacity=".85"/>`;
  back+=`<path d="M${P(sx-12,196)} L${P(sx+12,196)} M${P(sx-12,210)} L${P(sx+12,210)}" stroke="url(#gold)" stroke-width="5"/>`;
  // long robe under a mantle
  body+=torso(C,f,sw,ys,'url(#robeG)',{bottom:GND-10,flare:70,shc:'#05020c',line:'#08040e',extra:`<path d="M${P(CX,ys+60)} L${P(CX,GND-10)}" stroke="#08040e" stroke-width="2.4"/><path d="M${P(CX-26,ys+60)} L${P(CX-50,GND-10)} M${P(CX+26,ys+60)} L${P(CX+50,GND-10)}" stroke="url(#goldH)" stroke-width="5"/>`+Array.from({length:14},(_,k)=>`<path d="M${P(CX-20,ys+120+k*80)} l8,-10 l8,10 l-8,10 Z M${P(CX+4,ys+120+k*80)} l8,-10 l8,10 l-8,10 Z" fill="url(#gold)" opacity=".7"/>`).join('')});
  const cuff=(sd,ax,y,aw)=>plate(`M${P(ax-aw*.75,y-60)} C${P(ax-aw*.9,y-10)} ${P(ax-aw*1.1,y+40)} ${P(ax-aw*1.2,y+60)} L${P(ax+aw*1.2,y+60)} C${P(ax+aw*1.1,y+40)} ${P(ax+aw*.9,y-10)} ${P(ax+aw*.75,y-60)} Z`,ax,{fill:'url(#robeG)',off:sd>0?4:14,shc:'#05020c',line:'#08040e',extra:`<path d="M${P(ax-aw*1.2,y+56)} L${P(ax+aw*1.2,y+56)}" stroke="url(#gold)" stroke-width="7"/>`});
  body+=arms(C,f,sw,ys,'url(#robeG)',{shc:'#05020c',line:'#08040e',len:f?330:350,cuff,hands:1});
  // sash
  body+=plate(`M${P(CX-(f?86:104),ys+260)} Q${P(CX,ys+280)} ${P(CX+(f?86:104),ys+260)} L${P(CX+(f?88:106),ys+300)} Q${P(CX,ys+320)} ${P(CX-(f?88:106),ys+300)} Z`,CX,{fill:'#1a1030',off:30,line:'#08040e',extra:`<path d="M${P(CX-(f?88:106),ys+266)} Q${P(CX,ys+286)} ${P(CX+(f?88:106),ys+266)}" stroke="url(#goldH)" stroke-width="3" fill="none"/>`});
  // mantle over the shoulders, gold-edged, closed by a star gem
  const mt=`M${P(CX-F.nw-10,F.chy+26)} C${P(CX-sw+20,ys-34)} ${P(CX-sw-34,ys-4)} ${P(CX-sw-30,ys+90)} C${P(CX-sw-28,ys+130)} ${P(CX-sw-20,ys+160)} ${P(CX-sw-14,ys+180)} L${P(CX-sw+30,ys+160)} L${P(CX-sw+60,ys+186)} L${P(CX-60,ys+160)} L${P(CX,ys+200)} L${P(CX+60,ys+160)} L${P(CX+sw-60,ys+186)} L${P(CX+sw-30,ys+160)} L${P(CX+sw+14,ys+180)} C${P(CX+sw+20,ys+160)} ${P(CX+sw+28,ys+130)} ${P(CX+sw+30,ys+90)} C${P(CX+sw+34,ys-4)} ${P(CX+sw-20,ys-34)} ${P(CX+F.nw+10,F.chy+26)} Z`;
  const hem=`M${P(CX-sw-14,ys+180)} L${P(CX-sw+30,ys+160)} L${P(CX-sw+60,ys+186)} L${P(CX-60,ys+160)} L${P(CX,ys+200)} L${P(CX+60,ys+160)} L${P(CX+sw-60,ys+186)} L${P(CX+sw-30,ys+160)} L${P(CX+sw+14,ys+180)}`;
  collar+=plate(mt,CX,{fill:'url(#mantleG)',off:30,bow:-20,shc:'#05020c',line:'#08040e',extra:`<path d="${hem}" stroke="url(#gold)" stroke-width="6" fill="none" stroke-linejoin="round"/><path d="M${P(CX-sw-6,ys+170)} L${P(CX-sw+30,ys+152)} L${P(CX-sw+60,ys+176)} L${P(CX-60,ys+150)} L${P(CX,ys+188)} L${P(CX+60,ys+150)} L${P(CX+sw-60,ys+176)} L${P(CX+sw-30,ys+152)} L${P(CX+sw+6,ys+170)}" stroke="#d8b060" stroke-width="1.4" stroke-dasharray="2 5" fill="none" opacity=".8"/>`+strands([`M${CX-sw+10},${ys} Q${CX-sw-10},${ys+80} ${CX-sw+10},${ys+150}`,`M${CX+sw-30},${ys+10} Q${CX+sw-10},${ys+90} ${CX+sw-20},${ys+150}`],'#4a3a7a',4,.5)});
  // standing collar framing the neck
  collar+=plate(`M${P(CX-F.nw-16,F.chy-30)} L${P(CX-F.nw-4,F.chy+50)} Q${P(CX,F.chy+70)} ${P(CX+F.nw+4,F.chy+50)} L${P(CX+F.nw+16,F.chy-30)} C${P(CX+F.nw+40,F.chy+10)} ${P(CX+F.nw+50,F.chy+60)} ${P(CX+F.nw+30,F.chy+80)} Q${P(CX,F.chy+100)} ${P(CX-F.nw-30,F.chy+80)} C${P(CX-F.nw-50,F.chy+60)} ${P(CX-F.nw-40,F.chy+10)} ${P(CX-F.nw-16,F.chy-30)} Z`,CX,{fill:'url(#mantleG)',off:4,shc:'#05020c',line:'#08040e',extra:`<path d="M${P(CX-F.nw-16,F.chy-30)} C${P(CX-F.nw-40,F.chy+10)} ${P(CX-F.nw-50,F.chy+60)} ${P(CX-F.nw-30,F.chy+80)} M${P(CX+F.nw+16,F.chy-30)} C${P(CX+F.nw+40,F.chy+10)} ${P(CX+F.nw+50,F.chy+60)} ${P(CX+F.nw+30,F.chy+80)}" stroke="url(#gold)" stroke-width="4" fill="none"/>`});
  collar+=`<g transform="translate(${CX},${ys+120})"><path d="M0,-22 L6,-6 L22,0 L6,6 L0,22 L-6,6 L-22,0 L-6,-6 Z" fill="url(#gold)" stroke="#3a2408" stroke-width="1.5"/><circle r="8" fill="url(#orbG)" stroke="#2a0e60" stroke-width="1"/></g>`;
  // wide sleeves; the right hand grips the staff at the hip
  // hair
  hair+=skull(C,56,90,f?236:222);
  hair+=clumps([[CX-30,80,CX-104,150,56,-14],[CX+30,80,CX+108,146,56,14],[CX-66,120,CX-98,270,40,-6],[CX+66,120,CX+100,270,40,6]],C);
  hair+=clumps(f?[[CX-66,170,CX-104,520,34,-12],[CX+68,170,CX+108,500,34,12]]:[[CX-66,170,CX-94,380,32,-8],[CX+68,170,CX+98,372,32,8]],C);
  // a long side-swept fringe
  hair+=clumps([[CX+40,84,CX-50,190,56,-24],[CX+60,90,CX+10,176,40,-14],[CX-40,92,CX-82,216,36,-8],[CX+66,96,CX+90,226,34,8],[CX+80,100,CX+96,250,26,4]],C);
  hair+=ring(CX-4,150,74,80,-2.55,-.6,C,8);
  if(f)hair+=`<g transform="translate(${CX+70},${96}) rotate(20)"><path d="M0,-18 L5,-5 L18,0 L5,5 L0,18 L-5,5 L-18,0 L-5,-5 Z" fill="url(#gold)" stroke="#3a2408" stroke-width="1.2"/><circle r="5" fill="url(#orbG)"/></g>`;
  else hair+=`<path d="M${P(CX-76,140)} Q${P(CX,112)} ${P(CX+76,140)}" stroke="url(#gold)" stroke-width="3" fill="none" opacity=".9"/><g transform="translate(${CX},${118})"><path d="M0,-10 L4,0 L0,10 L-4,0 Z" fill="url(#orbG)" stroke="#3a2408" stroke-width="1"/></g>`;
  C.hairShadow=`M${CX-130},60 L${CX+130},60 L${CX+130},240 L${CX+90},236 L${CX+64},200 L${CX+20},186 L${CX-40},200 L${CX-84},226 L${CX-130},250 Z`;
  return{back,body,hair,front,collar};
};

/* ===== 견습 모험가 ===== */
BUILD.squire=(C,g)=>{
  const f=g==='f',h=C.hair,F=C.F,ys=F.chy+(f?70:78),sw=f?120:144;
  let back='',body='',hair='',front='',collar='';
  // short travel cape
  back+=plate(`M${P(CX-sw+20,ys-10)} C${P(CX-sw-40,ys+120)} ${P(CX-sw-60,ys+300)} ${P(CX-sw-60,ys+420)} L${P(CX+sw+60,ys+420)} C${P(CX+sw+60,ys+300)} ${P(CX+sw+40,ys+120)} ${P(CX+sw-20,ys-10)} Z`,CX,{fill:'url(#capeB)',off:40,shc:'#100802',line:'#140a04'});
  if(f)back+=clumps([[CX-50,140,CX-110,380,70,-14],[CX+50,140,CX+110,380,70,14]],C,'url(#hairLong)');
  // quilted gambeson
  const quilt=Array.from({length:8},(_,k)=>`<path d="M${P(CX-140+k*40,ys)} Q${P(CX-140+k*40+(k-3.5)*3,ys+300)} ${P(CX-150+k*42,HIP+60)}" stroke="#7a5a36" stroke-width="2" stroke-dasharray="7 5" opacity=".7" fill="none"/>`).join('')+Array.from({length:7},(_,k)=>`<path d="M${CX-160},${ys+80+k*90} Q${CX},${ys+96+k*90} ${CX+160},${ys+80+k*90}" stroke="#8a6a40" stroke-width="1.6" opacity=".5" fill="none"/>`).join('');
  body+=legs(C,f,{leg:'url(#trouG)',boot:'url(#leatherG)',bootTop:1400});
  body+=torso(C,f,sw,ys,'url(#gambG)',{bottom:HIP+60,flare:10,shc:'#2a1a08',line:'#1a0e04',extra:quilt});
  body+=arms(C,f,sw,ys,'url(#gambG)',{shc:'#2a1a08',line:'#1a0e04',bracer:'url(#leatherG)',hands:1});
  body+=`<path d="M${P(CX-4,ys+20)} L${P(CX-4,HIP+60)}" stroke="#3a240e" stroke-width="2.4"/>`+Array.from({length:6},(_,k)=>`<circle cx="${CX+6}" cy="${ys+60+k*60}" r="5" fill="#5a3a1a" stroke="#1a0e04" stroke-width="1.4"/>`).join('');
  // belt with a pouch and the practice sword at the hip
  const by=ys+280;
  body+=plate(`M${P(CX-(f?92:112),by)} Q${P(CX,by+18)} ${P(CX+(f?92:112),by)} L${P(CX+(f?94:114),by+30)} Q${P(CX,by+48)} ${P(CX-(f?94:114),by+30)} Z`,CX,{fill:'url(#leatherG)',off:30,shc:'#1a0a02',line:'#1a0c04'})+`<rect x="${CX-14}" y="${by+8}" width="28" height="26" rx="3" fill="none" stroke="url(#gold)" stroke-width="4.4"/>`;
  front+=plate(`M${P(CX+60,by+24)} L${P(CX+100,by+20)} L${P(CX+104,by+80)} Q${P(CX+82,by+92)} ${P(CX+62,by+80)} Z`,CX+82,{fill:'url(#leatherG)',off:6,shc:'#1a0a02',line:'#1a0c04'});
  front+=`<g transform="translate(${CX-90},${by-40}) rotate(-24)"><rect x="-6" y="0" width="12" height="70" rx="3" fill="#6a4426" stroke="#1a0c04" stroke-width="2"/><rect x="-36" y="68" width="72" height="12" rx="4" fill="#8a6a44" stroke="#1a0c04" stroke-width="2"/><circle cy="-6" r="10" fill="#8a6a44" stroke="#1a0c04" stroke-width="2"/><path d="M-9,80 L-9,300 L0,320 L9,300 L9,80 Z" fill="#b08858" stroke="#1a0c04" stroke-width="2"/></g>`;
  // leather shoulder guard on the left
  body+=plate(`M${P(CX-sw-20,ys+70)} C${P(CX-sw-24,ys-20)} ${P(CX-sw+70,ys-34)} ${P(CX-sw+90,ys+10)} C${P(CX-sw+60,ys+20)} ${P(CX-sw+10,ys+40)} ${P(CX-sw-20,ys+70)} Z`,CX-sw+30,{fill:'url(#leatherG)',off:30,shc:'#1a0a02',line:'#1a0c04',extra:`<path d="M${P(CX-sw-10,ys+50)} C${P(CX-sw+20,ys+20)} ${P(CX-sw+50,ys+10)} ${P(CX-sw+80,ys+6)}" stroke="#2a1608" stroke-width="2" fill="none"/>`})+rivet(CX-sw+20,ys+14,4)+rivet(CX-sw+56,ys+2,4);
  // scarf
  collar+=plate(`M${P(CX-F.nw-14,F.chy+20)} Q${P(CX,F.chy+44)} ${P(CX+F.nw+14,F.chy+20)} C${P(CX+F.nw+40,F.chy+50)} ${P(CX+F.nw+40,ys+20)} ${P(CX+40,ys+40)} Q${P(CX,ys+56)} ${P(CX-40,ys+40)} C${P(CX-F.nw-40,ys+20)} ${P(CX-F.nw-40,F.chy+50)} ${P(CX-F.nw-14,F.chy+20)} Z`,CX,{fill:'url(#scarfG)',off:10,shc:'#200404',line:'#1a0404',extra:`<path d="M${P(CX-F.nw-20,F.chy+50)} Q${P(CX,F.chy+80)} ${P(CX+F.nw+20,F.chy+50)}" stroke="#3a0808" stroke-width="3" fill="none" opacity=".6"/>`});
  collar+=plate(`M${P(CX+20,ys+30)} C${P(CX+40,ys+80)} ${P(CX+30,ys+140)} ${P(CX+44,ys+190)} L${P(CX+14,ys+186)} C${P(CX+6,ys+130)} ${P(CX+10,ys+80)} ${P(CX-4,ys+40)} Z`,CX+20,{fill:'url(#scarfG)',off:6,shc:'#200404',line:'#1a0404'});
  // hair
  if(!f){
    hair+=skull(C,58,90,214);
    hair+=clumps([[CX-20,100,CX-104,120,56,-16],[CX+20,100,CX+108,116,56,16],[CX-10,96,CX-66,60,46,-10],[CX+10,96,CX+60,58,46,10],[CX-64,116,CX-94,226,38,-6],[CX+64,116,CX+96,230,38,6]],C);
    hair+=clumps([[CX-10,90,CX-50,196,44,-10],[CX+20,90,CX+20,196,44,4],[CX+46,96,CX+72,204,38,10],[CX-40,96,CX-78,194,36,-10],[CX+66,104,CX+94,214,30,8]],C);
    hair+=ring(CX-6,150,76,80,-2.5,-.8,C,7);
    C.hairShadow=`M${CX-130},60 L${CX+130},60 L${CX+130},224 L${CX+94},222 L${CX+72},212 L${CX+20},204 L${CX-50},204 L${CX-78},202 L${CX-130},230 Z`;
  }else{
    hair+=skull(C,56,90,236);
    hair+=clumps([[CX-30,80,CX-104,150,56,-14],[CX+30,80,CX+108,150,56,14],[CX-66,120,CX-98,270,40,-6],[CX+66,120,CX+100,270,40,6]],C);
    // side braid over the left shoulder
    for(let k=0;k<7;k++){const y=ys-40+k*42,x=CX-96+k*2;hair+=`<ellipse cx="${x}" cy="${y}" rx="${24-k*1.4}" ry="26" fill="url(#hairG)" stroke="${h.d}" stroke-width="2"/><path d="M${P(x-16+k,y-12)} Q${P(x,y+6)} ${P(x+16-k,y-12)}" stroke="${h.d}" stroke-width="2" fill="none" opacity=".7"/>`}
    hair+=`<rect x="${CX-112}" y="${ys+250}" width="30" height="12" rx="4" fill="#b83a2a" stroke="#1a0404" stroke-width="1.5"/>`+clumps([[CX-96,ys+262,CX-110,ys+330,26,-4],[CX-90,ys+262,CX-80,ys+326,22,4]],C);
    hair+=clumps([[CX-70,150,CX-96,ys-40,40,-6]],C);
    hair+=clumps([[CX-6,86,CX-56,200,46,-14],[CX+20,88,CX+40,196,42,6],[CX+50,94,CX+82,214,36,10],[CX-36,96,CX-80,214,34,-8],[CX+70,110,CX+96,240,28,6]],C);
    hair+=ring(CX-4,150,74,80,-2.55,-.6,C,8);
    C.hairShadow=`M${CX-130},60 L${CX+130},60 L${CX+130},240 L${CX+82},224 L${CX+40},206 L${CX-56},210 L${CX-80},224 L${CX-130},250 Z`;
  }
  return{back,body,hair,front,collar};
};
})();
