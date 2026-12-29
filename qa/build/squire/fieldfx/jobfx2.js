/* 손맛 온라인 · 10레벨 전직 무대 (fieldfx/jobfx2.js, 기본 OFF, ?jobfx=2 일 때만)
   전직한 사람의 화면에만 나오는 큰 연출입니다. 승인된 캐릭터 그림(portrait/img2)을 그대로 쓰고 새 그림은 만들지 않습니다.
     0.0~1.2초 주위가 어두워지고 견습 모험가가 서 있음. 발밑에 직업 마법진이 그려짐
     1.2~2.2초 빛의 고리가 발끝에서 머리까지 올라가며 몸에 빛이 차오름
     2.2~2.5초 빛 속에서 견습의 윤곽이 새 직업의 윤곽으로 바뀜
     2.5~3.2초 발끝부터 새 갑옷과 옷이 드러남
     3.2~4.9초 직업별 완성 효과, 직업 이름, 견습 시절 장비와 새로 얻은 것
     그 뒤    "모험 계속하기"를 누를 때까지 머무름. 누르면 필드에서 jobfx.js의 완료 자세와 파동으로 이어짐
   지키는 것: 전직과 저장은 index.html pickCls가 이미 끝낸 뒤라 여기서 꺼지거나 끊겨도 결과가 그대로임.
     게임은 멈추지 않으므로 공격받아 체력이 줄면 바로 닫고 조작을 돌려줌. 그림을 못 읽으면 jobfx.js 연출만 나옴.
     흐림, 뿌연 막, 화면 전체 번쩍임을 쓰지 않음. 화면이나 탭을 한 번 누르면 완성 장면으로 건너뜀. */
(function(){'use strict';
const J=window.JOBFX;if(!J||!/[?&]jobfx=2\b/.test(location.search)){window.JOBST=null;return}
const T_CIRC=.5,T_FILL=1.2,T_MORPH=2.2,T_SHOW=2.5,T_DONE=3.2,T_TEXT=3.85,T_END=4.9;
const IMG_H=1200,FOOT=1190,HEAD=138;/* 그림 속 발끝과 머리끝 높이 */
const DARK={knight:'#8a5a12',elf:'#146a44',mage:'#4a35ab'};
let clock=()=>performance.now()/1000;
const cl=x=>x<0?0:x>1?1:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},eo=x=>1-Math.pow(1-cl(x),3);
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};

/* ---------- approved portraits ---------- */
const IM={};
function load(k){return IM[k]||(IM[k]=new Promise((ok,no)=>{const im=new Image();im.decoding='async';im.onload=()=>(im.decode?im.decode():Promise.resolve()).then(()=>ok(im),()=>ok(im));im.onerror=()=>{delete IM[k];no(new Error(k))};im.src=`portrait/img2/${k}.webp?v=1`}))}
function pre(g){g=g=='f'?'f':'m';for(const c of['squire','knight','elf','mage'])load(c+'_'+g).catch(()=>{})}

/* ---------- page parts ---------- */
const css=document.createElement('style');css.textContent=`@font-face{font-family:'SonmatJob';src:url(qa/build/squire/fonts/songmyung-job.woff2) format('woff2');font-display:swap}
#jobSt{position:fixed;inset:0;z-index:9000;background:rgba(7,8,13,.9);opacity:0;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;color:#efe6d0}
#jobSt canvas{position:absolute;inset:0;width:100%;height:100%}
#jobSt .tx{position:absolute;display:flex;flex-direction:column;align-items:flex-start;justify-content:center}
#jobSt .tx>*{opacity:0}
#jobSt .k{font-size:15px;color:#d8ccb0}#jobSt h2{margin:2px 0 0;font:400 64px/1.2 'SonmatJob','Gowun Batang',serif;letter-spacing:.06em;color:var(--jc);text-shadow:0 2px 0 #0b0906;white-space:nowrap}
#jobSt .ln{height:1px;width:min(300px,100%);background:var(--jc);margin:8px 0 12px}
#jobSt .way{font-size:16px;margin:0 0 14px}
#jobSt dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:5px 16px;font-size:15px;line-height:1.45}#jobSt dt{color:#c3b491;white-space:nowrap}#jobSt dd{margin:0;color:#E8DEC5;word-break:keep-all}
#jobSt button{margin-top:20px;font:700 16px/1.2 inherit;font-family:inherit;min-height:48px;min-width:200px;padding:8px 26px;border-radius:9px;border:1px solid #ffd876;background:#5a3f12;color:#fff0c4;cursor:pointer}#jobSt button:not(.v){pointer-events:none}
@media (max-height:540px){#jobSt h2{font-size:46px}#jobSt .ln{margin:4px 0 8px}#jobSt .way{font-size:14px;margin-bottom:8px}#jobSt dl{font-size:14px;gap:2px 14px}#jobSt .k{font-size:14px}#jobSt button{margin-top:12px;min-height:44px}}
@media (orientation:portrait){#jobSt .tx{align-items:center;justify-content:flex-start}#jobSt h2{font-size:min(56px,14vw);margin-right:-.06em}}`;document.head.appendChild(css);
try{document.fonts.load("400 64px 'SonmatJob'",'여명기사')}catch(e){}
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let S=null;

