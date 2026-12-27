// B659 art trial. Rendering only. No simulation state or shared random stream.
window.Crypt659=(()=>{
  const enabled=new URLSearchParams(location.search).get('crypt')!=='0';
  const img=new Image();
  let atlas,stone;
  img.onload=()=>{
    const a=document.createElement('canvas');a.width=img.width;a.height=img.height;
    const c=a.getContext('2d');c.drawImage(img,0,0);
    // Tint the opaque source once so overlapping rows cannot double-darken a seam.
    c.fillStyle='rgba(23,32,52,.22)';c.fillRect(0,0,a.width,a.height);
    c.fillStyle='rgba(3,9,16,.465)';c.fillRect(0,0,a.width,a.height);
    c.fillStyle='rgba(70,66,56,.20)';c.fillRect(0,0,a.width,a.height);
    // Restore some slate colour while keeping the floor a shade darker.
    c.fillStyle='rgba(5,6,10,.075)';c.fillRect(0,0,a.width,a.height);
    stone=bedrock();
    atlas=a;
  };
  if(enabled)img.src='art/crypt659/slate.webp?v=65902';
  const ready=()=>!!atlas;
  const hash=(i,j)=>{let h=Math.imul(i+31,73856093)^Math.imul(j+92,19349663);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296};
  // World-anchored fractured rock. Wrap each stroke across the texture boundary.
  function bedrock(){
    const a=document.createElement('canvas');a.width=1024;a.height=512;
    const c=a.getContext('2d');
    c.fillStyle='#101018';c.fillRect(0,0,1024,512);
    for(let n=0;n<170;n++){
      const f=k=>hash(n+19,k),x=f(0)*1024,y=f(1)*512,w=29+95*f(2),h=9+27*f(3);
      const p=new Path2D();p.moveTo(0,0);p.lineTo(w*.17,-h*.6);
      p.lineTo(w*.38,-h*.64);p.lineTo(w*.54,-h);
      p.lineTo(w*.85,-h*f(5));p.lineTo(w,-h*.2);p.lineTo(w*.6,h*.24);
      p.lineTo(w*.32,h*.1);p.closePath();
      for(const dx of [0,-1024])for(const dy of [-512,0,512]){
        if(x+dx+w<0||y+dy-h>512||y+dy+h<0)continue;
        c.save();c.translate(x+dx,y+dy);
        // A short broken crest dissolves into the surrounding bed. No edge lights.
        const wash=c.createLinearGradient(0,-h,0,h*.2);
        wash.addColorStop(0,f(4)<.5?'#09091385':'#6664661b');
        wash.addColorStop(.68,'#0b0c151c');wash.addColorStop(1,'#10101800');
        c.fillStyle=wash;c.fill(p);c.restore();
      }
    }
    return a;
  }
  // Joint centres measured on the existing 768px slate atlas, one set per course.
  const joints=[[124,248,414,568,702],[36,197,302,495,617],[152,389,555,733],
    [65,233,471,662],[163,390,597,715],[62,268],[36,192,363,504,675],
    [116,295],[57,203,402,584],[124,357],[26,247,447,630],[183,306,463,584,722]];
  const fronds=[
    [0,2,1,4,3,6,2,3,1,0],[0,1,4,2,5,3,2,4,1,0],
    [0,3,2,6,4,3,1,2,1,0],[0,1,3,1,2,4,6,2,3,0]
  ];
  function moss(g,i,j,OX,HW,HH,base){
    const seam=[0,57,126,190,253,318,382,446,508,571,638,701,768];
    const row=Math.floor((j+.5)*12/11),k=row%12,y0=11*Math.floor(row/12);
    const seed=hash(j,i),turn=hash(i-4,j+5),scale=.48+.48*hash(j+7,i);
    let u=i+.5,v=y0+11*seam[k]/768;
    const along=turn<.36;
    if(!along&&!base){
      const local=u%11;
      let best=2,du=0;
      for(const a of joints[k]){
        const d=a*11/768-local;
        if(Math.abs(d)<best){du=d;best=Math.abs(d)}
      }
      if(best>.55)return;
      u+=du;
      if(turn<.74)v+=11*(seam[k+1]-seam[k])*.5/768;
    }
    if(base){u=i+.64;v=j+.52}
    g.save();g.translate(OX+(u-v)*HW,(u+v)*HH);
    g.transform(1,HH/HW,-1,HH/HW,0,0);
    if(!along)g.rotate(Math.PI/2);
    g.scale(scale,scale);
    if(base)g.rotate(seed*2.8);
    if(turn>.74||base){
      g.translate(6,0);tuft(g,i,j,seed,.62);
      g.translate(-6,6);g.rotate(Math.PI/2);tuft(g,j,i,1-seed,.53);
    }else tuft(g,i,j,seed,1);
    g.restore();
  }
  function tuft(g,i,j,seed,size){
    const shape=fronds[Math.min(3,Math.floor(seed*4))];
    g.save();g.scale(size,size);
    for(let n=0;n<3;n++){
      const w=2.5+seed*2.1-n*.59;
      g.beginPath();
      for(let k=0;k<10;k++)g.lineTo((k-4.5)*w,shape[k]*(.51+1.04*hash(i+k,j))*(1-.24*n)-n*.55);
      for(let k=9;k>=0;k--)g.lineTo((k-4.5)*w,-shape[9-k]*(.32+.78*hash(j-k,i))*(1-.25*n)-n*.6);
      g.closePath();g.fillStyle=['#171f19a0','#404931a0','#76784a78'][n];g.fill();
    }
    for(let m=0;m<7;m++){
      const a=hash(i+m,j+7)*31-14,b=hash(i,j+m+4)*13-6;
      g.fillStyle=m%2?'#7680516b':'#324130ac';
      g.beginPath();g.moveTo(a,b);g.lineTo(a+2,b-2);
      g.lineTo(a+5,b-1);g.lineTo(a+2,b+1);g.fill();
    }
    g.restore();
  }
  function area({D,T,O,DUN,N,HW,HH,OX,CAVE,RUIN,start,GS}){
    const {i0,i1,j0,j1,bx,by}=D;
    const here=(i,j)=>j>=start&&j<N&&i>=0&&i<N&&DUN[j*N+i];
    const floor=(i,j)=>here(i,j)&&T[j*N+i]!==CAVE;
    const rock=(i,j)=>here(i,j)&&T[j*N+i]===CAVE;
    const visible=(x,y)=>x>=bx-HW-3&&x<bx+D.c.width/GS+HW+3&&y>=by-2*HH-12&&y<by+D.c.height/GS+30;
    function* pave(g){
      const pat=g.createPattern(atlas,'repeat'),u=HW*11/atlas.width,v=HH*11/atlas.height;
      pat.setTransform(new DOMMatrix([u,v,-u,v,OX,0]));
      // A B2-only cache can cut through the outer map edge; that space is solid rock.
      g.fillStyle=g.createPattern(stone,'repeat');
      for(let y=0;y<D.c.height/GS;y+=96){
        g.fillRect(bx,by+y,D.c.width/GS,97);yield 1;
      }
      const rows=[],edges=[],chips=[],shadows=[];
      // Only visible diamonds. Use world neighbours even at a cache boundary.
      for(let j=j0;j<j1;j++){
        const row=[];
        for(let i=i0;i<i1;i++){
          const x=OX+(i-j)*HW,y=(i+j)*HH;
          if(x<bx-122||x>bx+D.c.width/GS+122||y<by-98||y>by+D.c.height/GS+70)continue;
          if(!here(i,j)||rock(i,j))continue;
          if(visible(x,y))row.push([x,y]);
          if([2,3,21].includes(O[j*N+i]))shadows.push([x+7,y+HH+3]);
          let near=false;
          for(const s of [-1,1])for(const d of [-1,1]){
            const a=i+(s===d?d:0),b=j+(s===d?0:d);
            if(!rock(a,b))continue;
            near=true;
            // Metal belongs only on uninterrupted cliff lips. Never put it on a tooth.
            const safe=(a,b)=>rock(a,b)&&!floor(a+1,b)&&!floor(a,b+1)&&floor(a-(s===1?1:0),b-(s===1?0:1));
            const adj=k=>safe(a+(s===1?0:k),b+(s===1?k:0));
            const metal=d>0&&adj(0)&&(adj(-1)||adj(1));
            edges.push([x,y,s,d,metal,s===1?j:i,i,j]);
          }
          if(near||[2,3,21].includes(O[j*N+i])||T[j*N+i]===RUIN)chips.push([x,y+HH,i,j,near||O[j*N+i]===21]);
        }
        if(row.length)rows.push(row);
        if((j-j0)%10===9)yield 1;
      }
      const diamond=(x,y)=>{g.moveTo(x,y-.72);g.lineTo(x+HW+1.44,y+HH);g.lineTo(x,y+2*HH+.72);g.lineTo(x-HW-1.44,y+HH);g.closePath()};
      g.save();
      g.fillStyle=pat;
      for(const row of rows)for(let a=0;a<row.length;a+=6){
        g.beginPath();for(const [x,y] of row.slice(a,a+6))diamond(x,y);g.fill();
        yield 1;
      }
      // Sparse warm rubble near graves and small islands of moss on existing ruins.
      for(let k=0;k<chips.length;k++){
        const [x,y,i,j,near]=chips[k],h=hash(i+9,j);
        const base=[2,3,21].includes(O[j*N+i]);
        if(base?hash(i,j)<.17:T[j*N+i]===RUIN&&hash(i>>1,j)<.28&&hash(i,j)>.38)
          moss(g,i,j,OX,HW,HH,base);
        if(near&&h<.21)for(let m=0;m<4;m++){
          const a=x+hash(i+m,j)*16-8,b=y+hash(j-m,i)*7-3;
          g.fillStyle='#121417';g.fillRect(a,b,3,1.9);g.fillStyle=m===0&&h<.07?'#958873':'#655f58';g.fillRect(a,b-.7,m===0?4:2,1.25);
        }
        if(k%14===13)yield 1;
      }
      yield 1;
      const shadow=g.createLinearGradient(0,0,0,15);
      shadow.addColorStop(0,'#03060bd9');shadow.addColorStop(.38,'#06091458');shadow.addColorStop(1,'#06091400');
      // Draw the cut face below the front of the floor, then the rim and inlay.
      for(let k=0;k<edges.length;k++){
        const [x,y,s,d,metal,idx,i,j]=edges[k];
        g.save();g.translate(x,y+HH+d*HH);g.transform(s,-d*HH/HW,0,-d,0,0);
        if(d<0){g.fillStyle=shadow;g.fillRect(0,0,HW,15)}
        else{
          // Quiet the exposed end below a turn without changing its footprint.
          const next=n=>s>0?floor(i,j+n)&&rock(i+1,j+n):floor(i+n,j)&&rock(i+n,j+1);
          const stub=!metal&&!next(-1)&&!next(1);
          g.fillStyle='#070911';g.fillRect(0,-9,HW,9);
          g.fillStyle=stub?'#1d1d26':s>0?'#383642':'#272738';g.fillRect(.5,-6,HW-1,6);
          g.fillStyle=stub?'#34333b':'#625e60';g.fillRect(.5,-1.5,HW-1,2);
          if(metal){
            g.fillStyle='#11121a';g.fillRect(0,1,HW,4);
            g.fillStyle='#ab8c58';g.fillRect(0,2.4,HW,1.3);
            if(idx%4===2){
              g.fillStyle='#29232a';g.beginPath();g.moveTo(HW/2-6,3);g.lineTo(HW/2,-1);g.lineTo(HW/2+6,3);g.lineTo(HW/2,7);g.closePath();g.fill();
              g.strokeStyle='#b49259';g.lineWidth=1;g.stroke();g.fillStyle='#cba965';g.fillRect(HW/2-1,2,2,2);
            }
          }
        }
        g.restore();if(k%14===13)yield 1;
      }
      yield 1;
      // A return lies behind the following face. Detect adjoining teeth in world
      // coordinates, including outside this chunk. Draw the broken ridge as a
      // continuous mass on the rock side, then seat intact masonry against it.
      const turn=(i,j,s)=>floor(i,j)&&floor(i+1,j+1)&&
        (s>0?rock(i+1,j)&&rock(i,j-1):rock(i,j+1)&&rock(i-1,j));
      function ridge(i,j,s){
        if(!turn(i,j,s))return false;
        for(const [a,b] of [[1,1],[2,1],[1,2]])
          if(turn(i+a,j+b,s)||turn(i-a,j-b,s))return true;
        return false;
      }
      let nRock=0;
      for(const [x,y,s,d,metal,,i,j] of edges){
        if(d<0||metal||!turn(i,j,s))continue;
        g.save();
        if(ridge(i,j,s)){
          // Restrict rubble to real rock cells, including at chunk seams.
          g.beginPath();
          for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++){
            if(!rock(i+u,j+v))continue;
            const a=x+(u-v)*HW,b=y+(u+v)*HH;
            g.moveTo(a,b);g.lineTo(a+HW,b+HH);g.lineTo(a,b+2*HH);
            g.lineTo(a-HW,b+HH);g.closePath();
          }
          g.clip();
          g.translate(x,y);g.scale(s,1);
          // Clip to the outside of the two edges. No stone on the walk surface.
          g.beginPath();g.moveTo(0,-34);g.lineTo(87,-34);g.lineTo(87,61);
          g.lineTo(32,48);g.lineTo(0,32);g.lineTo(32,16);g.lineTo(0,0);g.clip();
          const slab=(pts,color)=>{g.fillStyle=color;g.beginPath();
            for(const p of pts)g.lineTo(...p);g.closePath();g.fill()};
          const f=hash(i,j),w=48+f*17;
          slab([[0,-10],[w-8,-15],[w,4],[w-5,19],[w+6,32],[w-8,50],[7,42],[0,24]],'#1b1b23');
          for(let m=0;m<7;m++){
            const h=hash(i+m*13,j),k=hash(j-m,i+7);
            g.save();g.translate(9+20*h,-9+8*m);g.rotate((hash(m-i,j+7)-.5)*.72);
            g.scale(.54+.75*k,.43+.78*h);
            const a=8+9*k;
            slab([[-4,6],[a,-6],[26,-3],[32,7],[20,17],[3,14]],'#16161c');
            slab([[-4,5],[a,-7],[26,-4],[20,3],[5,8]],h>.56?'#484547':'#35343a');
            slab([[-4,5],[5,8],[20,3],[16,12],[5,14]],s>0?'#302f35':'#3a383b');
            slab([[20,3],[26,-4],[31,6],[16,12]],'#24232a');
            slab([[-3,5],[a,-7],[a+2,-6]],'#625e54');
            slab([[3,4],[a,-6],[a+5,-3],[a-2,-3]],'#917e612a');
            for(let z=0;z<10;z++){
              const t=hash(i+z,m+j);
              g.fillStyle=z%3?'#120f1560':'#bbaa8937';
              g.fillRect(6+17*t,-2+hash(m-z,j+i)*11,1.1+t,.85);
            }
            g.restore();
          }
        }else{
          g.translate(x,y+2*HH);g.transform(s,-HH/HW,0,-1,0,0);
          g.fillStyle='#18181f';g.fillRect(0,0,HW,21);
          for(let r=0;r<2;r++){
            const mid=r?9:22,z=1+6.5*r;
            g.fillStyle=s>0?'#2c2b32':'#39383b';
            g.fillRect(0,z,mid-.6,5.9);g.fillRect(mid+.5,z,HW-mid-.5,5.9);
          }
          g.fillStyle='#48474e';g.fillRect(0,14,HW,6);
          g.fillStyle='#857d6f';g.fillRect(0,15,HW,1.45);
        }
        g.restore();if(++nRock%3===0)yield 1;
      }
      yield 1;
      let faces=0;
      // Vertical faces come last. The cap recedes six world pixels into the rock.
      for(let k=0;k<edges.length;k++){
        const [x,y,s,d,,idx,i,j]=edges[k];if(d>0)continue;
        if(ridge(i,j,s)&&ridge(i-1,j-1,s))continue;
        g.save();g.translate(x,y);g.transform(s,HH/HW,0,-1,0,0);
        const band=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
        // Local x increases with i on the right face, with j on the left.
        const t=s>0?i:j,line=s>0?j:i;
        const joined=n=>s>0?floor(i+n,j)&&rock(i+n,j-1):floor(i,j+n)&&rock(i-1,j+n);
        const short=!joined(-1)&&!joined(1);
        const startTurn=rock(i-1,j)&&rock(i,j-1);
        const endTurn=s>0?floor(i+1,j-1)&&rock(i,j-1):floor(i-1,j+1)&&rock(i-1,j);
        const lo=(joined(-1)||startTurn)?-.55:0,hi=HW+((joined(1)||endTurn) ? .55 : 0),lit=s<0;
        band(lo,0,hi-lo,21,'#161823');
        for(let r=0;r<2;r++){
          const z=1+r*6.5,pitch=43,base=t*HW+21*r+line%17;
          for(let q=Math.floor((base+lo)/pitch);q*pitch<base+hi;q++){
            const left=q*pitch-base,a=Math.max(lo,left+1),b=Math.min(hi,left+pitch);
            if(b<=a)continue;
            const f=hash(q+17*r,line),tone=f<.18?0:f<.6?1:2;
            band(a,z,b-a,5.9,(lit?['#595652','#4e5360','#575e6a']:['#383332','#2c2e39','#373946'])[tone]);
            band(a,z+4.8,b-a,1.1,lit?'#747779':'#50505a');
            const nick=left+4+f*31;
            if(nick>=0&&nick<HW-2)band(nick,z+2,2,1,'#171a244d');
          }
        }
        if(short)band(0,0,HW,14,'#17182142');
        band(lo,13.7,hi-lo,1.6,lit?'#726759':'#564b43');
        band(lo,15.3,hi-lo,5.7,short?'#50515a':'#5a5c63');
        band(lo,15.3,hi-lo,1.4,short?'#807e73':'#a09a87');
        band(lo,19.6,hi-lo,1.4,'#393d48');
        if(!short){
          const h=hash(i+817,j+s),a=5+hash(i,j)*19;
          if(h<.115){
            g.beginPath();g.moveTo(a-2,15.1);g.lineTo(a+2,15.1);
            g.lineTo(a+.6,17.7);g.closePath();g.fillStyle='#34343f';g.fill();
            g.strokeStyle='#23242eaa';g.lineWidth=.85;
            g.beginPath();g.moveTo(a,15.4);g.lineTo(a-1,12);g.lineTo(a+1,10);g.lineTo(a,8);g.stroke();
          }else if(h<.18){
            band(a,6,3.6,1.8,'#242630');band(a+1,5,2,.9,'#696860');
          }else if(h<.57)band(a,16.7,3,.8,'#777571');
        }
        if(!joined(-1)&&!startTurn)band(0,0,.8,14,'#181a25');
        if(!joined(1)&&!endTurn)band(HW-.8,0,.8,14,'#181a25');
        g.restore();if(++faces%7===0)yield 1;
      }
      yield 1;
      for(const [x,y] of shadows){
        const shade=g.createRadialGradient(x,y,0,x,y,17);
        shade.addColorStop(0,'rgba(0,0,0,.48)');shade.addColorStop(1,'rgba(0,0,0,0)');
        g.fillStyle=shade;g.beginPath();g.ellipse(x,y,17,7,0,0,6.284);g.fill();
      }
      g.restore();yield 1;
    }
    return {pave};
  }
  return {area,ready,enabled};
})();
