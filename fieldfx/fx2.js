/* B-136 전투 이펙트. On in the game: all but z (approved by the owner after the phone test, build 619). ?fx2=0 is the old look. Pictures only: damage, reach, cast and hit times, cooldowns, how long poison lasts and
   the game's random numbers stay the game's own (index.html). One exception, asked for by the owner: the windup of a scorpion's sting and of a charge is 1 s (X.wind).
   Every piece is one painted sprite of art/field/fx2.webp (tools/build_fx2.py), stamped with drawImage: no gradients, blurs or lights per frame.
   v  scorpion venom: the sting in flight, the splash, drops instead of round dots; a poisoned hero keeps the hero's own colours (thin vapour, drops, nothing on the ground)
   m  the drifting yellow lights in the air (motes): wind-blown sand in the desert, faint dust elsewhere, none while fighting
   b  sword blows and blows taken: a painted steel cut, chips and grit, a small scuff on the hero
   l  a charging monster: a pale red haze that rises off its body like smoke, blinking faster and faster for 1 s, instead of a mark on the ground
   r  magic circles of 벼락비 (lightning along the ground) and the teleport scrolls (a whirl of old gold)
   z  only when asked for by name (?fx2=1z): where a bolt of 벼락비 lands, the current runs out over the ground
   h  (approved by the owner, 2026-12-25) painted poison vapour, drops and bubbles on a poisoned hero, painted red smoke on a charging monster (art/field/fx3.webp, tools/build_fx3.py)
   ?fx2=vl keeps only the named parts; FX2.set('1' | '' | 'vl') switches while running (for comparisons). */
