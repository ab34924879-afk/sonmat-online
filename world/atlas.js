/* 손맛 온라인 · 작은 그림을 큰 한 장에 모아 그리기 (ATLAS). The pictures are the same; only where the graphics card reads them from changes.
   Measured on a Galaxy S21+ (Mali-G78, Chrome drawing through Vulkan), 600 small pictures a frame: from one canvas 16.7 ms, from 80 canvases in turn 50 ms. A Galaxy A16 took 11.1 ms
   both ways. A fight draws grass, shadow, body, grass over the feet, next monster ...: about 350 changes of canvas a frame, so the S21+ ran at 25 to 38 fps at any resolution.
   Finished pictures that never change again are copied once into a big canvas and drawn from there. New ones are copied at the start of a frame, all together, because a canvas
   that is changed after it was drawn from has to be duplicated by the browser. Until a picture is in, and whenever there is no room, it is drawn from its own canvas as before.
   Only for pictures that are finished: a caller must not paint on one afterwards. Phones only. ?atlas=0 = the way before, ?atlas=1 = on a PC too */
(function(){'use strict';
const q=(/[?&]atlas=([01])\b/.exec(location.search)||[])[1],PHONE=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent),ON=q?q==='1':PHONE;
const S=2048,PAGES=2,MAXW=1600,MAXH=420,PER=24,AREA=12e5,OLD=2500,SMALL=4e4;
let at=new WeakMap(),want=new Map(),pages=[],now=0,last=0,full=-1e9,wiped=-1e9;const st={hit:0,miss:0,put:0,wipe:0};
function page(){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.globalCompositeOperation='copy';pages.push({c,g,sh:[],y:0,L:[]})}
/* shelves: rows of about the same height */
function room(p,w,h){let b=null;for(const s of p.sh)if(s.h>=h&&s.x+w<=S&&s.h<=h*1.35+4&&(!b||s.h<b.h))b=s;if(!b&&p.y+h<=S)p.sh.push(b={y:p.y,h:Math.min(S-p.y,h+3>>2<<2),x:0}),p.y+=b.h;if(!b)return null;const r=[b.x,b.y];b.x+=w;return r}
/* k: the page it has to go on, or -1. Round each picture its own border pixels are laid once more: drawn between screen pixels a picture is mixed with what lies beside it, and alone on a canvas that is its own border */
function put(c,w,h,k){let i=-1,r;for(let j=0;j<pages.length;j++)if((k<0||j===k)&&(r=room(pages[j],w+2,h+2))){i=j;break}if(i<0)return false;
  const p=pages[i],g=p.g,x=r[0]+1,y=r[1]+1;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){g.save();g.beginPath();g.rect(a<0?x-1:a?x+w:x,b<0?y-1:b?y+h:y,a?1:w,b?1:h);g.clip();g.drawImage(c,x+a,y+b);g.restore()}
  let E=at.get(c);if(!E)at.set(c,E=[null,null]);const e=E[i]={c:p.c,x,y,a:(w+2)*(h+2),t:now};p.L.push([E,e]);st.put++;return true}
/* no room: most of a page is usually pictures no longer drawn (another direction, another resolution), so it starts over and what is still drawn comes back in the next frames. Only when the pictures
   in use really fill it is a second page opened. At most once in 4 s, so nothing is copied round and round; what does not fit is drawn the old way */
function more(){if(!pages.length){page();return true}const U=pages.map(p=>p.L.reduce((a,q)=>a+(now-q[1].t<OLD?q[1].a:0),0)/(S*S)),i=U.length>1&&U[1]<U[0]?1:0;
  if(U[i]>.5&&pages.length<PAGES){page();return true}if(now-wiped<4000||U[i]>.7)return false;const b=pages[i];wiped=now;st.wipe++;for(const[E]of b.L)E[i]=null;b.L=[];b.sh=[];b.y=0;return true}
window.ATLAS={on:ON,st,pages,tick(){if(!ON)return;now=performance.now();if(!want.size)return;if(now-full<1000){want.clear();return}let n=0,a=0;for(const[c,k]of want){want.delete(c);const w=c.width,h=c.height;if(!w||!h)continue;
    if(!put(c,w,h,k)){if(k>=0)continue;if(!more()||!put(c,w,h,-1)){full=now;want.clear();break}}a+=w*h;if(++n>=PER||a>AREA)break}}};
/* drawImage with all nine numbers. Only for the game's own canvas, and only where the browser draws without half-size copies ('low'): those would mix neighbours. Canvases only: an <img> shrunk below half is drawn from a half-size copy.
   A small picture (grass, shadow) used next to pictures of the other page is kept on both */
window.atlDraw=!ON?(x,c,sx,sy,sw,sh,dx,dy,dw,dh)=>x.drawImage(c,sx,sy,sw,sh,dx,dy,dw,dh):(x,c,sx,sy,sw,sh,dx,dy,dw,dh)=>{
  if(x.canvas.id==='cv'&&(x.imageSmoothingQuality==='low'||!x.imageSmoothingEnabled)){const E=at.get(c);let e=E&&E[last];if(E&&!e&&(e=E[1-last])){if(pages.length>1&&e.a<SMALL&&!want.has(c))want.set(c,last);else if(e.a>=SMALL)last=1-last}
    if(e){e.t=now;st.hit++;x.drawImage(e.c,e.x+sx,e.y+sy,sw,sh,dx,dy,dw,dh);return}
    st.miss++;const w=c.width,h=c.height;if(w<=MAXW&&h<=MAXH)want.set(c,-1)}
  x.drawImage(c,sx,sy,sw,sh,dx,dy,dw,dh)};
/* the whole picture */
window.atlAll=(x,c,dx,dy,dw,dh)=>atlDraw(x,c,0,0,c.width,c.height,dx,dy,dw,dh);
})();