/* ---------- opening ---------- */
const start0=J.start;
J.start=function(ent,o){const i=o.info,gd=o.neu&&o.neu.g=='f'?'f':'m';if(!i||S)return start0.apply(J,arguments);
  const field=at=>start0.call(J,ent,{...o,info:null,old:at?null:o.old,at,snd:at?null:o.snd,done:at?null:o.done/* 무대에서 이미 알려 줬으므로 작은 알림은 띄우지 않음 */});
  const s=S={cls:o.cls,o,i,field,p:J.PAL[o.cls],hp0:i.hp(),t0:-1,open:true,fired:{},seed:Math.floor(Math.random()*997)};
  /* 그림이 1.5초 안에 오지 않으면 필드 연출만 보여 준다 */
  Promise.race([Promise.all([load('squire_'+gd),load(o.cls+'_'+gd)]),new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),1500))])
    .then(a=>{if(S===s)open(s,a)}).catch(()=>{if(S===s){if(s.box)s.box.remove();removeEventListener('resize',size);removeEventListener('keydown',key,true);S=null;field(0)}});
  return true};
function open(s,[a,b]){s.a=a;s.b=b;const d=s.box=el('div');d.id='jobSt';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',s.p.nm+' 전직');d.style.setProperty('--jc',s.p.txt);
  s.cv=el('canvas');s.g=s.cv.getContext('2d');const t=s.tx=el('div','tx'),i=s.i,dl=el('dl');
  const row=(k,v)=>{if(v)dl.append(el('dt','',k),el('dd','',v))};row('견습 시절 무기',i.had);row('새로 받은 무기',i.got);row('새로 배운 기술',i.sk);
  s.btn=el('button','','모험 계속하기');s.btn.type='button';
  t.append(el('div','k',`레벨 ${i.lv} · 견습 모험가 ${i.nm}`),el('h2','',s.p.nm),el('div','ln'),el('p','way',`이제부터 ${s.p.nm}의 길을 걷습니다.`),dl,s.btn);
  d.append(s.cv,t);document.body.append(d);
  /* 게임으로 터치와 클릭이 새지 않게 막는다 */
  for(const e of['pointerdown','pointerup','pointermove','mousedown','mouseup','click','touchstart','touchmove','touchend','wheel','contextmenu'])d.addEventListener(e,v=>{v.stopPropagation();if(e=='contextmenu')v.preventDefault()},{passive:e!='contextmenu'});
  d.addEventListener('click',v=>{if(v.target===s.btn)close();else skip()});
  addEventListener('keydown',key,true);addEventListener('resize',size);s.t0=clock();
  size(()=>{s.t0=clock();if(matchMedia('(prefers-reduced-motion:reduce)').matches)skip(true);frame()})}
