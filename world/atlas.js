/* 손맛 온라인 · 작은 그림을 큰 한 장에 모아 그리기 (ATLAS). The pictures are the same; only where the graphics card reads them from changes.
   Measured on a Galaxy S21+ (Mali-G78, Chrome drawing through Vulkan), 600 small pictures a frame: from one canvas 16.7 ms, from 80 canvases in turn 50 ms. A Galaxy A16 took 11.1 ms
   both ways. A fight draws grass, shadow, body, grass over the feet, next monster ...: about 350 changes of canvas a frame, so the S21+ ran at 25 to 38 fps at any resolution.
   Finished pictures that never change again are copied once into a big canvas and drawn from there. New ones are copied at the start of a frame, all together, because a canvas
   that is changed after it was drawn from has to be duplicated by the browser. Until a picture is in, and whenever there is no room, it is drawn from its own canvas as before.
   Only for pictures that are finished: a caller must not paint on one afterwards. On only where it was measured to help: a phone whose
   graphics chip is a Mali-G78. On an A16 (Mali-G57) 40 monsters for 3 min stopped over 0.1 s 8 to 21 times with it and 5 to 6 without. ?atlas=0 = the way before, ?atlas=1 = on everywhere */
(function(){'use strict';
const q=(/[?&]atlas=([01])\b/.exec(location.search)||[])[1],PHONE=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
/* the chip's name, asked once for each browser version because making a WebGL context takes a moment */
function chip(){const K='sonmat_gpu',U=navigator.userAgent;try{const o=JSON.parse(localStorage.getItem(K));if(o&&o.u===U)return o.g}catch(e){}
  let g='';try{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('webgl'),e=x&&x.getExtension('WEBGL_debug_renderer_info');g=String(e?x.getParameter(e.UNMASKED_RENDERER_WEBGL):x?x.getParameter(x.RENDERER):'');const l=x&&x.getExtension('WEBGL_lose_context');if(l)l.loseContext()}catch(e){}
  if(g)try{localStorage.setItem(K,JSON.stringify({u:U,g}))}catch(e){}return g}
const ON=q?q!=='0':PHONE&&/Mali-G78\b/.test(chip());
const S=2048,PAGES=2,MAXW=1600,MAXH=420,PER=40,AREA=16e5,GAP=150,OLD=2500,SMALL=4e4;
let at=new WeakMap(),want=new Map(),pages=[],now=0,last=0,full=-1e9,wiped=-1e9,batch=-1e9;const st={hit:0,miss:0,put:0,wipe:0,shelf:0,batch:0,ms:0};
function page(){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.imageSmoothingEnabled=false;pages.push({c,g,sh:[],y:0,L:[]})}
/* shelves: rows of about the same height */
function room(p,w,h){let b=null;for(const s of p.sh)if(s.h>=h&&s.x+w<=S&&s.h<=h*1.35+4&&(!b||s.h<b.h))b=s;if(!b&&p.y+h<=S)p.sh.push(b={y:p.y,h:Math.min(S-p.y,h+3>>2<<2),x:0}),p.y+=b.h;if(!b)return null;const r=[b.x,b.y,b];b.x+=w;return r}
/* k: the page it has to go on, or -1. edge: round a picture drawn whole its own border pixels are laid once more: drawn between screen pixels a picture is mixed with what lies beside it, and alone on a canvas that is its own border */
function put(c,w,h,k,edge){let i=-1,r;for(let j=0;j<pages.length;j++)if((k<0||j===k)&&(r=room(pages[j],w+2,h+2))){i=j;break}if(i<0)return false;
  /* plain copies onto empty ground, no clip and no 'copy' mode: with those the browser went over the whole page for each of the nine pieces, and the S21+ stood still for seconds */
  const g=pages[i].g,p=pages[i],x=r[0]+1,y=r[1]+1;g.drawImage(c,x,y);if(edge){g.drawImage(c,0,0,w,1,x,y-1,w,1);g.drawImage(c,0,h-1,w,1,x,y+h,w,1);g.drawImage(c,0,0,1,h,x-1,y,1,h);g.drawImage(c,w-1,0,1,h,x+w,y,1,h);
    g.drawImage(c,0,0,1,1,x-1,y-1,1,1);g.drawImage(c,w-1,0,1,1,x+w,y-1,1,1);g.drawImage(c,0,h-1,1,1,x-1,y+h,1,1);g.drawImage(c,w-1,h-1,1,1,x+w,y+h,1,1)}
  let E=at.get(c);if(!E)at.set(c,E=[null,null]);const e=E[i]={c:p.c,x,y,a:(w+2)*(h+2),t:now};p.L.push([E,e]);(r[2].L||(r[2].L=[])).push([E,e]);st.put++;return true}
/* no room: one shelf whose pictures have not been drawn for a while (another direction, another resolution) is emptied and used again, the rest of the page stays. If there is none, a second page is
   opened. Only when both are full of pictures in use does a page start over, at most once in 30 s; what does not fit is drawn the old way.
   (The second trial emptied a whole page each time, 9 times a minute on the S21+, and everything on the screen had to be copied in again.) */
function more(w,h){if(!pages.length){page();return true}let b=null,bp,bt=now-OLD;
  for(const p of pages)for(const s of p.sh){if(s.h<h+2||s.h>h*1.8+8||!s.L)continue;let t=0;for(const q of s.L)if(q[1].t>t)t=q[1].t;if(t<bt){bt=t;b=s;bp=p}}
  if(b){const i=pages.indexOf(bp);for(const q of b.L)if(q[0][i]===q[1])q[0][i]=null;bp.L=bp.L.filter(q=>q[1].y<b.y||q[1].y>=b.y+b.h);b.L=[];b.x=0;bp.g.clearRect(0,b.y,S,b.h);st.shelf++;return true}
  if(pages.length<PAGES){page();return true}if(now-wiped<30000)return false;
  const U=pages.map(p=>p.L.reduce((a,q)=>a+(now-q[1].t<OLD?q[1].a:0),0)/(S*S)),i=U[1]<U[0]?1:0;if(U[i]>.7)return false;
  b=pages[i];wiped=now;st.wipe++;for(const[E]of b.L)E[i]=null;b.L=[];b.sh=[];b.y=0;b.g.clearRect(0,0,S,S);return true}
/* the pages are made before play, not in the first fight */
if(ON)setTimeout(()=>{while(pages.length<PAGES){page();pages[pages.length-1].g.clearRect(0,0,1,1)}},1500);
window.ATLAS={on:ON,st,pages,tick(){if(!ON)return;now=performance.now();if(!want.size||now-batch<GAP)return;/* together, not one a frame: each time a page is changed the browser may duplicate it */batch=now;if(now-full<1000){want.clear();return}let n=0,a=0;for(const[c,q]of want){const k=q[0];want.delete(c);const w=c.width,h=c.height;if(!w||!h)continue;
    if(!put(c,w,h,k,q[1])){if(k>=0)continue;if(!more(w,h)||!put(c,w,h,-1,q[1])){full=now;want.clear();break}}a+=w*h;if(++n>=PER||a>AREA)break}st.batch++;st.ms+=performance.now()-now}};
/* drawImage with all nine numbers. Only for the game's own canvas, and only where the browser draws without half-size copies ('low'): those would mix neighbours. Canvases only: an <img> shrunk below half is drawn from a half-size copy.
   A small picture (grass, shadow) used next to pictures of the other page is kept on both */
window.atlDraw=!ON?(x,c,sx,sy,sw,sh,dx,dy,dw,dh)=>x.drawImage(c,sx,sy,sw,sh,dx,dy,dw,dh):(x,c,sx,sy,sw,sh,dx,dy,dw,dh,ed)=>{
  if(x.canvas.id==='cv'&&(x.imageSmoothingQuality==='low'||!x.imageSmoothingEnabled)){const E=at.get(c);let e=E&&E[last];if(E&&!e&&(e=E[1-last])){if(pages.length>1&&e.a<SMALL&&!want.has(c))want.set(c,[last,ed]);else if(e.a>=SMALL)last=1-last}
    if(e){e.t=now;st.hit++;x.drawImage(e.c,e.x+sx,e.y+sy,sw,sh,dx,dy,dw,dh);return}
    st.miss++;const w=c.width,h=c.height;if(w<=MAXW&&h<=MAXH)want.set(c,[-1,ed])}
  x.drawImage(c,sx,sy,sw,sh,dx,dy,dw,dh)};
/* the whole picture */
window.atlAll=(x,c,dx,dy,dw,dh)=>atlDraw(x,c,0,0,c.width,c.height,dx,dy,dw,dh,1);
})();
