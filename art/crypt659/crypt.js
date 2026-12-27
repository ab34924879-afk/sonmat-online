// B659 art trial. Rendering only. No simulation state or shared random stream.
window.Crypt659=(()=>{
  const enabled=new URLSearchParams(location.search).get('crypt')!=='0';
  const img=new Image();
  let atlas;
  img.onload=()=>{
    const a=document.createElement('canvas');a.width=img.width;a.height=img.height;
    const c=a.getContext('2d');c.drawImage(img,0,0);
    // Tint the opaque source once so overlapping rows cannot double-darken a seam.
    c.fillStyle='rgba(23,32,52,.26)';c.fillRect(0,0,a.width,a.height);
    c.fillStyle='rgba(3,9,16,.440)';c.fillRect(0,0,a.width,a.height);
    c.fillStyle='rgba(70,66,56,.20)';c.fillRect(0,0,a.width,a.height);
    atlas=a;
  };
  if(enabled)img.src='art/crypt659/slate.webp?v=65902';
  const ready=()=>!!atlas;
  const hash=(i,j)=>{let h=Math.imul(i+31,73856093)^Math.imul(j+92,19349663);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296};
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
      for(let y=0;y<D.c.height/GS;y+=96){
        g.fillStyle='#0d0e15';g.fillRect(bx,by+y,D.c.width/GS,97);yield 1;
      }
      const rows=[],beds=[],edges=[],chips=[],shadows=[];
      // Only visible diamonds. Use world neighbours even at a cache boundary.
      for(let j=j0;j<j1;j++){
        const row=[];
        for(let i=i0;i<i1;i++){
          const x=OX+(i-j)*HW,y=(i+j)*HH;
          if(!visible(x,y))continue;
          if(!here(i,j)||rock(i,j)){beds.push([x,y,i,j]);continue}
          row.push([x,y]);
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
      // Bedrock has no paving pattern. Irregular fractured planes fade into darkness.
      for(let k=0;k<beds.length;k++){
        const [x,y,i,j]=beds[k],h=hash(i,j);
        let n=0;
        for(let r=1;r<=3&&!n;r++)if(floor(i-r,j)||floor(i+r,j)||floor(i,j-r)||floor(i,j+r))n=4-r;
        g.beginPath();diamond(x,y);g.fillStyle=['#0d0e15','#10111b','#141723','#1b1e2a'][n];g.fill();
        if(n){
          for(let m=0;m<4;m++){
            const f=hash(i*4+m,j),a=x+(f-.5)*39,b=y+HH+(hash(j+m,i)-.5)*13;
            g.fillStyle=m%2?'#02050a60':'#52607727';g.beginPath();g.moveTo(a-8,b+1);g.lineTo(a-1,b-2-h*3);
            g.lineTo(a+6+f*6,b-1);g.lineTo(a+3,b+2);g.closePath();g.fill();
          }
        }
        if(k%22===21)yield 1;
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
        if(T[j*N+i]===RUIN){
          g.fillStyle='rgba(110,91,49,.093)';g.beginPath();g.ellipse(x,y,23+6*h,9+3*h,0,0,6.284);g.fill();
          for(let m=0;m<8;m++){
            const f=hash(i-m,j+2),a=x+(f-.5)*25,b=y+(hash(i,j+m)-.5)*11;
            g.fillStyle=m%2?'#73834c42':'#232d1c65';g.beginPath();g.ellipse(a,b,2+f*6,1+2*f,.25,0,6.284);g.fill();
          }
        }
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
        band(0,0,HW,21,'#090d16');
        for(let r=0;r<2;r++){
          const z=1+r*6.5,mid=r?10:24;
          for(const [a,w] of [[0,mid],[mid,HW-mid]]){
            const f=hash(i+r,j+a),lit=s<0;
            band(a+.4,z,w-.8,5.8,lit?(f>.5?'#526073':'#475267'):(f>.5?'#303748':'#252b39'));
            band(a+.7,z+4.6,w-1.4,1.2,lit?'#737a80':'#4c5161');
            band(a+.5,z,1.1,4.5,'#171b29');
            band(a+w*f*.6+1,z+2,1+f*2,1,'#171a244d');
          }
        }
        band(0,13.7,HW,1.6,s<0?'#726759':'#564b43');
        band(.3,15.3,HW-.6,5.7,idx%2?'#555964':'#60626a');
        band(.6,15.3,HW-1.2,1.4,'#a09a87');
        band(1,19.6,HW-2,1.4,'#393d48');
        band(2+hash(i,j)*18,16.7,4,1,'#777571');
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