function key(e){if(!S)return;if(/^F(5|11|12)$/.test(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;e.stopImmediatePropagation();e.preventDefault();if(e.repeat)return;
  if(/^(Enter| |Escape)$/.test(e.key)){if(clock()-S.t0>=T_END)close();else skip()}}
function skip(now){const s=S;if(!s)return;const t=clock()-s.t0;if(t>=T_DONE||!now&&t<.6)return;s.t0=clock()-T_DONE;s.fired.jobA=s.fired.jobB=1}
function close(){const s=S;if(!s)return;S=null;removeEventListener('keydown',key,true);removeEventListener('resize',size);s.box.style.pointerEvents='none';s.box.style.transition='opacity .35s';s.box.style.opacity=0;setTimeout(()=>s.box.remove(),380);s.field(2.3)}

/* ---------- sizes: every picture is baked once at the exact screen pixels, so nothing is stretched while it moves ---------- */
function bake(im,z,f){const c=el('canvas');c.width=Math.ceil(im.width*z);c.height=Math.ceil(IMG_H*z);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);if(f){g.globalCompositeOperation='source-atop';f(g,c,im)}return c}
function size(then){const s=S;if(!s||!s.box)return;const W=innerWidth,H=innerHeight,tall=H>W;let q=Math.min(3,devicePixelRatio||1);q=Math.min(q,Math.sqrt(3.6e6/(W*H)));q=Math.max(1,q);
  s.W=W;s.H=H;s.q=q;s.tall=tall;s.cv.width=Math.round(W*q);s.cv.height=Math.round(H*q);
  s.h=tall?Math.min(H*.5,W*1.15):Math.min(H*.86,660);s.fy=tall?H*.53:H*.5+s.h*.455;s.dx=tall?0:Math.min(W*.2,230);
  const z=s.h/IMG_H*q,p=s.p,D=DARK[s.cls],sil=(g,c)=>{const l=g.createLinearGradient(0,HEAD*z,0,c.height);l.addColorStop(0,`rgb(${p.l})`);l.addColorStop(.45,`rgb(${p.c})`);l.addColorStop(1,D);g.globalAlpha=.9;g.fillStyle=l;g.fillRect(0,0,c.width,c.height)},
    /* charged with the class colour, but the folds and buckles of the painting stay visible */
    tint=(g,c,im)=>{g.globalCompositeOperation='color';g.fillStyle=`rgb(${p.c})`;g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='overlay';g.globalAlpha=.6;g.fillStyle=`rgb(${p.l})`;g.fillRect(0,0,c.width,c.height);
      /* these two blends paint the empty part too: cut back to the figure */g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(im,0,0,c.width,c.height)};
  s.R=s.h*.31;const todo=[()=>s.A=bake(s.a,z),()=>s.B=bake(s.b,z),()=>s.As=bake(s.a,z,sil),()=>s.Bs=bake(s.b,z,sil),()=>s.At=bake(s.a,z,tint),()=>s.Bt=bake(s.b,z,tint),()=>s.circ=J.bakeCirc(s.cls,s.R*2*q/256)];
  const X=s.tx.style;if(tall){X.left='16px';X.right='16px';X.top=s.fy+s.R*.3+18+'px';X.bottom='12px'}else{X.left=W/2-s.dx+s.h*.29+22+'px';X.right='16px';X.top='0';X.bottom='0'}
  /* one picture a frame at the opening, so the phone does not stop for all seven at once; a resize redraws them together */
  if(typeof then=='function')(function next(){if(S!==s)return;const f=todo.shift();if(!f)return then();f();requestAnimationFrame(next)})();else todo.forEach(f=>f())}

/* ---------- drawing ---------- */
let g=null;
/* a whole figure, feet on the ground line. Drawn on whole device pixels */
function fig(s,c,x,a){if(a<=0)return;const z=s.h/IMG_H*s.q;g.globalAlpha=Math.min(1,a);g.drawImage(c,Math.round(x*s.q-c.width/2),Math.round(s.fy*s.q-FOOT*z))}
/* the ring of light at height f (0 = feet, 1 = over the head): two figures meet along its front edge, so the change wraps round the body */
const ringAt=(s,f)=>({y:s.fy+s.h*.01-s.h*(FOOT-HEAD+45)/IMG_H*f,rx:s.R*(.98-.12*f),ry:s.R*.2});
function split(s,x,f,low,high){const q=s.q,e=ringAt(s,f),B=1e4;for(const dn of[0,1]){g.save();g.beginPath();g.moveTo((x-e.rx)*q,e.y*q);g.ellipse(x*q,e.y*q,e.rx*q,e.ry*q,0,Math.PI,0,true);g.lineTo(B,e.y*q);g.lineTo(B,dn?B:-B);g.lineTo(-B,dn?B:-B);g.lineTo(-B,e.y*q);g.closePath();g.clip();(dn?low:high)();g.restore()}}
function halo(s,x,f,side){if(f<=0||f>=1)return;const e=ringAt(s,f),a=Math.min(1,f*8,(1-f)*8)*(side<0?.55:1),h=side<0;for(const[w,c]of[[4,`rgba(${s.p.c},.55)`],[1.6,`rgb(${s.p.l})`]]){g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,e.y,e.rx,e.ry,0,h?Math.PI:0,h?2*Math.PI:Math.PI);g.stroke()}}
function star(x,y,r,a,col){if(a<=.01||r<=0)return;g.globalAlpha=Math.min(1,a);g.fillStyle=col;g.beginPath();for(let i=0;i<8;i++){const b=i*Math.PI/4-Math.PI/2,k=i%2?r*.16:r;g.lineTo(x+Math.cos(b)*k,y+Math.sin(b)*k)}g.fill()}
function leaf(x,y,r,rot,a,i){if(a<=.01)return;g.save();g.globalAlpha=Math.min(1,a);g.translate(x,y);g.rotate(rot);g.fillStyle=['#6fdc8e','#c8e86a','#3fb874'][i%3];g.strokeStyle='#10341c';g.lineWidth=1;g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(-r*.1,-r*.7,r,0);g.quadraticCurveTo(-r*.1,r*.7,-r,0);g.fill();g.stroke();g.beginPath();g.moveTo(-r*.8,0);g.lineTo(r*.7,0);g.stroke();g.restore()}
function ring(s,x,r,w,a,col){if(a<=.01)return;g.globalAlpha=a;g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.ellipse(x,s.fy,r,r*.3,0,0,6.2832);g.stroke()}

