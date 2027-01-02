/* 손맛 온라인 · 풀밭에 선 발 (COVER, b700). The grass a figure stands in: a few painted tufts at fixed places in the world, in the ground's own colour,
   drawn over its feet. One small sheet a kind of grass, made once; a figure costs about four small copies. ?cover=0 or ?harm=0 turns it off */
(function(){'use strict';
if(!window.HRM||/[?&]cover=0\b/.test(location.search))return;
const NAME={0:'grass',6:'dry',7:'dark'},K={},GX=7,GY=3.4,CW=16,CH=11,NV=6;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const H=(a,b)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
/* blades: wide at the foot, bent, pointed; darker behind, a lit side in front */
function sheet(m,k){const c=mk(Math.ceil(CW*k)*NV,Math.ceil(CH*k)),g=c.getContext('2d'),w=Math.ceil(CW*k);
  const col=t=>`rgb(${m.map((v,i)=>Math.min(255,v*t+(t>1?[5,5,0][i]:0))|0)})`,bl=(x,h,b,l,f)=>{g.fillStyle=f;g.beginPath();g.moveTo(x,CH-.3);g.quadraticCurveTo(x-b*.62+l*.2,CH-h*.45,x+l,CH-h);g.quadraticCurveTo(x+b*.68+l*.3,CH-h*.4,x,CH-.3);g.fill()};
  for(let v=0;v<NV;v++){g.setTransform(k,0,0,k,v*w,0);const n=4+v%3,r=j=>H(v*31+7,j*17+3);for(const back of[1,0])for(let i=0;i<n;i++){const u=n>1?i/(n-1)*2-1:0,h=(back?5.2:6.8)*(1-.32*Math.abs(u))*(.8+.4*r(i+back*9)),x=CW/2+u*3.6+(back?1:0),l=u*2.4+(r(i+40)-.5)*1.6,b=1.9+r(i+60)*.7;
    bl(x,h,b,l,col(back?.72:.9));if(!back)bl(x-.2,h*.94,b*.55,l,col(1.1+.1*r(i+80)))}}
  return{c,w,h:c.height}}
/* wx,wy: the foot in world pixels, r: half its width, kind: the tile's ground, k0: screen px to a world px, low: a body without legs, chunk(..): the baked ground there */
window.COVER=(ctx,wx,wy,r,kind,k0,low,chunk,wood=0,u,v,noise,region)=>{if(!NAME[kind]||ctx.canvas.id!='cv')return;// Local lighting follows the same noise field as the ground. Fixed palette sheets
  // avoid sampling whichever village or distant field happened to load first.
  let S=K[kind];
  if(region){
    const level=window.RELIEF.light(noise,u,v,region),band=Math.min(4,Math.floor(level*5)),key='land'+region.id+'_'+band;
    S=K[key]||(K[key]=sheet(region.leaf.map((a,i)=>a*(.64+.092*band)+region.shade[i]*.12),2.5));
    wood=region.key==='thorn'?.94:kind===6?.91:.82
  }else if(wood>0){
    const t=window.RELIEF.sunbreak(noise,u,v),band=Math.min(4,Math.floor(5*t)),key='wood'+band;
    S=K[key]||(K[key]=sheet([41+band*15,68+band*12,49+band*4],2.5))
  }
  if(!S){const t=chunk&&chunk(wx-48,wy-24,wx+48,wy+24);if(!t)return;const n=mk(24,12),g=n.getContext('2d',{willReadFrequently:true});g.drawImage(t.c,t.x,t.y,96*t.s,48*t.s,0,0,24,12);const d=g.getImageData(0,0,24,12).data,m=[0,0,0];for(let i=0;i<d.length;i+=4)for(let j=0;j<3;j++)m[j]+=d[i+j]/288;S=K[kind]=sheet(m,Math.min(4,Math.max(1,k0)))}
  const rx=Math.min(r,34),st=rx>20?2:1,gx=GX*st,y0=low?.6:-2.6,y1=low?3.6:2.4,z=(low?.72:1)*(1-.46*wood),a0=ctx.globalAlpha;
  for(let j=Math.floor((wy+y0)/GY);j<=(wy+y1)/GY;j++)for(let i=Math.floor((wx-rx)/gx);i<=(wx+rx)/gx;i++){const q=H(i,j);if(q<.24)continue;const x=(i+.15+.7*H(i+91,j))*gx-wx,y=(j+.2+.6*H(i,j+57))*GY-wy;
    /* tufts come and go softly at the edge of the feet */const e=Math.min(1,(1-Math.abs(x)/rx)*3.2,(y-y0+.4)*1.6,(y1+.4-y)*1.6);if(e<=.05)continue;
    ctx.globalAlpha=a0*e*(1-.27*wood);const v=(q*997|0)%NV;ctx.drawImage(S.c,v*S.w,0,S.w,S.h,x-CW/2*z,y-CH*z+.3+.35*wood,CW*z,CH*z)}
  ctx.globalAlpha=a0};
})();
