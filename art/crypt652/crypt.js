// Dark dungeon B2 only. Paint in ground-cache space, without gameplay RNG.
window.Crypt652=(()=>{
  const stone=new Image();
  stone.src='art/crypt652/slate.webp';
  const ready=()=>stone.complete&&stone.naturalWidth>0;
  function pave(g,{i0,i1,j0,j1,HW,HH,OX,tile,CAVE,RUIN}) {
    if(!ready())return;
    const slabs=new Path2D(),bed=new Path2D(),oxide=new Path2D(),edges=[];
    function diamond(p,x,y){
      p.moveTo(x,y);p.lineTo(x+HW,y+HH);p.lineTo(x,y+2*HH);p.lineTo(x-HW,y+HH);p.closePath();
    }
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
      const t=tile(i,j);if(t<0)continue;
      const x=(i-j)*HW+OX,y=(i+j)*HH;
      if(t===CAVE){diamond(bed,x,y);continue}
      diamond(slabs,x,y);
      if(t===RUIN)diamond(oxide,x,y);
      for(const s of [-1,1])for(const d of [-1,1]){
        if(tile(i+(s===d?d:0),j+(s===d?0:d))===CAVE)edges.push([x,y+HH,s,d]);
      }
    }
    g.save();
    const pat=g.createPattern(stone,'repeat'),u=HW*11/stone.width,v=HH*11/stone.height;
    pat.setTransform(new DOMMatrix([u,v,-u,v,OX,0]));
    g.fillStyle='#0a101b';g.globalAlpha=.97;g.fill(bed);
    g.fillStyle=pat;g.globalAlpha=.16;g.fill(bed);
    g.fillStyle=pat;g.globalAlpha=.95;g.fill(slabs);
    g.fillStyle='#172034';g.globalAlpha=.26;g.fill(slabs);
    g.fillStyle='#775839';g.globalAlpha=.13;g.fill(oxide);
    g.globalAlpha=1;
    g.clip(slabs);
    // Low contact shadows and a worn bronze border, kept on the floor side.
    for(const [x,y,s,d] of edges){
      g.save();g.translate(x,y);g.transform(s,-d*HH/HW,0,-d,0,d*HH);
      const shade=g.createLinearGradient(0,0,0,HH);
      shade.addColorStop(0,'#05070ddb');shade.addColorStop(.4,'#090d175c');shade.addColorStop(1,'#090d1700');
      g.fillStyle=shade;g.fillRect(0,0,HW,HH);
      if(d>0){
        g.fillStyle='#0e141b';g.fillRect(0,5,HW,2.6);
        g.fillStyle='#a58a59';g.fillRect(1,5.6,HW-2,.95);
        g.fillStyle='#76694e';g.fillRect(3,9,HW-6,.8);
        g.fillStyle='#211f22';g.beginPath();g.moveTo(HW/2,3);g.lineTo(HW/2+5,7);
        g.lineTo(HW/2,11);g.lineTo(HW/2-5,7);g.closePath();g.fill();
        g.strokeStyle='#a38754';g.lineWidth=.8;g.stroke();
        g.fillStyle='#b39352';g.fillRect(HW/2-1,6,2,2);
      }
      g.restore();
    }
    g.restore();
  }
  function face(g,A,B,h){
    if(!ready())return;
    const w=A[0]-B[0],left=A[1]>B[1];
    g.save();g.translate(A[0],A[1]);g.transform(-1,(B[1]-A[1])/w,0,-1,0,0);
    const band=(x,y,b,a,c)=>{g.fillStyle=c;g.fillRect(x,y,b,a)};
    band(0,0,w,h,'#070b12');
    for(let k=0;k<2;k++){
      const y=1+5*k,split=w*(k?.32:.75);
      for(const [x,b] of [[0,split],[split,w-split]]){
        band(x+.4,y,b-.8,4.5,left?'#283342':'#394653');
        band(x+.5,y+3.4,b-1,1,left?'#485160':'#606977');
        band(x+1,y,1.1,3,'#131c25');
      }
    }
    band(0,11,w,1,'#826f50');band(.4,12,w-.8,2,'#4c535a');
    band(1,h-1,w-2,1,left?'#97937e':'#b8ad8f');
    g.restore();
  }
  return {pave,face,ready};
})();