/* the class's own finish. side -1 = behind the figure, 1 = in front */
function motif(s,x,t,side){const u=t-T_DONE,p=s.p,c=`rgb(${p.c})`,l=`rgb(${p.l})`,h=s.h,cy=s.fy-h*.5,lite=s.i.lite();if(u<0)return;
  if(s.cls=='knight'){
    if(side<0){/* dawn: thin rays opening behind the shoulders, staying faintly */
      const n=lite?16:24,k=eo(u/.6),keep=.28+.72*(1-sm(.5,1.4,u));g.fillStyle=c;for(let i=0;i<n;i++){const a=Math.PI+(i+.5)/n*Math.PI,r0=h*.3,r1=r0+h*(i%2?.13:.24)*k,w=i%2?.006:.011;g.globalAlpha=keep*(i%2?.7:.95);g.beginPath();g.moveTo(x+Math.cos(a-w)*r0,cy+Math.sin(a-w)*r0);g.lineTo(x+Math.cos(a)*r1,cy+Math.sin(a)*r1);g.lineTo(x+Math.cos(a+w)*r0,cy+Math.sin(a+w)*r0);g.fill()}}
    else{/* a glint running down the drawn blade */
      const v=(u-.25)/.55;if(v>0&&v<1){const f=s.o.neu.g=='f',x0=f?-.085:-.005,y0=f?.40:.42,x1=f?.13:.19,y1=f?.055:.06;star(x+h*(x0+(x1-x0)*v),s.fy-h*(y0+(y1-y0)*v),h*.05*Math.sin(v*Math.PI),1,'#fffdf2')}}}
  else if(s.cls=='elf'){/* leaves carried round the figure, then drifting down */
    const n=lite?14:22;for(let i=0;i<n;i++){const th=hash(s.seed+i)*6.28+u*(1.9-1.2*sm(.4,2,u))+eo(u/1.2)*3,sn=Math.sin(th);if((sn<0?-1:1)!=side)continue;const r=h*(.2+.2*hash(s.seed+i*3))*eo(u/.5),fall=((hash(s.seed+i*7)+u*.05)%1),y=s.fy-h*(.04+.86*(1-fall));
      leaf(x+Math.cos(th)*r,y+sn*r*.2,h*(.016+.012*hash(s.seed+i*5)),th*1.4+i,sm(0,.25,u)*Math.min(1,fall*8,(1-fall)*8)*(side<0?.7:1),i)}
    /* the gust that brings them: thin arcs climbing round the body */
    if(u<1.5)for(let k=0;k<3;k++){const v=(u-k*.12)/1.1;if(v<=0||v>=1)continue;const a0=v*7+k*2.1,rx=h*(.3+.06*k),yy=s.fy-h*(.1+.75*v);g.strokeStyle=k?c:l;g.lineWidth=k?2:1.4;g.globalAlpha=Math.sin(v*Math.PI);g.beginPath();let on=0;for(let q=0;q<=14;q++){const a=a0+q/14*2.2;if((Math.sin(a)<0?-1:1)!=side){on=0;continue}g[on?'lineTo':'moveTo'](x+Math.cos(a)*rx,yy+Math.sin(a)*rx*.22);on=1}g.stroke()}}
  else if(side<0){/* a constellation drawn behind the mage, star by star */
    const q=[[-.31,.52],[-.36,.72],[-.24,.86],[-.05,.98],[.12,.93],[.22,.82],[.265,.64],[.23,.46]];g.strokeStyle=c;g.lineWidth=1.2;
    for(let i=0;i<q.length;i++){const v=eo((u-i*.07)/.25);if(v<=0)break;const a=x+q[i][0]*h,b=s.fy-q[i][1]*h;if(i){const m=x+q[i-1][0]*h,n=s.fy-q[i-1][1]*h;g.globalAlpha=.6;g.beginPath();g.moveTo(m,n);g.lineTo(m+(a-m)*v,n+(b-n)*v);g.stroke()}}
    for(let i=0;i<q.length;i++){const v=eo((u-i*.07)/.25);star(x+q[i][0]*h,s.fy-q[i][1]*h,h*(i%3?.016:.026)*v*(1+.15*Math.sin(t*2.4+i*1.7)),v,l)}}}

