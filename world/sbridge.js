/* 손맛 온라인 · 거미 숲 돌다리 (SBRIDGE): small mossy stone arch footbridges over the long western reach of the 큰 강.
   One painting (art/field/sbridge.webp, made by tools/sbridge_guide.py + tools/build_sbridge.py) used at every spot in AT.
   The bridge runs along +y (tile axis j). s = tiles from its middle along y, t = tiles from its middle along x.
   The deck is a low arch: z(x,y) is how many px a figure standing there is lifted (iso() adds it, so bodies, bars, names and hits agree).
   The parapets are solid; they are painted again in thin slices, sorted by depth, so whoever is behind one is covered by it.
   Off: ?sbridge=0 (the river as it was). */
(function(){'use strict';
const L=9.6,IN=1.12,OUT=1.42,/* the solid part reaches a little past the stone, so a figure (.52 wide) can never straddle it */OS=1.67,ZH=18,ZW=-5,AT=/[?&]sbridge=0\b/.test(location.search)?[]:[[90.5,387.3],[146.5,373.4]],M=window.SBRIDGE_META;
let im=null;if(M&&AT.length){const g=new Image();g.decoding='async';g.onload=()=>{im=g};g.src='art/field/sbridge.webp?v=1'}
/* the bridge whose box (with a margin) holds the point */
const at=(x,y,m)=>{for(const b of AT)if(Math.abs(y-b[1])<L/2+m&&Math.abs(x-b[0])<OUT+m)return b;return null};
const lift=(x,y)=>{if(y<360||y>400||x>150||Number.isInteger(x)&&Number.isInteger(y))return 0;const b=at(x,y,0);if(!b)return 0;const u=2*(y-b[1])/L;return ZH*(1-u*u)};
/* -1 = not ours, 0 = open deck, 1 = parapet */
const solid=(x,y)=>{if(y<360||y>400||x>150)return-1;const b=at(x,y,OS-OUT);if(!b||Math.abs(y-b[1])>=L/2)return-1;return Math.abs(x-b[0])<IN?0:1};
/* the hero walked into the end of a parapet while heading across: the sideways step toward the middle of the path (0 = not our case) */
const steer=(x,y,dx,dy)=>{const b=at(x,y,.6);if(!b)return 0;const s=y-b[1],t=x-b[0];if(Math.abs(s)<L/2-.1||dy*s>=0||Math.abs(dy)<Math.abs(dx)||Math.abs(t)>OS+.28)return 0;return-Math.sign(t)*Math.min(Math.abs(t),Math.hypot(dx,dy)*.8)};
/* build(E): open the water under the deck, tread a short dirt path at both ends, take away what stands in the way */
function build({N,T,O,WATER,DIRT,STONE}){for(const[cx,cy]of AT){const ci=Math.floor(cx);
  for(let i=ci-1;i<=ci+1;i++)for(let j=Math.floor(cy-L/2);j<=cy+L/2;j++){const q=j*N+i;O[q]=T[q]==WATER?27:0}
  for(const d of[-1,1])for(let k=0;k<4;k++){const j=Math.floor(cy+d*(3.9+k));for(let i=ci-1;i<=ci+1;i++){const q=j*N+i;if(T[q]==WATER)continue;O[q]=0;if(k<3||i==ci)T[q]=DIRT}}
  /* trees and trunks right at the mouth of the path */
  for(const d of[-1,1])for(let k=0;k<4;k++)for(let a=-3;a<=3;a++){const q=Math.floor(cy+d*(3.9+k))*N+ci+a;if(T[q]!=WATER&&O[q]!=13&&O[q]!=14&&O[q]!=5)O[q]=0}}}
/* under everything: the shade on the water, then the whole bridge */
function draw(c,iso,W,H){if(!im)return;for(const[cx,cy]of AT){const[X,Y]=iso(Math.floor(cx),Math.floor(cy)),fx=cx-Math.floor(cx),fy=cy-Math.floor(cy),X0=X+(fx-fy)*32,Y0=Y+(fx+fy)*16;
  if(X0+230<0||X0-230>W||Y0+150<0||Y0-150>H)continue;const P=(t,s,z)=>[X0+(t-s)*32,Y0+(t+s)*16-z];
  c.save();for(const[o,a]of[[0,.36],[.1,.07],[.2,.07],[.3,.07],[.4,.06],[.5,.06],[.6,.05],[.7,.04]]){c.fillStyle=`rgba(3,14,20,${a})`;c.beginPath();[P(-OUT,-3.7,ZW),P(OUT+o,-3.7,ZW),P(OUT+o,3.6,ZW),P(-OUT,3.6,ZW)].forEach((p,k)=>c[k?'lineTo':'moveTo'](p[0],p[1]));c.fill()}c.restore();
  const m=M.cells[0];c.drawImage(im,m[0],m[1],m[2],m[3],X0+m[4],Y0+m[5],m[2]/M.S,m[3]/M.S)}}
/* parapet slices for the depth-sorted list */
function push(list,iso,W,H){if(!im)return;for(const[cx,cy]of AT){const[X,Y]=iso(Math.floor(cx),Math.floor(cy)),fx=cx-Math.floor(cx),fy=cy-Math.floor(cy),X0=X+(fx-fy)*32,Y0=Y+(fx+fy)*16;
  if(X0+230<0||X0-230>W||Y0+150<0||Y0-150>H)continue;
  for(let k=1;k<M.cells.length;k++){const m=M.cells[k],x=X0+m[4],y=Y0+m[5],w=m[2]/M.S,h=m[3]/M.S;if(x>W||x+w<0||y>H||y+h<0)continue;
    list.push({d:cx+cy+m[7]+(m[6]>0?IN+.25:-(IN+OUT)/2),k:9,f:c=>c.drawImage(im,m[0],m[1],m[2],m[3],x,y,w,h)})}}}
window.SBRIDGE={AT,z:lift,solid,mayTile:(i,j)=>!(i>150||j>400||j+1<360),steer,on:(x,y)=>!!at(x,y,.3),build,draw,push};
})();
