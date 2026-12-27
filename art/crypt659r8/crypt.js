// B659 art trial. Rendering only. No simulation state or shared random stream.
window.Crypt659=(()=>{
  const enabled=new URLSearchParams(location.search).get('crypt')!=='0';
  const img=new Image();
  const first=enabled&&new URLSearchParams(location.search).get('b1')==='1';
  let atlas,stone,earth;
  let pending=2;
  function finish(){
    if(--pending || img.naturalWidth===0 || !img.width)return;

    const a=document.createElement('canvas');a.width=img.width;a.height=img.height;
    const c=a.getContext('2d');c.drawImage(img,0,0);
    // Tint the opaque source once so overlapping rows cannot double-darken a seam.
    c.fillStyle='rgba(21,29,46,.15)';c.fillRect(0,0,a.width,a.height);
    c.fillStyle='rgba(4,9,19,.28)';c.fillRect(0,0,a.width,a.height);
    c.fillStyle='rgba(46,48,65,.09)';c.fillRect(0,0,a.width,a.height);
    // Restore some slate colour while keeping the floor a shade darker.
    c.fillStyle='rgba(5,6,10,.05)';c.fillRect(0,0,a.width,a.height);
    stone=bedrock();
    if(first){
      // A seamless earthen wash on the existing joints. Reuse across chunks.
      earth=document.createElement('canvas');
      earth.width=a.width;earth.height=a.height;
      const e=earth.getContext('2d');
      e.drawImage(a,0,0);
      e.fillStyle='rgba(78,54,25,.14)';e.fillRect(0,0,a.width,a.height);
      for(let k=0;k<120;k++){
        const x=hash(k,51)*a.width,y=hash(61,k)*a.height,r=12+hash(k,94)*87;
        for(const u of [x,x-a.width,x+a.width])for(const v of [y,y-a.height,y+a.height]){
          if(u+r<0||v+r<0||u-r>a.width||v-r>a.height)continue;
          const tint=e.createRadialGradient(u,v,0,u,v,r);
          tint.addColorStop(0,k%3?'rgba(42,60,27,.56)':'rgba(110,76,41,.35)');
          tint.addColorStop(1,'rgba(54,43,29,0)');
          e.fillStyle=tint;e.fillRect(u-r,v-r,r*2,r*2);
        }
      }
    }
    atlas=a;
  };
  let boulders;
  if(enabled){
    const raw=new Image();
    img.onload=img.onerror=finish;
    img.fetchPriority=raw.fetchPriority='high';
    img.src='art/crypt659r8/stone.webp?v=65908';
    raw.onerror=finish;
    raw.onload=()=>{
      if(raw.width===477 && raw.height===80){
        boulders=document.createElement('canvas');
        boulders.width=477;boulders.height=80;
        const c=boulders.getContext('2d');
        c.drawImage(raw,0,0);c.globalCompositeOperation='source-atop';
        c.fillStyle='rgba(24,24,38,.22)';c.fillRect(0,0,477,80);
      }
      finish();
    };
    raw.src='art/field/rock.webp';
  }

  const ready=()=>!!atlas;
  const hash=(i,j)=>{let h=Math.imul(i+31,73856093)^Math.imul(j+92,19349663);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296};
  // Reuse the painted moss stone sheet. Colour only opaque material; keep the
  // broken silhouette. No readback, filter or new canvas on a cache rebuild.
  const crops=[[0,0,73,69],[76,0,95,53],[173,0,71,77],
    [247,0,95,73],[345,0,58,45],[406,0,70,80]];
  function rockStamp(c,n,x,y,w,h){
    c.drawImage(boulders,...crops[n],x,y,w,h);
  }
  function bedrock(){
    const W=1536,H=768,a=document.createElement('canvas');
    a.width=W;a.height=H;
    const c=a.getContext('2d');
    c.fillStyle='#0b0b12';c.fillRect(0,0,W,H);
    if(!boulders)return a;
    // Only the distant sheet loses its green cast. Keep foreground pixels intact.
    const far=document.createElement('canvas');
    far.width=477;far.height=80;
    const fc=far.getContext('2d');
    fc.filter='grayscale(100%) contrast(118%) brightness(88%)';
    fc.drawImage(boulders,0,0);
    // Paint clusters back to front. Repeat a whole cluster across a border,
    // including its contact shadow, rather than wrapping just the bright cap.
    for(let n=0;n<232;n++){
      const f=k=>hash(n+311,k+78),x=f(0)*W,y=f(1)*H;
      const size=30+f(2)*55,depth=.068+.21*f(3);
      for(const dx of [-W,0,W])for(const dy of [-H,0,H]){
        const u=x+dx,v=y+dy;
        if(u < -size*1.35 || u>W+size*1.35 || v < -size || v>H+size)continue;
        c.save();c.translate(u,v);
        c.rotate((f(4)-.5)*.92);
        c.scale(size,size*(.37+.36*f(5)));
        const shade=c.createRadialGradient(0,0,.16,0,0,1.2);
        shade.addColorStop(0,'#030309');shade.addColorStop(1,'#03030900');
        c.fillStyle=shade;c.fillRect(-1.2,-1.2,2.4,2.4);
        for(let m=0;m<6;m++){
          const t=6+4*m,w=.46+.72*f(t),h=w*(.48+.48*f(t+1));
          c.globalAlpha=depth*(1-m*.105);
          c.drawImage(far,...crops[Math.floor(f(t+2)*6)],(.5-w)*.5+f(t+3)-.75,m*.15-h,w,h);
        }
        c.restore();
      }
    }
    // Submerge the distant scree in cool shade and leave pools of darkness.
    c.fillStyle='rgba(10,11,21,.31)';c.fillRect(0,0,W,H);
    return a;
  }
  // Joint centres measured on eight courses. The repeat spans 8 world units.
  const joints=[[99,235,359],[35,162,285,416],[94,241,344],[19,147,274,367],
    [98,182,311,431],[29,163,268,395],[92,235,328,430],[47,145,279,369]];
  const fronds=[
    [0,2,1,4,3,6,2,3,1,0],[0,1,4,2,5,3,2,4,1,0],
    [0,3,2,6,4,3,1,2,1,0],[0,1,3,1,2,4,6,2,3,0]
  ];
  function moss(g,i,j,OX,HW,HH,base){
    const seam=[0,57,115,173,233,290,347,405,460];
    const row=Math.floor((j+.5)*8/8),k=row%8,y0=8*Math.floor(row/8);
    const seed=hash(j,i),turn=hash(i-4,j+5),scale=.48+.48*hash(j+7,i);
    let u=i+.5,v=y0+8*seam[k]/460;
    const along=turn<.36;
    if(!along&&!base){
      const local=u%8;
      let best=2,du=0;
      for(const a of joints[k]){
        const d=a*8/460-local;
        if(Math.abs(d)<best){du=d;best=Math.abs(d)}
      }
      if(best>.55)return;
      u+=du;
      if(turn<.74)v+=8*(seam[k+1]-seam[k])*.5/460;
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
    const upper=D.crypt==='b1';
    const here=(i,j)=>(upper?j>=0&&j<start:j>=start)&&j<N&&i>=0&&i<N&&DUN[j*N+i];
    const floor=(i,j)=>here(i,j)&&T[j*N+i]!==CAVE;
    const rock=(i,j)=>here(i,j)&&T[j*N+i]===CAVE;
    const visible=(x,y)=>x>=bx-HW-3&&x<bx+D.c.width/GS+HW+3&&y>=by-2*HH-12&&y<by+D.c.height/GS+30;
    function* pave(g){
      const pat=g.createPattern(upper?earth:atlas,'repeat'),u=HW*8/atlas.width,v=HH*8/atlas.height;
      pat.setTransform(new DOMMatrix([u,v,-u,v,OX,0]));
      // A floor-specific cache can cut through the outer map edge; that space is solid rock.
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
        if(upper ? (near||base||T[j*N+i]===RUIN)&&hash(i,j)<(near?.68:.36)
                 : (base?hash(i,j)<.17:T[j*N+i]===RUIN&&hash(i>>1,j)<.28&&hash(i,j)>.38))
          moss(g,i,j,OX,HW,HH,base);
        if(near&&upper&&hash(j+92,i)<.48){
          g.save();g.translate(x,y+2);g.scale(1.05,.55);
          g.rotate(h*3.14);tuft(g,i,j,h,.94);
          g.translate(6,3);g.rotate(1.31);tuft(g,j,i,1-h,.6);g.restore();
        }
        if(near&&h<.21)for(let m=0;m<4;m++){
          const a=x+hash(i+m,j)*16-8,b=y+hash(j-m,i)*7-3;
          g.fillStyle='#121417';g.fillRect(a,b,3,1.9);g.fillStyle=m===0&&h<.07?'#958873':'#655f58';g.fillRect(a,b-.7,m===0?4:2,1.25);
        }
        if(k%14===13)yield 1;
      }
      yield 1;
      const shadow=g.createLinearGradient(0,0,0,23);
      shadow.addColorStop(0,'#03060bd9');shadow.addColorStop(.38,'#06091480');shadow.addColorStop(1,'#06091400');
      // Draw the cut face below the front of the floor, then the rim and inlay.
      for(let k=0;k<edges.length;k++){
        const [x,y,s,d,metal,idx,i,j]=edges[k];
        g.save();g.translate(x,y+HH+d*HH);g.transform(s,-d*HH/HW,0,-d,0,0);
        if(d<0){g.fillStyle=shadow;g.fillRect(0,0,HW,23)}
        else{
          // Quiet the exposed end below a turn without changing its footprint.
          const next=n=>s>0?floor(i,j+n)&&rock(i+1,j+n):floor(i+n,j)&&rock(i+n,j+1);
          const stub=!metal&&!next(-1)&&!next(1);
          g.fillStyle='#070911';g.fillRect(0,-17,HW,17);
          g.fillStyle=s>0?'#282632':'#181822';g.fillRect(0,-15,HW,9);
          g.globalAlpha=.50;
          g.drawImage(img,Math.floor(hash(i,j)*520),Math.floor(hash(j,i)*510),180,128,0,-16,HW,15);
          g.globalAlpha=1;
          g.fillStyle='#12101a';g.fillRect(0,-8,HW,1.4);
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
        if(!boulders||!turn(i,j,s))return false;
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
          if(boulders){
            // Use the R5 double clip and existing ridge detection. Stagger
            // strata, anchoring the upper stones closer to the cliff edge.
            for(let m=0;m<7;m++){
              const h=hash(i+m*13,j),k=hash(j-m,i+7);
              const w=24+23*k,ht=w*(.51+.28*h);
              g.globalAlpha=m<3?.49:.94;
              rockStamp(g,Math.floor(6*hash(j+8,i-m)),m<3?26+10*h:7+11*h,
                m<3?-13+m*18:-13+(m-3)*13,w,ht);
            }
          }
        }else{
          g.translate(x,y+2*HH);g.transform(s,-HH/HW,0,-1,0,0);
          g.fillStyle='#18181f';g.fillRect(0,0,HW,31);
          for(let r=0;r<3;r++){
            const mid=r?9:22,z=1+7.6*r;
            g.fillStyle=s>0?'#2c2b32':'#39383b';
            g.fillRect(0,z,mid-.6,7);g.fillRect(mid+.5,z,HW-mid-.5,7);
          }
          g.fillStyle='#48474e';g.fillRect(0,23,HW,8);
          g.fillStyle='#857d6f';g.fillRect(0,23,HW,1.45);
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
        band(lo,0,hi-lo,31,'#161823');
        for(let r=0;r<3;r++){
          const z=1+r*7.6,pitch=31,base=t*HW+15*r+line%17;
          for(let q=Math.floor((base+lo)/pitch);q*pitch<base+hi;q++){
            const left=q*pitch-base,a=Math.max(lo,left+1),b=Math.min(hi,left+pitch);
            if(b<=a)continue;
            const f=hash(q+17*r,line),tone=f<.18?0:f<.6?1:2;
            band(a,z,b-a,6.9,(lit?['#595652','#4e5360','#575e6a']:['#383332','#2c2e39','#373946'])[tone]);
            // The same quarry stone is sampled upright on the masonry.
            g.save();g.globalAlpha=lit?.58:.72;
            g.drawImage(img,12+Math.floor(f*510),6+Math.floor(hash(line,q+3)*560),156,61,a,z,b-a,6.9);
            g.restore();
            band(a,z+5.9,b-a,1,lit?'#a39c89':'#716b64');
            band(a,z,Math.min(b-a,1),6,lit?'#847d73':'#3b3a41');
            const nick=left+4+f*31;
            if(nick>=0&&nick<HW-2)band(nick,z+2,2,1,'#171a244d');
          }
        }
        // Recessed plinth, chipped coping and projecting bonded piers.
        band(lo,0,hi-lo,3,'#22212a');
        band(lo,3,hi-lo,1,lit?'#786e5d':'#494652');
        band(lo,21.3,hi-lo,2.3,'#12131d');
        band(lo,23.6,hi-lo,7.4,lit?'#625d5a':'#4a4851');
        g.save();g.globalAlpha=.52;
        g.drawImage(img,Math.floor(hash(i,j)*560),110,183,86,lo,23.6,hi-lo,7.4);
        g.restore();
        band(lo,23.6,hi-lo,1.45,lit?'#afa48f':'#908775');
        band(lo,29.9,hi-lo,1.1,'#30303a');
        if(!short){
          const p=6+hash(i+29,j)*19;
          band(p,24,1.1,6,'#222029');
          band(p+1.1,25,.8,4.8,'#8b806f');
          if(hash(i,j-4)<.42){
            g.beginPath();g.moveTo(p-3,23.5);g.lineTo(p+2,23.5);g.lineTo(p,27);g.fillStyle='#262431';g.fill();
          }
          if((t+line*3)%5===0&&joined(-1)&&joined(1)){
            band(7,0,18,31,'#161620');
            for(let r=0;r<4;r++){
              band(9,1+r*7.6,14,6.8,lit?'#625f60':'#43404a');
              band(9,6.7+r*7.6,14,1,lit?'#938b78':'#716759');
            }
            band(6,29,20,5,'#272631');band(7,30,18,4,'#787366');
            band(7,30,18,1,'#b3a489');band(13,8,6,15,'#312f37');
            band(15,10,2,11,'#88765c');
          }
        }
        if(!joined(-1)&&!startTurn){
          // Return the exposed jamb into the cut. The profile stays inside the face.
          band(0,0,5,29,'#1a1921');
          for(let r=0;r<4;r++){
            band(.6,1+7*r,4.2,6.2,lit?'#57545a':'#393744');
            band(.6,6+7*r,4.2,1,lit?'#8b8370':'#706b66');
          }
        }
        if(!joined(1)&&!endTurn)band(HW-.8,0,.8,23,'#181a25');
        if(upper&&hash(i+38,j)<.45){
          g.translate(10+hash(i,j)*12,23);g.scale(.68,.46);
          tuft(g,i,j,hash(j,i),.86);
        }
        g.restore();if(++faces%5===0)yield 1;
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
  return {area,ready,enabled,first};
})();