function paint(s,t){g=s.g;const q=s.q,p=s.p,h=s.h,l=`rgb(${p.l})`,c=`rgb(${p.c})`,x=s.W/2-s.dx*sm(T_DONE+.3,T_DONE+.85,t),lite=s.i.lite();
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,s.cv.width,s.cv.height);
  const px=(f)=>{g.setTransform(1,0,0,1,0,0);f();g.setTransform(q,0,0,q,0,0)};g.setTransform(q,0,0,q,0,0);g.lineCap='round';
  /* the class circle on the ground, drawn round once */
  const sw=eo((t-T_CIRC)/.9);if(sw>0){const R=s.R*(1+.06*Math.max(0,1-Math.abs(t-T_DONE)/.35));g.save();g.translate(x,s.fy);g.scale(1,.3);if(sw<1){g.beginPath();g.moveTo(0,0);g.arc(0,0,R*1.1,-1.571,-1.571+sw*6.2832);g.closePath();g.clip()}g.rotate(t*.12);g.globalAlpha=.6+.4*sm(T_FILL,T_MORPH,t)*(1-.35*sm(T_DONE+.6,T_END,t));g.drawImage(s.circ,-R,-R,R*2,R*2);g.restore();
    if(sw<1){const a=-1.571+sw*6.2832;star(x+Math.cos(a)*s.R*.94,s.fy+Math.sin(a)*s.R*.28,h*.022,1,l)}}
  /* finishing waves */
  if(t>T_DONE)for(let i=0;i<2;i++){const v=(t-T_DONE-i*.14)/.8;if(v>0&&v<1)ring(s,x,s.R*(1+eo(v)*1.5),3*(1-v)+.8,(1-v)*.95,i?l:c)}
  motif(s,x,t,-1);
  /* light climbing round the figure; the far half is drawn first */
  const climb=side=>{const n=lite?18:30;g.fillStyle=l;for(let i=0;i<n;i++){const t0=T_CIRC+.4+hash(s.seed+i)*1.7,u=(t-t0)/.95;if(u<=0||u>=1)continue;const th=hash(s.seed+i*7)*6.28+u*3.2,sn=Math.sin(th);if((sn<0?-1:1)!=side)continue;const r=s.R*(.95-.55*u),X=x+Math.cos(th)*r,Y=s.fy+sn*r*.3-u*u*h*.82,k=Math.sin(u*Math.PI);
    g.globalAlpha=k*(side<0?.6:1);g.fillRect(X-.75,Y,1.5,h*.035*(.5+u));if(i%4==0)star(X,Y,h*.012,k,l)}};
  const up=t<T_MORPH?sm(T_FILL,T_MORPH-.1,t):t>T_SHOW?sm(T_SHOW,T_DONE,t):0;
  climb(-1);halo(s,x,up,-1);
  /* the figure */
  if(t<T_MORPH){const a=sm(.1,.55,t),w=sm(T_MORPH-.3,T_MORPH,t);px(()=>{if(up<=0)fig(s,s.A,x,a);else if(up>=1)fig(s,s.At,x,1);else split(s,x,up,()=>fig(s,s.At,x,1),()=>fig(s,s.A,x,a));fig(s,s.As,x,w)})}
  else if(t<T_SHOW){const v=sm(T_MORPH,T_SHOW-.04,t);px(()=>{fig(s,s.As,x,1-v*v);fig(s,s.Bs,x,Math.min(1,v*1.6))})}
  else px(()=>{const w=1-sm(T_SHOW,T_SHOW+.4,t);if(up>=1)fig(s,s.B,x,1);else split(s,x,up,()=>fig(s,s.B,x,1),()=>{fig(s,s.Bt,x,1);fig(s,s.Bs,x,w)})});
  halo(s,x,up,1);
  if(up>0&&up<1){const e=ringAt(s,up);for(let i=0;i<(lite?5:9);i++){const n=Math.floor(t*12),k=hash(s.seed+i+n*13),th=k*Math.PI;star(x+Math.cos(th)*e.rx,e.y+Math.sin(th)*e.ry-h*.03*hash(k*99+i),h*.018*hash(k*31+i),1,l)}}
  climb(1);motif(s,x,t,1);
  /* a few sparks keep rising from the circle while the player looks */
  if(t>T_DONE+.6){const n=lite?6:10;g.fillStyle=l;for(let i=0;i<n;i++){const u=(t*.28+hash(s.seed+i*9))%1,a=hash(s.seed+i*4)*6.28;g.globalAlpha=Math.sin(u*Math.PI)*.8*sm(T_DONE+.6,T_DONE+1.2,t);g.fillRect(x+Math.cos(a)*s.R*.9-.75,s.fy+Math.sin(a)*s.R*.27-u*h*.3,1.5,h*.014)}}}
let odd=0;
function frame(){const s=S;if(!s||!s.box)return;const t=clock()-s.t0;
  if(s.i.hp()<s.hp0-.5){close();return}s.hp0=Math.min(s.hp0,s.i.hp());
  const f=(k,w)=>{if(t>=w&&!s.fired[k]){s.fired[k]=1;try{s.o.snd&&s.o.snd(k)}catch(e){}}};f('jobA',.45);f('jobB',T_MORPH-.03);f('job'+s.cls[0].toUpperCase(),T_DONE-.05);
  const c=s.tx.children;s.box.style.opacity=cl(t/.35);
  for(let i=0;i<c.length;i++){const w=i==5?T_END:T_TEXT+[0,.12,.3,.5,.72][i],v=eo((t-w)/.4),y=c[i].style;c[i].classList.toggle('v',t>=w);y.opacity=v;y.transform=v<1?`translateY(${((1-v)*8).toFixed(1)}px)`:''}
  if(t<T_END+.3||(odd^=1))paint(s,t);requestAnimationFrame(frame)}
window.JOBST={pre,on:()=>!!S,close,setClock(f){clock=f||(()=>performance.now()/1000)}};
})();
