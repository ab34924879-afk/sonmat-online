// B659 art trial. Rendering only. No simulation state or shared random stream.
window.Crypt659=(()=>{
  const enabled=new URLSearchParams(location.search).get('crypt')!=='0';
  const img=new Image();
  const first=false; // Dedicated B2 trial, even when launched with ?b1=1.
  let atlas,stone;
  const sheet=new Image();
  let pending=3,blocks=false;
  function stamp(c,n,x,y,w,h){
    if(blocks)c.drawImage(sheet,n%6*128,Math.floor(n/6)*128,128,128,x,y,w,h);
    else c.drawImage(atlas,48,48,55,55,x,y,w,h);
  }
  function finish(){
    if(--pending || img.naturalWidth===0 || !img.width)return;

    const a=document.createElement('canvas');a.width=img.width;a.height=img.height;
    // One atlas pass. Lift the chipped edges relative to the dark stone.
    const c=a.getContext('2d');
    const canFilter=typeof c.filter==='string';
    c.filter='contrast(122%) brightness(91%)';
    c.drawImage(img,0,0);c.filter='none';
    c.fillStyle=canFilter?'rgba(54,70,90,.205)':'rgba(6,11,23,.49)';c.fillRect(0,0,a.width,a.height);
    if(blocks)roundCourses();
    stone=bedrock();
    atlas=a;
  };
  let boulders;
  if(enabled){
    const raw=new Image();
    img.onload=img.onerror=finish;
    img.fetchPriority=raw.fetchPriority='high';
    img.src='art/crypt659r8/stone.webp?v=65908';
    sheet.onload=()=>{blocks=sheet.width===768&&sheet.height===512;finish()};
    sheet.onerror=finish;
    sheet.src='art/crypt659r10/masonry.webp?v=65910';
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
  // Pre-bend both ends of the actual courses, including their coping.
  // In wall space a quarter-square offset cancels the isometric slope at a joint.
  const bent=[];
  function roundCourses(){
    for(let mask=1;mask<=3;mask++){
      const c=bent[mask]=document.createElement('canvas');c.width=768;c.height=384;
      const b=c.getContext('2d');
      for(let k=0;k<12;k++)for(let px=0;px<128;px++){
        const x=(px+.5)/4;
        const z=(mask&1?Math.max(0,16-x)**2/64:0)-(mask&2?Math.max(0,x-16)**2/64:0);
        const u=k%6*128+px;
        b.drawImage(sheet,u,256+128*Math.floor(k/6),1,128,u,192*Math.floor(k/6)+32+4*z,1,128);
      }
    }
  }
  function bedrock(){return '#090c15'}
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
    const visible=(x,y)=>x>=bx-HW-3&&x<bx+D.c.width/GS+HW+3&&y>=by-2*HH-60&&y<by+D.c.height/GS+30;
    function* pave(g){
      const pat=g.createPattern(atlas,'repeat'),u=HW*8/atlas.width,v=HH*8/atlas.height;
      pat.setTransform(new DOMMatrix([u,v,-u,v,OX,0]));
      // A floor-specific cache can cut through the outer map edge; that space is solid rock.
      g.fillStyle=stone;g.fillRect(bx,by,D.c.width/GS,D.c.height/GS);
      yield 1;
      const patches=[],slabs=[],rows=[],edges=[],chips=[],shadows=[];
      // Only visible diamonds. Use world neighbours even at a cache boundary.
      for(let j=j0;j<j1;j++){
        const row=[];
        for(let i=i0;i<i1;i++){
          const x=OX+(i-j)*HW,y=(i+j)*HH;
          if(x<bx-122||x>bx+D.c.width/GS+122||y<by-116||y>by+D.c.height/GS+70)continue;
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
          // A small group of transverse ledger stones, away from walls and stairs.
          if(!near && !O[j*N+i] && i%8===2 && j%7===1 && hash(i,j)>.23 &&
             floor(i,j+1)&&floor(i,j-1)&&floor(i-1,j+1)&&floor(i+1,j-1)&&
             !O[(j+1)*N+i]&&!O[(j-1)*N+i])slabs.push([x,y+HH,i,j]);
          if(!near&&!O[j*N+i]&&i%6===4&&j%5===3&&hash(j,i)>.3)patches.push([x,y+HH,i,j]);
          if(near||[2,3,21].includes(O[j*N+i])||T[j*N+i]===RUIN)chips.push([x,y+HH,i,j,near||O[j*N+i]===21]);
        }
        if(row.length)rows.push(row);
        if((j-j0)%8===7)yield 1;
      }
      // Draw the depth before paving: neighbouring walkable diamonds own their pixels.
      // Two or three staggered beds. Each span starts at a world edge.
      let cuts=0;
      for(const [x,y,s,d,,,i,j] of edges){
        if(d<0)continue;
        const depth=35+40*hash(i+84,j),count=depth>51?3:2;
        g.save();g.translate(x,y+2*HH);g.transform(s,-HH/HW,0,1,0,0);
        g.fillStyle='#12121c';g.fillRect(-.4,0,HW+.8,depth*.63);
        if(blocks)for(let n=count-1;n>=0;n--){
          const f=hash(i+9*n,j+34),w=HW*(.74+1.26*f);
          g.globalAlpha=(s>0?.82:.69)*(1-.72*n/(count-1));
          stamp(g,Math.floor(6*hash(j+n,i)),(HW-w)*hash(j+8,i+n),n*depth/count-2,w,depth/count+7);
        }
        g.restore();if(++cuts%7===0)yield 1;
      }
      const diamond=(x,y)=>{g.moveTo(x,y-.72);g.lineTo(x+HW+1.44,y+HH);g.lineTo(x,y+2*HH+.72);g.lineTo(x-HW-1.44,y+HH);g.closePath()};
      g.save();
      g.fillStyle=pat;
      for(const row of rows)for(let a=0;a<row.length;a+=9){
        g.beginPath();
        const end=Math.min(a+9,row.length);
        for(let p=a;p<end;p++)diamond(row[p][0],row[p][1]);
        g.fill();
        yield 1;
      }
      if(blocks)for(const [x,y,i,j] of slabs){
        g.save();g.translate(x,y);g.transform(1,.5,-1,.5,0,0);
        stamp(g,6+Math.floor(hash(j+2,i)*3),-32,-32,64,64);
        g.restore();yield 1;
      }
      if(blocks)for(const [x,y,i,j] of patches){
        g.save();g.translate(x,y);g.transform(1,.5,-1,.5,0,0);
        const w=30+hash(i,j)*24;stamp(g,9+Math.floor(hash(i+11,j)*3),-w/2,-17,w,34);g.restore();
      }
      // Sparse warm rubble near graves and small islands of moss on existing ruins.
      for(let k=0;k<chips.length;k++){
        const [x,y,i,j,near]=chips[k],h=hash(i+9,j);
        const base=[2,3,21].includes(O[j*N+i]);
        if(upper ? (near||base||T[j*N+i]===RUIN)&&hash(i,j)<(near?.68:.36)
                 : (base?hash(i,j)<.43:T[j*N+i]===RUIN&&hash(i>>1,j)<.28&&hash(i,j)>.38))
          moss(g,i,j,OX,HW,HH,base);
        if(near&&upper&&hash(j+92,i)<.48){
          g.save();g.translate(x,y+2);g.scale(1.05,.55);
          g.rotate(h*3.14);tuft(g,i,j,h,.94);
          g.translate(6,3);g.rotate(1.31);tuft(g,j,i,1-h,.6);g.restore();
        }
        if(near&&h<.31)for(let m=0;m<4;m++){
          const a=x+hash(i+m,j)*16-8,b=y+hash(j-m,i)*7-3;
          const r=1.6+hash(j+m,i)*2;
          g.fillStyle='#0a101ca6';g.fillRect(a,b,r+.5,1.7);
          g.beginPath();g.moveTo(a-1,b);g.lineTo(a+r*.38,b-1.6);
          g.lineTo(a+r,b-.5);g.lineTo(a+r*.72,b+.5);g.closePath();
          g.fillStyle=m===0&&h<.07?'#958873':'#655f58';g.fill();
        }
        if(k%9===8)yield 1;
      }
      yield 1;
      const shadow=g.createLinearGradient(0,0,0,23);
      shadow.addColorStop(0,'#03060bd9');shadow.addColorStop(.38,'#06091480');shadow.addColorStop(1,'#06091400');
      const M=g.getTransform();
      function clipRock(x,y,i,j){
        g.save();g.setTransform(M);g.beginPath();
        for(let u=-1;u<=2;u++)for(let v=-1;v<=2;v++){
          if(!rock(i+u,j+v))continue;
          const a=x+(u-v)*HW,b=y+(u+v)*HH;
          g.moveTo(a,b);g.lineTo(a+HW,b+HH);g.lineTo(a,b+2*HH);g.lineTo(a-HW,b+HH);g.closePath();
        }
        g.restore();g.clip();
      }
      // Draw the cut face below the front of the floor, then the rim and inlay.
      for(let k=0;k<edges.length;k++){
        const [x,y,s,d,metal,idx,i,j]=edges[k];
        g.save();g.translate(x,y+HH+d*HH);g.transform(s,-d*HH/HW,0,-d,0,0);
        if(blocks){
          g.save();g.globalAlpha=.68;
          g.drawImage(sheet,Math.floor(hash(i,j)*5)*128,286,127,28,0,0,HW,10);
          g.restore();
        }
        if(d<0){
          const along=n=>s>0?floor(i+n,j)&&rock(i+n,j-1):floor(i,j+n)&&rock(i-1,j+n);
          // Only continuous faces carry the full penumbra across a joint.
          const a=along(-1)?0:HW*.49,b=along(1)?HW:HW*.51;
          g.beginPath();g.moveTo(0,0);g.lineTo(HW,0);
          g.quadraticCurveTo(b,5,b,23);g.lineTo(a,23);g.quadraticCurveTo(a,5,0,0);
          g.fillStyle=shadow;g.fill();
          // Cross-laid margin stones follow the masonry, not the long paving courses.
          g.fillStyle='#17141eaa';g.fillRect(0,0,HW,6);
          g.fillStyle='#94867b59';g.fillRect(0,5,HW,.85);
          g.fillStyle='#0c0a16aa';g.fillRect(0,0,1,5);
        }else{
          clipRock(x,y,i,j);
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
        g.restore();if(k%10===9)yield 1;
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
          g.beginPath();g.moveTo(-9,-34);g.lineTo(98,-34);g.lineTo(99,61);
          g.lineTo(48,49);g.lineTo(35,45);g.lineTo(23,35);g.lineTo(34,21);g.lineTo(39,15);g.lineTo(22,7);g.lineTo(18,1);g.lineTo(7,-11);g.lineTo(-5,-19);g.clip();
          if(boulders){
            // Use the R5 double clip and existing ridge detection. Stagger
            // strata, anchoring the upper stones closer to the cliff edge.
            for(let m=0;m<7;m++){
              const h=hash(i+m*13,j),k=hash(j-m,i+7);
              const w=24+23*k,ht=w*(.51+.28*h);
              g.globalAlpha=m<3?.45:.85;
              rockStamp(g,Math.floor(6*hash(j+8,i-m)),m<3?29+12*h:12+17*h,
                m<3?-9+m*17:-7+(m-3)*12,w,ht);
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
        g.restore();if(++nRock%2===0)yield 1;
      }
      yield 1;
      const piers=[];let faces=0;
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
        const mask=(startTurn?1:0)+(endTurn?2:0);
        if(blocks){
          const n=Math.floor(6*hash(i,j));
          g.save();g.translate(0,31);g.scale(1,-1);
          if(mask)g.drawImage(bent[mask],128*n,lit?192:0,128,192,lo,-8,hi-lo,48);
          else stamp(g,12+(lit?6:0)+n,lo,0,hi-lo,32);
          g.restore();
        }else{
          band(lo,0,hi-lo,31,'#161823');
          for(let r=0;r<4;r++)band(0,1+7.6*r,HW-1,6.6,lit?'#59555b':'#383742');
        }
        // Carved coping and damp base, lit from the left. Bent caps
        // already have a profile, so never extend straight trim across a turn.
        if(!mask){
          band(lo,0,hi-lo,3.4,'#090e1b99');
          band(lo,26,hi-lo,1.8,'#100f1caa');
          band(lo,28,hi-lo,3,lit?'#777870':'#4e535b');
          band(lo,30,hi-lo,1,lit?'#ada287':'#817b6b');
          const joint=7+Math.floor(17*hash(i+2,j));
          band(joint,28,1,3,'#222332');
          if(hash(i,j+3)<.54){
            const p=3+hash(j,i)*13;
            band(p,25,9,2,'#334139b0');
            band(p+1,22,3,4,'#354537ac');
            band(p+5,24,4,2,'#67684699');
          }
        }
        if(!short&&(t+line*3)%5===0&&joined(-1)&&joined(1))piers.push([x+s*16,y+8,10,38,s]);
        if(!joined(-1)&&!startTurn){
          // Return the exposed jamb into the cut. The profile stays inside the face.
          band(0,0,5,29,'#1a1921');
          for(let r=0;r<4;r++){
            band(.6,1+7*r,4.2,6.2,lit?'#57545a':'#393744');
            band(.6,6+7*r,4.2,1,lit?'#8b8370':'#706b66');
          }
        }
        if(!joined(1)&&!endTurn){
          // A short recessed joint darkens the exposed back of the moss.
          const split=g.createLinearGradient(HW-1,0,HW+10,0);
          split.addColorStop(0,'#0c0918cf');split.addColorStop(1,'#0c091800');
          g.beginPath();g.moveTo(HW-1,0);g.lineTo(HW+9,7);g.lineTo(HW+10,22);
          g.lineTo(HW+3,26);g.lineTo(HW,30);g.closePath();g.fillStyle=split;g.fill();
        }
        if(upper&&hash(i+38,j)<.45){
          g.translate(10+hash(i,j)*12,23);g.scale(.68,.46);
          tuft(g,i,j,hash(j,i),.86);
        }
        g.restore();if(++faces%4===0)yield 1;
      }
      yield 1;
      // Shared corner masonry spans the two faces. Skip isolated single jambs.
      let corners=0;
      for(const [x,y,s,d,,,i,j] of edges){
        if(d>0||s<0||!rock(i-1,j)||!rock(i,j-1))continue;
        if(!floor(i+1,j-1)&&!floor(i-1,j+1))continue;
        if((i+2*j)%5<2)piers.push([x,y+4,13,38,1]);
        if(++corners%4===0)yield 1;
      }
      for(const [x,y,w,H,s] of piers){
        g.save();g.translate(x,y+3);
        // Narrow contact ledge and a shadow on the masonry, behind the pier.
        g.save();g.transform(s,.5,0,1,0,0);
        g.fillStyle='#080c1880';g.fillRect(0,-33,w+5,32);
        g.fillStyle='#080c18aa';g.fillRect(0,-30,w+2,30);g.restore();
        for(const side of [-1,1]){
          g.save();g.transform(side,-.5,0,-1,0,0);
          const span=side===s?w*.78:w;
          for(let m=0;m<5;m++){
            const b=m===0||m===4?span+2:span,z=m*H/5;
            g.fillStyle='#171621';g.fillRect(-.2,z,b+.3,H/5+.3);
            g.fillStyle=side<0?'#786f63':'#383843';g.fillRect(0,z+.7,b-.6,H/5-1);
            g.globalAlpha=.42;g.drawImage(img,95+m*35,90,65,55,0,z+1,b-.4,H/5-1);g.globalAlpha=1;
            g.fillStyle=side<0?'#a0927c':'#625c58';g.fillRect(0,z+H/5-1,b-.5,.85);
          }
          g.fillStyle=side<0?'#c3ab80':'#867453';
          g.fillRect(0,H-6,span+1,1.2);
          g.fillStyle=side<0?'#b9ae9177':'#ada38044';g.fillRect(.1,2,.9,H-5);
          g.restore();
        }
        const l=(s<0?w*.78:w)+2,r=(s>0?w*.78:w)+2;
        g.beginPath();g.moveTo(-l,-H-l/2);g.lineTo(r-l,-H-(r+l)/2);g.lineTo(r,-H-r/2);g.lineTo(0,-H);g.closePath();
        g.fillStyle='#83796c';g.fill();
        g.lineWidth=.85;g.strokeStyle='#bbac88';g.stroke();g.clip();g.globalAlpha=.55;
        g.drawImage(img,90,119,86,74,-l,-H-(r+l)/2,l+r,(r+l)/2);
        g.restore();yield 1;
      }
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
