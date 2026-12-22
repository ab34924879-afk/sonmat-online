/* 손맛 온라인 · 새 그림 없이 선명하게 (CLARITY). No new art: it only changes how the pictures we already have are shown.
   1) ground: the ground is baked at the scale the screen shows it (gFit in index.html) and the camera stops on whole screen pixels
      (CLARITY.cam), so the ground is copied 1:1 instead of being stretched a little on every frame.
   2) props: painted trees, buildings and props get a light edge-preserving clarity pass on a copy, once, in memory (CLARITY.art).
      The files in art/ are never changed.
   3) grounding: buildings and trees cast a shadow away from the light (upper left) and sit on a darker contact line, painted
      into the ground once (CLARITY.shade), so there is no per-frame cost.
   ?clarity=0 brings back the old look; ?clarity=g / a / s (any mix) turns on only ground / art / shadow for a comparison. */
(function(){'use strict';
const m=/[?&]clarity=([a-z0-9]*)/.exec(location.search),v=m?m[1]:'gas';
const C=window.CLARITY={ground:v.includes('g'),artOn:v.includes('a'),shadeOn:v.includes('s')};

/* the camera stops on whole screen pixels */
C.cam=(x,k,o)=>C.ground?Math.round((x+o)*k)/k-o:x;

/* ground photo textures hold 3 to 7 times more pixels than the ground shows, and were picked out point by point, which turned the detail into
   sparkling grit. Shrink each once (high quality) to about 1.5x what is shown. px = how many canvas pixels one texture tile covers */
C.tex=(cv,px)=>{if(!C.ground)return cv;const n=Math.max(64,Math.round(px*1.5/16)*16);if(n>=cv.width*.8)return cv;const M=cv.mini||(cv.mini={});if(M[n])return M[n];
  let s=cv,w=cv.width;while(w>n){const q=Math.max(n,Math.ceil(w/2)),c=document.createElement('canvas');c.width=c.height=q;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(s,0,0,q,q);s=c;w=q}return M[n]=s};

/* clarity on a copy: each pixel moves away from the average of its four neighbours, limited to +-LIM so no bright or dark halo can form.
   Alpha is untouched, and see-through neighbours do not count, so the outline of the picture stays exactly where it was */
const AMT=.55,LIM=16;
function crisp(src){const w=src.width,h=src.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0);
  const im=g.getImageData(0,0,w,h),d=im.data,s=new Uint8ClampedArray(d),R=w*4;
  for(let y=1;y<h-1;y++)for(let x=1,k=(y*w+1)*4;x<w-1;x++,k+=4){if(s[k+3]<250||s[k-1]<250||s[k+7]<250||s[k-R+3]<250||s[k+R+3]<250)continue;
    /* one step for all three channels (from brightness), so colours do not shift */
    const l=s[k]*.3+s[k+1]*.59+s[k+2]*.11;let a=0;for(const q of[k-4,k+4,k-R,k+R])a+=s[q]*.3+s[q+1]*.59+s[q+2]*.11;
    let e=(l-a/4)*AMT;e=e>LIM?LIM:e<-LIM?-LIM:e;d[k]=s[k]+e;d[k+1]=s[k+1]+e;d[k+2]=s[k+2]+e}
  g.putImageData(im,0,0);
  /* a plain canvas (not the read-back one), so the browser can keep it on the graphics card */
  const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(c,0,0);c.width=0;return o}
C.crisp=src=>C.artOn&&src&&src.width*src.height<9e5?crisp(src):src;

/* shadows. E: the ground painter's canvas and map. Every shape comes from its own tile only, so neighbouring chunks meet without a seam */
C.shade=function(g,E){if(!C.shadeOn)return false;const{O,N,HW,HH,OX,i0,i1,j0,j1,open}=E,has=(i,j)=>open.some(b=>i>=b.i&&i<b.i+3&&j>=b.j&&j<b.j+3),at=(i,j)=>i>=0&&j>=0&&i<N&&j<N?O[j*N+i]:0;
  const A0=Math.max(0,i0-4),A1=Math.min(N,i1+4),B0=Math.max(0,j0-4),B1=Math.min(N,j1+4);
  const bl=[],tr=[];for(let j=B0;j<B1;j++)for(let i=A0;i<A1;i++){const o=O[j*N+i];if((o==9||o==10)&&!has(i,j))bl.push([i,j]);else if(o==1||o==35)tr.push([i,j,o])}
  /* buildings: the footprint swept along the light, all tiles in one path so overlaps do not darken; three lengths give a soft end */
  if(bl.length){for(const[L,a]of[[46,.13],[36,.14],[24,.15]]){const dx=L,dy=L*.24;g.fillStyle='rgba(14,12,26,'+a+')';g.beginPath();
      for(const[i,j]of bl){const X=(i-j)*HW+OX,Y=(i+j)*HH;
        g.moveTo(X,Y);g.lineTo(X+dx,Y+dy);g.lineTo(X+HW+dx,Y+HH+dy);g.lineTo(X+dx,Y+2*HH+dy);g.lineTo(X,Y+2*HH);g.lineTo(X-HW,Y+HH);g.closePath()}
      g.fill('nonzero')}
    /* contact line along the two front walls */
    for(const[w,a]of[[13,.12],[7,.17],[3,.24]]){g.strokeStyle='rgba(12,9,16,'+a+')';g.lineWidth=w;g.lineCap='round';g.beginPath();
      for(const[i,j]of bl){const X=(i-j)*HW+OX,Y=(i+j)*HH,f=q=>q==9||q==10;
        if(!f(at(i+1,j))){g.moveTo(X+HW,Y+HH);g.lineTo(X,Y+2*HH)}if(!f(at(i,j+1))){g.moveTo(X,Y+2*HH);g.lineTo(X-HW,Y+HH)}}
      g.stroke()}g.lineCap='butt'}
  /* trees: a long soft crown shadow to the lower right and a dark spot at the root */
  for(const[i,j,o]of tr){const X=(i-j)*HW+OX,Y=(i+j)*HH+HH,k=o==1?1:.8;
    const blob=(x,y,rx,ry,a)=>{g.save();g.translate(x,y);g.rotate(.2);g.scale(1,ry/rx);const q=g.createRadialGradient(0,0,0,0,0,rx);q.addColorStop(0,'rgba(12,14,22,'+a+')');q.addColorStop(.55,'rgba(12,14,22,'+a*.72+')');q.addColorStop(1,'rgba(12,14,22,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,rx,0,6.283);g.fill();g.restore()};
    blob(X+24*k,Y+6*k,46*k,17*k,.34);blob(X+2,Y+1,13*k,5*k,.5)}
  return true};
})();