(()=>{'use strict';
  const R16PL=!/[?&]r16plume=0\b/.test(location.search),q=/[?&]fx2=([a-z0-9]*)/.exec(location.search),X={v:0,m:0,b:0,l:0,r:0,z:0,h:0};window.FX2=X;
  X.set=s=>{for(const k of'vmblrzh')X[k]=!!s&&s!=='0'&&(k!='z'&&s[0]==='1'||s.includes(k))&&ok&&(k!='h'||ok3);want=s};
  let want=q?q[1]:'1',ok=false,ok3=false;const im=new Image(),im3=new Image(),load=()=>{if((want[0]==='1'||want.includes('h'))&&!im3.src){im3.onload=()=>{ok3=true;X.set(want);/* bend the plumes now, one at a time, so the first sting in a fight costs nothing */let i=0;const N=['p0','p1','p2','p4','p5','r0','r1','r2','r5'],go=()=>{plume(N[i++]);if(i<N.length)setTimeout(go,120)};if(R16PL)for(const n of N)queuePlume16(n);else setTimeout(go,500)};im3.src='art/field/fx3.webp?v=1'}if(!im.src){im.onload=()=>{ok=true;X.set(want)};im.src='art/field/fx2.webp?v=1'}},set0=X.set;X.set=s=>{want=s||'';if(s&&s!=='0')load();set0(s)};
  X.ready=()=>ok;
  const T={arc:[0,0,560,549],gold:[564,0,400,375],sp0:[0,553,120,98],v2:[124,553,44,90],l1:[172,553,760,87],v0:[936,553,44,79],sp1:[0,655,120,76],v1:[124,655,44,73],l0:[172,655,760,72],burst:[0,735,120,70],v3:[124,735,44,66],d2:[172,735,30,58],d3:[206,735,22,57],l2:[232,735,760,56],d1:[0,809,30,53],dust0:[34,809,110,53],dust1:[148,809,110,53],cut1:[262,809,170,48],d0:[436,809,26,47],scuff:[466,809,60,47],pud:[530,809,132,36],cut0:[666,809,150,33],b3:[820,809,56,33],dart:[880,809,96,30],sand:[0,866,64,27],b0:[68,866,36,21],b1:[108,866,40,21],stab:[152,866,110,20],b2:[266,866,36,16]},
    /* the middle of each ring and its mean radius in the picture */RING={gold:[203.7,188.9,152.7],arc:[282.0,277.1,213.8]};
  const cl=(a,b,v)=>v<a?a:v>b?b:v,out=u=>1-(1-u)*(1-u),hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
  /* one sprite, w px wide in the game, its middle (or the point ax, ay of the picture) on x, y */
  function put(c,n,x,y,w,a,an=0,ax=.5,ay=.5,fy=1){if(a<=.01||w<=.3)return;const t=T[n],h=w*t[3]/t[2];c.globalAlpha=a>1?1:a;if(!an&&fy>0){c.drawImage(im,t[0],t[1],t[2],t[3],x-w*ax,y-h*ay,w,h);return}
    c.save();c.translate(x,y);if(an)c.rotate(an);if(fy<0)c.scale(1,-1);c.drawImage(im,t[0],t[1],t[2],t[3],-w*ax,-h*ay,w,h);c.restore()}

  /* ---------- the two long warnings: 1 s, blinking faster and faster, on the body itself; nothing on the ground ---------- */
  /* how long the windup of a sting or a charge lasts while the new look is on (0: the game's own .55 / .6 s). Read by mobSkill, the only thing here that the fight uses */
  const LONG=1;X.wind=(k,t)=>window.MOBART&&MOBART.ready(t)/* its painted body carries the warning; without one the mark on the ground stays */&&(k=='sting'&&X.v&&VT[t]||k=='charge'&&X.l)?LONG:0;
  const act=(m,k,more=0)=>m.act&&m.act.k==k&&!m.dead&&m.act.lg&&m.act.t<LONG+more?m.act.t:-1;
  /* 0..1: from two blinks a second to seven, full at the very moment of the blow */
  const blink=t=>.5-.5*Math.cos(6.2832*(2*t+2.5*t*t));
  /* v  the scorpion's tail rears (the first frames of its own attack picture) and fills with venom.
     vt_<kind>.webp: only the tail of that picture, repainted (tools/build_venomtail.py); VT: where its cell lies in the big one. The scorpion's own sheets stay as they are */
  const VT={scorp:[34,2,114,99],kscorp:[157,2,180,131],bscorp:[56,1,137,108]},VI={};
  X.rear=m=>{if(!X.v||!VT[m.type])return null;const t=act(m,'sting');return t<0?null:t>LONG-.15?4:Math.min(3,t*8|0)};
  X.tail=(c,m,A,dx,dy,sc)=>{const V=VT[m.type];if(!V||A.an!='atk')return;const t=act(m,'sting');if(t<0)return;X.warm(m.type);const I=VI[m.type];if(!I.complete||!I.width)return;
    const u=t/LONG,b=blink(t),k=A.sx/A.w|0,r=A.sy/A.h|0,a=c.globalAlpha,op=c.globalCompositeOperation,d=()=>c.drawImage(I,k*V[2],r*V[3],V[2],V[3],dx+V[0]*sc,dy+V[1]*sc,V[2]*sc,V[3]*sc);
    c.globalCompositeOperation='source-over';c.globalAlpha=a*(.15+.4*u+(.85-.4*u)*b);d();c.globalCompositeOperation='lighter';c.globalAlpha=a*b*(.2+.45*u);d();c.globalAlpha=a;c.globalCompositeOperation=op};
  X.warm=t=>{if(VT[t]&&!VI[t]){VI[t]=new Image();VI[t].src='art/field/vt_'+t+'.webp?v=1'}};
  /* l  a monster about to charge: a pale red haze close around its own outline and thin smoke rising off its edges, all behind the body, so the body stays clear.
     Per frame of its picture, once: the haze (its cell turned red, kept small) and where its left and right edges are */
  const AUR=new Map(),AZ=1,AP=9,BN=12,HAZE='#d8604e';
  function aura(A,sc){const key=A.im.src+A.sx+','+A.sy+','+(sc*100|0);let o=AUR.get(key);if(o){AUR.delete(key);AUR.set(key,o);return o}
    const w=Math.ceil(A.w*sc*AZ),h=Math.ceil(A.h*sc*AZ),P=Math.ceil(AP*AZ),mk=(W,H)=>{const e=document.createElement('canvas');e.width=W;e.height=H;return e},s=mk(w,h),g=s.getContext('2d');
    g.drawImage(A.im,A.sx,A.sy,A.w,A.h,0,0,w,h);g.globalCompositeOperation='source-in';g.fillStyle=HAZE;g.fillRect(0,0,w,h);
    const e=mk(w+P*2,h+P*2),G=e.getContext('2d');for(const[R,n,al]of[[7.5,16,.035],[5,14,.05],[2.6,10,.07]]){G.globalAlpha=al;for(let i=0;i<n;i++){const q=i/n*6.2832;G.drawImage(s,P+Math.cos(q)*R*AZ,P+(Math.sin(q)*R-1.5)*AZ)}}
    const t=mk(BN*2,BN),T=t.getContext('2d',{willReadFrequently:true});T.drawImage(s,0,0,BN*2,BN);const d=T.getImageData(0,0,BN*2,BN).data,E=[];for(let y=0;y<BN;y++){let l=-1,r=-1;for(let x=0;x<BN*2;x++)if(d[(y*BN*2+x)*4+3]>70){if(l<0)l=x;r=x+1}if(l>=0)E.push([l/BN/2*w/AZ,r/BN/2*w/AZ,(y+.5)/BN*h/AZ])}
    o={e,P,E};AUR.set(key,o);if(AUR.size>90)AUR.delete(AUR.keys().next().value);return o}
  /* three torn wisps, painted once */
  let WSP=null;const wisps=()=>{if(!WSP){WSP=[1,2,3].map(n=>{const S=64,o=document.createElement('canvas');o.width=o.height=S;const g=o.getContext('2d');for(let i=0;i<26;i++){const u=i/25,x=S/2+Math.sin(u*4.2+n*2.1)*S*.15*(.4+u)+(hash(n*50+i)-.5)*S*.12,y=S*(.84-.68*u),r=S*(.17-.09*u)*(.7+.6*hash(n*90+i)),d=g.createRadialGradient(x,y,0,x,y,r);
        d.addColorStop(0,'rgba(222,104,84,.2)');d.addColorStop(.55,'rgba(216,96,78,.1)');d.addColorStop(1,'rgba(210,90,74,0)');g.fillStyle=d;g.fillRect(0,0,S,S)}return o})}return WSP};
  const WN=14,WL=.6;
  X.aura=(c,m,A,dx,dy,sc)=>{const t=act(m,'charge',.35);if(t<0)return;const u=Math.min(1,t/LONG),b=t<LONG?blink(t):1-(t-LONG)/.35,o=aura(A,sc),a=c.globalAlpha,op=c.globalCompositeOperation,E=o.E,W=wisps(),s=(m.ph||0)*13;c.globalCompositeOperation='source-over';
    if(t<LONG){c.globalAlpha=a*(.12+.1*u+(.5+.12*u)*b)*(X.h?.75:1);c.drawImage(o.e,dx-o.P/AZ,dy-o.P/AZ,o.e.width/AZ,o.e.height/AZ)}
    if(X.h&&E.length)rage(c,m,E,dx,dy,t,b,a);else if(E.length)for(let i=0;i<WN;i++){const v=(t-i*(LONG/WN)+.12)/WL;if(v<=0||v>=1)continue;const q=E[hash(s+i)*E.length*.85|0],e=i&1,x=dx+(e?q[1]-1:q[0]+1)+(e?1:-1)*v*3,y=dy+q[2]-v*15,z=(13+9*v)*(.8+.4*hash(s+i+40))*(E.length&&(E[E.length-1][2]-E[0][2])>60?1.35:1);
      c.globalAlpha=a*Math.sin(Math.PI*Math.sqrt(v))*(.45+.45*b);c.drawImage(W[i%3],x-z/2,y-z*.75,z,z*1.25)}
    c.globalAlpha=a;c.globalCompositeOperation=op};

  /* ---------- h: painted vapour (poisoned hero) and smoke (charge) ---------- */
  const H={r1:[0,0,84,188],p2:[88,0,84,184],p0:[176,0,84,183],p1:[264,0,84,179],r2:[352,0,84,177],p3:[0,192,84,172],r0:[88,192,84,166],r3:[176,192,84,154],p5:[264,192,84,108],r5:[352,192,84,107],p4:[0,368,84,101],r4:[88,368,84,101],p6:[176,368,132,76],pd2:[312,368,24,72],r6:[340,368,132,72],pd1:[476,368,27,66],pd0:[0,473,27,64],rf5:[31,473,39,44],rf4:[74,473,50,41],pd5:[128,473,41,39],rf0:[173,473,27,39],rf2:[204,473,32,37],pd3:[240,473,35,34],pd4:[279,473,34,33],rf3:[317,473,26,33],rf6:[347,473,22,30],rf7:[373,473,42,30],rf1:[419,473,19,26]};
  /* a plume curls by itself: its picture is bent into NF frames once, the foot still and the tips swinging, and the frames run in a loop */
  const NF=12,PL=new Map(),PK=.8;
  function plumeOld16(n){let o=PL.get(n);if(o)return o;const t=H[n],w=t[2]*PK,h=t[3]*PK,pad=9,W=Math.ceil(w+pad*2),hh=Math.ceil(h),e=document.createElement('canvas'),flat=n[1]=='6';e.width=W*NF;e.height=hh;const g=e.getContext('2d'),st=2;
    for(let f=0;f<NF;f++){const q=f/NF*6.2832;for(let y=0;y<hh;y+=st){const v=1-y/hh,am=flat?2.2:1.5+7*v*v,dx=Math.sin(v*5.2-q)*am+Math.sin(v*9.5-q*2)*am*.3;g.drawImage(im3,t[0],t[1]+y/PK,t[2],Math.min(st/PK,t[3]-y/PK),f*W+pad+dx,y,w,st)}}
    PL.set(n,o={e,W,h:hh,w});return o}
  /* R16: the original strips can extend slightly into adjacent cells.
     Reproduce the original ascending painter order, clipped to one target
     cell, including every neighbor strip which could affect its pixels.
     Only the requested cell and its filter neighbors must be ready now. */
  const PQ16=[],PS16=new Set();let pt16=0,cold16=0,warm16=0;
  function plumeRow16(n){let o=PL.get(n);if(o)return o;const t=H[n],w=t[2]*PK,h=t[3]*PK,W=Math.ceil(w+18),hh=Math.ceil(h),e=document.createElement('canvas');e.width=W*NF;e.height=hh;o={e,W,h:hh,w,t,flat:n[1]=='6',ok:new Uint8Array(NF),left:NF,next:0};PL.set(n,o);return o}
  function plumeCell16(o,f){if(o.ok[f])return false;const {e,W,h,w,t,flat}=o,g=e.getContext('2d'),x0=f*W,x1=x0+W,st=2;g.save();g.beginPath();g.rect(x0,0,W,h);g.clip();
    for(let j=Math.max(0,f-1);j<=Math.min(NF-1,f+1);j++){const q=j/NF*6.2832;for(let y=0;y<h;y+=st){const v=1-y/h,am=flat?2.2:1.5+7*v*v,dx=Math.sin(v*5.2-q)*am+Math.sin(v*9.5-q*2)*am*.3,dst=j*W+9+dx;if(j!==f&&(dst+w<x0-2||dst>x1+2))continue;g.drawImage(im3,t[0],t[1]+y/PK,t[2],Math.min(st/PK,t[3]-y/PK),dst,y,w,st)}}g.restore();o.ok[f]=1;o.left--;return true}
  function queuePlume16(n){const o=PL.get(n);if(o&&o.left===0||PS16.has(n))return;PS16.add(n);PQ16.push(n)}
  function plume(n,f=0){if(!R16PL)return plumeOld16(n);const o=plumeRow16(n);for(let j=Math.max(0,f-1);j<=Math.min(NF-1,f+1);j++)if(plumeCell16(o,j))cold16++;queuePlume16(n);return o}
  X.tickPlume16=slow=>{if(!R16PL||!ok3||!X.h||!PQ16.length)return;if(++pt16%3||slow&&pt16%15)return;while(PQ16.length){const n=PQ16.shift();PS16.delete(n);const o=plumeRow16(n);if(!o.left)continue;for(let j=0;j<NF;j++){const f=(o.next+j)%NF;if(!o.ok[f]){plumeCell16(o,f);warm16++;o.next=(f+1)%NF;break}}queuePlume16(n);break}};
  X.plumeInfo16=()=>({cold:cold16,warm:warm16,pending:PQ16.length,rows:PL.size});
  /* the plume n, w px wide, its foot (or the height ay) on x, y; ph = where in its loop. y0..y1: only that part of its height */
  function puff(c,n,x,y,w,a,ph,fl=1,ay=1,sy=1,y0=0,y1=1){if(a<=.01)return;const f=((ph%1+1)%1*NF)|0,o=plume(n,f),k=w/o.w,W=o.W*k,h=o.h*k*sy;c.globalAlpha=a>1?1:a;const Y=y-h*ay+h*y0;if(fl<0){c.save();c.translate(x,0);c.scale(-1,1);c.drawImage(o.e,f*o.W,o.h*y0,o.W,o.h*(y1-y0),-W/2,Y,W,h*(y1-y0));c.restore()}else c.drawImage(o.e,f*o.W,o.h*y0,o.W,o.h*(y1-y0),x-W/2,Y,W,h*(y1-y0))}
  const bit=(c,n,x,y,w,a,an=0,sy=1)=>{if(a<=.01)return;const t=H[n],h=w*t[3]/t[2]*sy;c.globalAlpha=a>1?1:a;if(!an){c.drawImage(im3,t[0],t[1],t[2],t[3],x-w/2,y-h/2,w,h);return}c.save();c.translate(x,y);c.rotate(an);c.drawImage(im3,t[0],t[1],t[2],t[3],-w/2,-h/2,w,h);c.restore()};
  /* a mantle of vapour that stands off the hero's back and shoulders as long as the poison lasts, curling upward; a tick makes it swell. X.sk: how much of it is there, 0..1 */
  X.sk=0;let skT=0;const PS=[[-11,-9,'p5',-1,29,.78],[11,-10,'p5',1,29,.78],[-9,-12,'p2',1,48,.45],[9,-13,'p0',-1,46,.45],[1,-18,'p1',1,50,.45]],
    vap=(c,time,f,S,i,a)=>{const h=S[4]*(.9+.06*Math.sin(time*2.3+i*1.9)+.1*f)*(.6+.4*X.sk);puff(c,S[2],S[0],S[1],h*S[5],a*X.sk*(.82+.1*Math.sin(time*3.1+i*2.4)+.18*f),time*.8+i*.23,S[3])};
  function hBack(c,time,f,on){const dt=cl(0,.05,time-skT);skT=time;X.sk=cl(0,1,X.sk+(on?dt/.25:-dt/.5));for(let i=0;i<5;i++)vap(c,time,f,PS[i],i,1)}
  /* before the body, low and at the sides only: the face, the chest and the arms stay clear */
  const PF=[[-15,-8,'p4',1,17,.8],[15,-8,'p4',-1,17,.8]];
  function hFront(c,time,f,on){for(let i=0;i<2;i++)vap(c,time,f,PF[i],i+7,.82-.3*(X.nk||0)/* drawn after the dark of the night */);if(!on)return;
    /* drops: each gathers, lets go, falls and is gone before the ground */
    for(let i=0;i<3;i++){const p=time*.75+i*.34,u=p%1,k=Math.floor(p)*3+i,x=(i&1?1:-1)*(11+hash(k)*7),top=-34+hash(k+9)*10;if(u>.6)continue;if(u<.3){const q=u/.3;bit(c,'pd'+(k%3),x,top+2*q,4.6*(.5+.5*q),q*3,0,.6+.4*q)}else{const q=(u-.3)/.3;bit(c,'pd'+(k%3),x,top+2+(-6-top)*q*q,4.6,(1-q)*4,0,1+.15*q)}}
    /* bubbles rise beside the shoulders and burst */
    for(let i=0;i<3;i++){const p=time*.6+i*.31,u=p%1,k=Math.floor(p)*3+i+50,x=(i&1?-1:1)*(12+hash(k)*8)+Math.sin(time*3+i*2)*1.2,y=-24-24*u,w=3.2+1.8*hash(k+4);bit(c,u>.86?'pd5':'pd'+(3+(k&1)),x,y,u>.86?w*1.7:w*Math.min(1,.4+u*3),u>.86?(1-u)/.14:Math.min(1,u*6))}}
  /* a sting strikes home: drops and a curl of vapour thrown on along its way */
  function hSplash(c,x,y,an,u,s){const cx=Math.cos(an),cy=Math.sin(an);puff(c,'p5',x-cx*17,y-cy*8+9,14+8*out(u),(1-u)*1.3,u*.6,cx<0?1:-1);for(let i=0;i<5;i++){const d=an+Math.PI+(i-2)*.5+(hash(s+i)-.5)*.4,r=6+(8+12*hash(s+i+9))*out(u);bit(c,'pd'+(i%3),x-cx*7+Math.cos(d)*r,y-cy*4+Math.sin(d)*r*.75+18*u*u,2.6+1.8*hash(s+i+4),Math.min(1,(1-u)*2),d-1.57)}}
  /* red smoke of a charging monster: a mantle of plumes that stands off its back and shoulders all through the windup, curling upward and swelling with every blink; all behind the body */
  const RS=[[-.95,.8,'r5',-1],[.95,.8,'r5',1],[-.62,.98,'r0',1],[.66,.94,'r2',-1],[.05,1.12,'r1',1]];
  function rage(c,m,E,dx,dy,t,b,a){const s=(m.ph||0)*.37,y0=E[0][2],h=E[E.length-1][2]-y0+5,n=E.length*.6|0;let l=0,r=0;for(let i=1;i<=n;i++){l+=E[i][0]/n;r+=E[i][1]/n}const mx=dx+(l+r)/2,hw=Math.min((r-l)/2,h*.42),in0=cl(0,1,t/.18),end=t>LONG?1-(t-LONG)/.35:1;
    for(let i=0;i<5;i++){const S=RS[i],q=in0*(.78+.22*b)*(.93+.07*Math.sin(t*9+i*2)),hk=S[2]=='r5',H1=h*S[1]*(hk?.8:1.12)*q,w=H1*(hk?.82:.47);puff(c,S[2],mx+S[0]*hw,dy+y0+h*(hk?.86:.8)-(1-end)*8,w,a*end*in0*(.42+.5*b),t*1.35+i*.23+s,S[3])}
    for(let i=0;i<6;i++){const v=(t*1.5+i*.167+hash(s*9+i))%1,sd=i&1?1:-1;if(t<v*.4)continue;bit(c,'rf'+i,mx+sd*(hw+2+v*6),dy+y0+h*(.5-.75*v),(5+3*hash(s+i+8))*cl(.8,1.5,h/48),a*end*Math.sin(v*Math.PI)*(.55+.45*b),.3*sd*v)}}

  /* ---------- v: venom ---------- */
  const GREEN=new Set(['#9ae04a','#c8ff80','#8ef04a','#c8ff8a']),EARTH=new Set(['#b8a888','#c8b090','#c8ac80','#a89878','#8a7a64','#5e5448','#b8aa90','#d8c8a0','#6a5a44']);
  X.sting=(c,x,y,an,q)=>{c.save();const t=q.t*60,a=cl(0,1,(.78-q.t)/.12);/* it sinks out of sight at the end of its flight */put(c,'v'+((t/5|0)&3),x-Math.cos(an)*17,y-Math.sin(an)*17,13,.7*a,an+1.57);put(c,'dart',x,y,38,a,an,.78,.5,Math.cos(an)<0?-1:1);c.restore()};
  const SP=[];X.splash=(dx,dy)=>{if(!X.v)return;if(SP.length>3)SP.shift();SP.push({t:0,an:Math.atan2(dy,dx),k:'v'})};
  /* the poisoned hero: under and over the body, origin at the feet. f = the flash of a poison tick 1..0 */
  const lit=(c,n,x,y,w,a,an=0,sy=1,col='venom')=>{if(a<=.01)return;const S=tinted(n,col),h=w*S.height/S.width*sy;c.globalAlpha=a>1?1:a;if(!an){c.drawImage(S,x-w/2,y-h/2,w,h);return}c.save();c.translate(x,y);c.rotate(an);c.drawImage(S,-w/2,-h/2,w,h);c.restore()};
  X.sickBack=(c,time,f,on)=>{if(X.h){c.save();hBack(c,time,f,on);c.restore();return}if(!on)return;c.save();c.globalAlpha=1;for(let i=0;i<2;i++)mist(c,time,i*2,0,f);c.restore()};
  /* the drop, painted once: soft round edges, an olive rim (never black) and one wet light */
  let DEW=null;const dew=()=>{if(DEW)return DEW;const Z=6,w=7,h=11,o=document.createElement('canvas');o.width=w*Z;o.height=h*Z;const g=o.getContext('2d');g.setTransform(Z,0,0,Z,w*Z/2,h*Z/2);g.lineJoin='round';g.beginPath();
    g.moveTo(.5,-4.3);g.bezierCurveTo(.7,-2.2,2.2,-.5,2.15,1.7);g.bezierCurveTo(2,4.4,-2.1,4.5,-2.15,1.5);g.bezierCurveTo(-2.1,-.4,-.4,-1.7,.5,-4.3);g.strokeStyle='rgba(70,90,30,.68)';g.lineWidth=1.15;g.stroke();
    const f=g.createLinearGradient(0,-h/2,0,h/2);f.addColorStop(0,'#b8d66a');f.addColorStop(.55,'#9cc44e');f.addColorStop(1,'#7ea23c');g.fillStyle=f;g.fill();g.fillStyle='rgba(232,246,190,.85)';g.beginPath();g.ellipse(-.7,1,.6,1,-.3,0,7);g.fill();return DEW={o,w,h}};
  const wet=(c,s,x,y,kx,ky,a)=>{if(a<=.01)return;const w=s.w*kx*.8,h=s.h*ky*.8;c.globalAlpha=a>1?1:a;c.drawImage(s.o,x-w/2,y-h/2,w,h)};
  /* over the crowd, so it is still read with monsters pressed round the hero; only beside the body, never on it. X, Y: the feet */
  X.sickFront=(c,time,f,on,X0,Y0)=>{if(!on&&!(X.h&&X.sk>0))return;c.save();c.globalCompositeOperation='source-over';c.translate(X0,Y0);if(X.h){hFront(c,time,f,on);c.restore();return}for(let i=0;i<4;i++)mist(c,time,i,1,f);drops(c,time);c.restore()};
  /* each drop gathers and sags, lets go, falls faster and faster and is gone before the ground: nothing is left lying there */
  function drops(c,time){const D=dew();for(let i=0;i<4;i++){const p=time*.8+i*.25+(i&1)*.06,u=p%1,k=Math.floor(p)*4+i,x=(i&1?1:-1)*(13+hash(k)*7),top=-35+hash(k+9)*9,S=.3,H=.56;if(u>=H)continue;
      if(u<S){const q=u/S;wet(c,D,x,top+3*q*q,.6+.4*q,.55+.45*q,Math.min(1,q*2.5))}else{const q=(u-S)/(H-S);wet(c,D,x,top+3+(-3-top)*q*q,1-.1*q,1+.22*q,(1-q)*4)}}}
  /* light green vapour rising at the sides */
  function mist(c,time,i,fr,f){const p=time*.55+i*.27,u=p%1,k=Math.floor(p)*5+i,sd=i&1?1:-1,x=sd*(fr?15+hash(k)*5:10+hash(k)*4)+Math.sin(time*2+i*2)*1.5;lit(c,'v'+(k&3),x,-7-28*u,14+6*u,(.62+.25*f)*Math.min(1,Math.sin(u*Math.PI)*1.5))}

  /* ---------- the small flying bits (parts): anything that was a round dot and belongs to a tested effect. true = drawn here ---------- */
  X.part=(c,p,x,y,i)=>{const u=p.t/p.life,a=1-u*u;if(p.hb&&X.b){const n=['b0','b1','b3'][i%3],w=[9,10,13][i%3];put(c,n,x,y,w*(1-.3*u),a,i+u*5*(i&1?1:-1));return true}
    if(GREEN.has(p.col)&&X.v){if(p.fl||(p.up??=p.vz>0))return true;/* up: rose from a scorpion about to sting; its tail tells that now *//* those round the hero: sickFront draws them */const n='d'+(i&3);put(c,n,x,y+14*u*u,[4.6,5,5.2,4.2][i&3],a,(i&1?.35:-.3));return true}
    if(X.b?EARTH.has(p.col):X.l&&p.col=='#b8a888'/* the dust behind a dash */){put(c,i&3?'b3':'dust0',x,y,i&3?10:17,(i&3?.9:.5)*a,i);return true}return false};

  /* ---------- m: the air ---------- */
  let calm=1;X.air=(c,list,o)=>{X.nk=o.nk;calm=cl(0,1,calm+(o.fight?-o.dt*2.5:o.dt*.5));if(calm<.02)return;c.save();c.globalCompositeOperation='source-over';const n=o.desert?14:10,W=o.W,H=o.H;
    for(let k=0;k<n;k++){const m=list[k];if(o.desert){const x=((m.x*W+o.time*46*m.s-o.cx*.6*m.s)%(W+60)+W+60)%(W+60)-30,y=((m.y*H+Math.sin(o.time*.8+m.p)*9+o.time*5*m.s-o.cy*.6*m.s)%H+H)%H;put(c,'sand',x,y,15+9*m.s,calm*(.5+.25*Math.sin(o.time*1.3+m.p))*(1-.5*o.nk),.12)}
      else{const x=((m.x*W+Math.sin(o.time*.3+m.p)*40-o.cx*.6*m.s)%W+W)%W,y=((m.y*H+o.time*5*m.s-o.cy*.6*m.s)%H+H)%H;put(c,'b3',x,y,7+3*m.s,calm*.3*(1-.4*o.nk),m.p+o.time*.3)}}c.restore()};

  /* ---------- b: blows ---------- */
  /* the hero is struck: a scuff on the side the blow came from, never over the face, at most two at a time */
  const HB=[];X.hurt=(dx,dy,big)=>{if(!X.b||HB.length>1||HB.length&&HB[HB.length-1].t<.07)return;const l=Math.hypot(dx,dy)||1;HB.push({t:0,dx:dx/l,dy:dy/l,big,i:HB.n=(HB.n||0)+1})};
  X.heroFx=(c,dt,x,y)=>{if(LAST.length){X.wx=x;for(let i=LAST.length-1;i>=0;i--){const f=LAST[i];f.t+=dt;const u=f.t/(.7+.05*f.i);if(u>=1){LAST.splice(i,1);continue}/* after the landing the last flecks sink and go out one by one */X.fleck(c,x+f.x*(1+.35*u),y-f.z*(1-u)*.9-2,f.s*(1-.4*u),f.a*(1-u),f.i,{col:f.w.col,t:0},y)}}if(!HB.length&&!SP.length)return;c.save();
    for(let i=HB.length-1;i>=0;i--){const f=HB[i];f.t+=dt;const L=f.big?.22:.18,u=f.t/L;if(u>=1){HB.splice(i,1);continue}const px=x+f.dx*7,py=y-19+f.dy*5,e=out(u);put(c,'scuff',px,py,(f.big?26:21)*(.75+.25*e),u<.45?1:1-(u-.45)/.55,f.i*.7);
      for(let k=0;k<2;k++){const an=Math.atan2(f.dy,f.dx)+(k?-.8:.6),r=5+13*e;put(c,k?'b0':'b3',px+Math.cos(an)*r,py+Math.sin(an)*r*.8-5*u+14*u*u,k?6:9,1-u,f.i+u*4)}}
    for(let i=SP.length-1;i>=0;i--){const f=SP[i];f.t+=dt;const u=f.t/.3;if(u>=1){SP.splice(i,1);continue}if(X.h){hSplash(c,x,y-22,f.an,u,f.s||(f.s=1+x%97));continue}const w=22+12*out(u);put(c,u<.4?'sp0':'sp1',x-Math.cos(f.an)*6,y-20-Math.sin(f.an)*5+6*u*u,w,u<.5?1:2-2*u,f.an+.5,.28,.7,Math.cos(f.an)<0?-1:1)}c.restore()};
  /* a sword cut from a to b: the painted sliver uncovers along its way (q0..q1 of its length shows). heavy = the wide one */
  X.cut=(c,ax,ay,bx,by,sag,q0,q1,a,heavy,w)=>{const n=heavy?'cut1':'cut0',t=T[n],L=Math.hypot(bx-ax,by-ay)*1.4;if(q1<=q0)return;const k=L/t[2],an=Math.atan2(by-ay,bx-ax);c.save();c.globalCompositeOperation='source-over';c.globalAlpha=a;c.translate((ax+bx)/2,(ay+by)/2);c.rotate(an);c.scale(k,(sag<0?-1:1)*k*w);
    /* a thin old-gold echo a step behind the steel */
    {const g=tinted(n,'#d09a34'),p=Math.max(0,q0-.18);c.globalAlpha=a*.7;c.drawImage(g,t[2]*p,0,t[2]*(q1-p),t[3],-t[2]/2+t[2]*p,-t[3]*.55+6/k,t[2]*(q1-p),t[3]);c.globalAlpha=a}
    c.drawImage(im,t[0]+t[2]*q0,t[1],t[2]*(q1-q0),t[3],-t[2]/2+t[2]*q0,-t[3]*.55,t[2]*(q1-q0),t[3]);c.restore()};
  X.stab=(c,x,y,an,w,a)=>{c.save();c.globalCompositeOperation='source-over';put(c,'stab',x,y,w,a,an,.62,.5);c.restore()};
  /* where the steel meets the body: broken light, then grit falling at the feet */
  X.burst=(c,x,y,an,w,u)=>{c.save();c.globalCompositeOperation='source-over';put(c,'burst',x,y,w*(.7+.35*out(u)),u<.4?1:1-(u-.4)/.6,an,.3,.55,Math.cos(an)<0?-1:1);c.restore()};

  /* ---------- r: magic circles ---------- */
  /* a painted ring lying on the ground, its strands running at radius r (px) on average; rot turns it, sy -1 mirrors it */
  const TINT=new Map();function tinted(n,col){const k=n+col;let c=TINT.get(k);if(c)return c;const t=T[n];c=document.createElement('canvas');c.width=t[2];c.height=t[3];const g=c.getContext('2d');g.drawImage(im,t[0],t[1],t[2],t[3],0,0,t[2],t[3]);
    if(col=='venom'||col=='bolt'){/* venom: the same picture in a clear light green; bolt: a crack redrawn as blue-white current */const V=col=='venom',d=g.getImageData(0,0,t[2],t[3]),b=d.data;for(let i=0;i<b.length;i+=4){if(V){const m=(b[i]+b[i+1]+b[i+2])/330+.12;b[i]=Math.min(190,128*m);b[i+1]=Math.min(208,156*m);b[i+2]=Math.min(120,70*m);b[i+3]=Math.min(255,b[i+3]*1.3)}else{const h=cl(0,1,(b[i]-b[i+1]*1.24-4)/30);b[i]=150+105*h;b[i+1]=205+50*h;b[i+2]=255;b[i+3]*=h}}g.putImageData(d,0,0)}else if(col=='dark'){g.globalCompositeOperation='source-in';g.fillStyle='#2a1608';g.fillRect(0,0,t[2],t[3])}else if(col){g.globalCompositeOperation='color';g.fillStyle=col;g.fillRect(0,0,t[2],t[3]);g.globalCompositeOperation='destination-in';g.drawImage(im,t[0],t[1],t[2],t[3],0,0,t[2],t[3])}TINT.set(k,c);return c}
  /* the same strands in dark brown just below: the ring stays readable on pale sand without any glow */
  function ring(c,n,col,x,y,r,rot,a,sy=1,sh=.55){if(a<=.01||r<1)return;if(sh)ring(c,n,'dark',x,y+1.3,r,rot,a*sh,sy,0);const G=RING[n],k=r/G[2];c.save();c.translate(x,y);c.scale(1,.5);c.rotate(rot);c.scale(k,k*sy);c.globalAlpha=a>1?1:a;c.drawImage(tinted(n,col),-G[0],-G[1]);if(col!='dark'&&n=='gold'){c.globalCompositeOperation='lighter';c.globalAlpha*=.25;c.drawImage(tinted(n,col),-G[0],-G[1])}c.restore()}
  /* lightning keeps its circle but jumps: one of eight stands every 70 ms, now and then half gone. t since it opened, left till it ends */
  X.storm=(c,x,y,r,t,left,seed)=>{const f=Math.floor(t/.07)+(seed|0),k=Math.floor(hash(f)*8),op=out(cl(0,1,t/.22)),en=cl(0,1,left/.3),a=op*en*(hash(f+7)<.16?.5:.8+.2*hash(f+3));c.save();c.globalCompositeOperation='source-over';
    ring(c,'arc','',x,y,r*(.72+.28*op),(k&3)*1.5708+.25,a,k&4?-1:1);c.restore()};
  /* the small one at the caster's feet and the wave that opens the storm */
  X.spark=(c,x,y,r,u,seed)=>{const f=Math.floor(u*8)+(seed|0),k=Math.floor(hash(f)*8);c.save();c.globalCompositeOperation='source-over';ring(c,'arc','',x,y,r,(k&3)*1.5708,Math.min(1,u*8)*(1-u),k&4?-1:1);c.restore()};
  /* option z: three to five uneven branches of current run out from the landing point and die away; each bolt has its own */
  X.jolt=(c,x,y,u,seed,big)=>{if(u>=1)return;const T0=T.l0,S=tinted('l0','bolt'),n=big?5:3,o=out(cl(0,1,u/.35)),a=u<.4?1:1-(u-.4)/.6;c.save();c.globalCompositeOperation='source-over';for(let i=0;i<n;i++){const an=i*6.283/n+hash(seed+i)*1.1,L=(big?58:42)*(.6+.7*hash(seed+i+20)),s0=(hash(seed+i+40)*.55*T0[2])|0,sw=T0[2]*.4,k=L/sw;c.save();c.translate(x,y);c.scale(1,.5);c.rotate(an);c.globalAlpha=a*(hash(Math.floor(u*9)+i+seed)<.2?.45:1);c.scale(k,k*3*(i&1?1:-1));c.drawImage(S,s0,0,sw*o,T0[3],0,-T0[3]/2,sw*o,T0[3]);c.restore()}c.restore()};
  /* teleport: strands gather under the feet, turn faster and climb; half of the climbing turns stand behind the hero, half before. On arrival they come down and come apart */
  const col=c=>/^#(b78cff|7fe0a0)$/i.test(c)?'':c;/* the two scrolls: old gold. Stairs and towers keep the colour of their place */
  X.tone=c=>col(c)||'#e8c070';
  X.warpBack=(c,x,y,out0,u,t,w)=>{const C=col(w.col),e=out(cl(0,1,u/.4)),a=(out0?Math.min(1,u/.2):1-cl(0,1,(u-.25)/.75))*.92,R=out0?14+18*e:32+20*out(u);c.save();c.globalCompositeOperation='source-over';
    ring(c,'gold',C,x,y,R,t*2.6,a);ring(c,'gold',C,x,y,R*.62,-t*3.4+1,a*.7,-1);climb(c,x,y,out0,u,t,C,0);c.restore()};
  X.warpFront=(c,x,y,out0,u,t,w)=>{X.wx=x;if(out0)LAST.length=0;const C=col(w.col);c.save();c.globalCompositeOperation='source-over';climb(c,x,y,out0,u,t,C,1);c.restore()};
  /* behind the body the turns climb to the head, thinner than before; in front they stop at the belt, so head, chest and arms stay in sight */
  function climb(c,x,y,out0,u,t,C,front){for(let i=0;i<3;i++){const v=out0?cl(0,1,u*1.5-.25-i*.2):cl(0,1,1-u*1.35-i*.12);if(v<=0||v>=1)continue;const z=62*v,r=27-8*v,a=Math.min(.6,Math.sin(v*Math.PI)*1.1)*(front?cl(0,1,(20-z)/8):1);if(a<=.01)continue;c.save();c.beginPath();front?c.rect(x-60,y-z,120,60):c.rect(x-60,y-z-60,120,60);c.clip();ring(c,'gold',C,x,y-z,r,t*(3.4+i*.5)+i*2.1,a,1,.4);c.restore()}}
  /* flecks of the same gold instead of round lights */
  const LAST=[];X.fleck=(c,x,y,s,a,i,w,gy)=>{const z=gy-y;if(z>18&&z<56&&Math.abs(x-X.wx)<11)a*=.25;/* not over chest and face */if(w.t>1.3&&LAST.length<14&&!LAST.some(f=>f.i==i))LAST.push({i,x:x-X.wx,z,s,a:Math.max(.55,a),w,t:0});c.save();c.globalCompositeOperation='source-over';const C=col(w.col)||'#e0b75c',S=tinted('b2',C),h=s*2.6;c.globalAlpha=a>1?1:a;c.translate(x,y);c.rotate(-1.1+(i%3)*.25);c.drawImage(S,-h/2,-h*.22,h,h*.44);c.restore()};
  if(want&&want!=='0')load()})();
