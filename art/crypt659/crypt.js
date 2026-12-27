// B659 art trial. Rendering only. No simulation state or shared random stream.
window.Crypt659=(()=>{
  const enabled=new URLSearchParams(location.search).get('crypt')!=='0';
  const img=new Image();
  let atlas,stone,halo;
  img.onload=()=>{
    const a=document.createElement('canvas');a.width=img.width;a.height=img.height;
    const c=a.getContext('2d');c.drawImage(img,0,0);
    // Tint the opaque source once so overlapping rows cannot double-darken a seam.
    c.fillStyle='rgba(23,32,52,.22)';c.fillRect(0,0,a.width,a.height);
    c.fillStyle='rgba(3,9,16,.465)';c.fillRect(0,0,a.width,a.height);
    c.fillStyle='rgba(70,66,56,.20)';c.fillRect(0,0,a.width,a.height);
    // Restore some slate colour while keeping the floor a shade darker.
    c.fillStyle='rgba(5,6,10,.024)';c.fillRect(0,0,a.width,a.height);
    stone=bedrock();
    halo=document.createElement('canvas');halo.width=192;halo.height=106;
    const h=halo.getContext('2d');h.scale(1,53/96);
    const light=h.createRadialGradient(96,96,0,96,96,96);
    light.addColorStop(0,'#53617e24');light.addColorStop(1,'#53617e00');
    h.fillStyle=light;h.fillRect(0,0,192,192);
    atlas=a;
  };
  if(enabled)img.src='art/crypt659/slate.webp?v=65902';
  const ready=()=>!!atlas;
  const hash=(i,j)=>{let h=Math.imul(i+31,73856093)^Math.imul(j+92,19349663);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296};
  // World-anchored fractured rock. Wrap each stroke across the texture boundary.
  function bedrock(){
    const a=document.createElement('canvas');a.width=1024;a.height=512;
    const c=a.getContext('2d');
    c.fillStyle='#0d0e15';c.fillRect(0,0,1024,512);
    for(let n=0;n<170;n++){
      const f=k=>hash(n+19,k),x=f(0)*1024,y=f(1)*512,w=29+95*f(2),h=9+27*f(3);
      const p=new Path2D();p.moveTo(0,0);p.lineTo(w*.17,-h*.6);
      p.lineTo(w*.38,-h*.64);p.lineTo(w*.54,-h);
      p.lineTo(w*.85,-h*f(5));p.lineTo(w,-h*.2);p.lineTo(w*.6,h*.24);
      p.lineTo(w*.32,h*.1);p.closePath();
      for(const dx of [0,-1024])for(const dy of [-512,0,512]){
        if(x+dx+w<0||y+dy-h>512||y+dy+h<0)continue;
        c.save();c.translate(x+dx,y+dy);
        c.fillStyle=f(4)<.5?'#01030936':'#59647a0f';c.fill(p);
        c.strokeStyle='#02061332';c.lineWidth=1;c.stroke(p);c.restore();
      }
    }
    return a;
  }
  // Four torn brush silhouettes, growing along the actual horizontal slate joints.
  const fronds=[
    [0,2,1,4,3,6,2,3,1,0],[0,1,4,2,5,3,2,4,1,0],
    [0,3,2,6,4,3,1,2,1,0],[0,1,3,1,2,4,6,2,3,0]
  ];
  function moss(g,i,j,OX,HW,HH){
    const seam=[0,57,126,190,253,318,382,446,508,571,638,701];
    const r=Math.round((j+.5)*12/11),v=11*(Math.floor(r/12)+seam[r%12]/768);
    const u=i+.5,seed=hash(j,i),shape=fronds[Math.floor(seed*4)];
    g.save();g.translate(OX+(u-v)*HW,(u+v)*HH);g.transform(1,HH/HW,-1,HH/HW,0,0);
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
          if(near||O[j*N+i]===21||T[j*N+i]===RUIN)chips.push([x,y+HH,i,j,near||O[j*N+i]===21]);
        }
        if(row.length)rows.push(row);
        if((j-j0)%10===9)yield 1;
      }
      const diamond=(x,y)=>{g.moveTo(x,y-.72);g.lineTo(x+HW+1.44,y+HH);g.lineTo(x,y+2*HH+.72);g.lineTo(x-HW-1.44,y+HH);g.closePath()};
      g.save();
      // Smooth overlapping falloff from the lip instead of distance bands per cell.
      for(let k=0;k<edges.length;k++){
        const [x,y,s,d]=edges[k],a=x+s*HW*.55,b=y+HH+d*HH*.58;
        g.drawImage(halo,a-96,b-53);
        if(k%6===5)yield 1;
      }
      yield 1;
      g.fillStyle=pat;
      for(const row of rows)for(let a=0;a<row.length;a+=6){
        g.beginPath();for(const [x,y] of row.slice(a,a+6))diamond(x,y);g.fill();
        yield 1;
      }
      // Sparse warm rubble near graves and small islands of moss on existing ruins.
      for(let k=0;k<chips.length;k++){
        const [x,y,i,j,near]=chips[k],h=hash(i+9,j);
        if(T[j*N+i]===RUIN&&hash(i>>1,j)<.31&&hash(i,j)>.32)moss(g,i,j,OX,HW,HH);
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
        const [x,y,s,d,metal,idx]=edges[k];
        g.save();g.translate(x,y+HH+d*HH);g.transform(s,-d*HH/HW,0,-d,0,0);
        if(d<0){g.fillStyle=shadow;g.fillRect(0,0,HW,15)}
        else{
          g.fillStyle='#070911';g.fillRect(0,-9,HW,9);
          g.fillStyle=s>0?'#383642':'#272738';g.fillRect(.5,-6,HW-1,6);
          g.fillStyle='#625e60';g.fillRect(.5,-1.5,HW-1,2);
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
      let faces=0;
      // Vertical faces come last. The cap recedes six world pixels into the rock.
      for(let k=0;k<edges.length;k++){
        const [x,y,s,d,,idx,i,j]=edges[k];if(d>0)continue;
        g.save();g.translate(x,y);g.transform(s,HH/HW,0,-1,0,0);
        const band=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
        // Local x increases with i on the right face, with j on the left.
        const t=s>0?i:j,line=s>0?j:i;
        const joined=n=>s>0?floor(i+n,j)&&rock(i+n,j-1):floor(i,j+n)&&rock(i-1,j+n);
        const lo=joined(-1)?-.55:0,hi=HW+(joined(1) ? .55 : 0),lit=s<0;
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
        band(lo,13.7,hi-lo,1.6,lit?'#726759':'#564b43');
        band(lo,15.3,hi-lo,5.7,'#5a5c63');
        band(lo,15.3,hi-lo,1.4,'#a09a87');
        band(lo,19.6,hi-lo,1.4,'#393d48');
        band(2+hash(i,j)*18,16.7,4,1,'#777571');
        if(!joined(-1))band(0,0,.8,14,'#181a25');
        if(!joined(1))band(HW-.8,0,.8,14,'#181a25');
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
