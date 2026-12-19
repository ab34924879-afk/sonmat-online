/* 손맛 온라인 · 몬스터 질감 보강 (mobfx.js)
   몬스터 3D 모델(부품 조립식)을 굽기 직전에 한 번 손봅니다. 모델 모양·크기·능력치는 건드리지 않아요.
   1) 재질마다 고유 질감을 셰이더로 그립니다(가죽 주름·땀구멍, 털 결, 비늘 판, 바위 균열, 뼈 잔금, 녹슨 금속, 때 묻은 천).
      좌표는 모델 자신의 공간이라 걸어도 무늬가 미끄러지지 않고, UV가 늘어난 자리에도 고르게 덮입니다.
   2) 부품이 맞닿는 곳(목, 어깨, 뿔 뿌리, 갑옷 밑)에 접촉 그림자를 넣어 도형을 붙여 놓은 느낌 대신 한 몸처럼 보이게 합니다.
   3) 발치로 갈수록 어두워지는 바닥 그늘, 위에서 떨어지는 차가운 윤곽광, 불씨처럼 일렁이는 발광부.
   전부 우리 손으로 짠 절차적 코드이며 외부 이미지·모델을 쓰지 않습니다.
   끄기: localStorage.setItem('af-mobfx','0') 후 새로고침. 셰이더는 몬스터 프레임을 구울 때만 돌기 때문에 게임 중 프레임 속도에는 영향이 없습니다. */
(function(){'use strict';
let OFF=false;try{OFF=localStorage.getItem('af-mobfx')==='0'}catch(e){}
if(OFF){window.MOBFX=null;return}
let LOW=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&innerWidth<1100);try{const q=localStorage.getItem('af-mobfx');if(q==='low')LOW=true;if(q==='full')LOW=false}catch(e){}

/* ---------- material kinds ---------- */
const PATCHED=new WeakSet();
const K={plain:0,skin:1,fur:2,scale:3,stone:4,bone:5,wrap:6,cloth:7,leather:8,metal:9,glow:10,gel:11,shell:12};
/* per kind: [map strength kept, bump depth (world units), vertex lump (world units), lump frequency, rim strength] */
const P={0:[.55,.0035,.004,5,.16],1:[.45,.005,.007,4.5,.17],2:[.5,.006,.006,6,.14],3:[.4,.006,.004,6,.2],4:[.35,.009,.016,3.2,.13],5:[.5,.004,.003,6,.16],
  6:[.5,.005,.004,5,.12],7:[.5,.004,.003,5,.1],8:[.5,.004,.003,5,.14],9:[.6,.0025,.0015,5,.3],10:[.8,0,0,5,0],11:[.9,.002,.003,4,.34],12:[.6,.003,.002,5,.24]};
function kindOf(m,TX){if(PATCHED.has(m)&&m.userData.mfxKind!=null)return m.userData.mfxKind;
  const map=m.map,em=m.emissive?(m.emissive.r+m.emissive.g+m.emissive.b):0;
  if(em>.15&&m.emissiveIntensity>=.5&&(m.color.r+m.color.g+m.color.b)<2)return K.glow;
  if(m.metalness>=.5)return K.metal;
  if(m.transparent&&m.opacity<.98)return K.gel;
  if(map&&TX){for(const[n,k]of[['hide',K.skin],['fur',K.fur],['scl',K.scale],['stone',K.stone],['bone',K.bone],['wrap',K.wrap],['rag',K.cloth],['cloth',K.cloth],['leather',K.leather],['mail',K.metal]])if(TX[n]&&map===TX[n])return k}
  if(m.roughness<=.42)return K.shell;
  return m.roughness>=.55?K.skin:K.plain}

/* ---------- shader pieces (own code) ---------- */
const NOISE=`
float mfxH(vec3 p){p=fract(p*vec3(.1213,.1371,.1097)+vec3(.37,.11,.73));p+=dot(p,p.zyx*31.7+19.19);return fract(p.x*p.y*41.3+p.z*(p.x+p.y)*23.1);}
float mfxN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(mfxH(i),mfxH(i+vec3(1.,0.,0.)),f.x),mix(mfxH(i+vec3(0.,1.,0.)),mfxH(i+vec3(1.,1.,0.)),f.x),f.y),
             mix(mix(mfxH(i+vec3(0.,0.,1.)),mfxH(i+vec3(1.,0.,1.)),f.x),mix(mfxH(i+vec3(0.,1.,1.)),mfxH(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
float mfxF(vec3 p){float a=.5,s=0.,w=0.;for(int i=0;i<MFX_OCT;i++){s+=a*mfxN(p);w+=a;p=p*2.07+vec3(1.7,9.2,3.1);a*=.5;}return s/w;}
float mfxR(vec3 p){float a=.5,s=0.,w=0.;for(int i=0;i<MFX_OCT;i++){float n=1.-abs(mfxN(p)*2.-1.);s+=a*n*n;w+=a;p=p*2.11+vec3(5.3,1.3,7.7);a*=.5;}return s/w;}
`;
const VORO=`
vec3 mfxV(vec3 p){vec3 i=floor(p),f=fract(p);float d1=8.,d2=8.,id=0.;
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(float(x),float(y),float(z)),c=i+g;
    vec3 o=vec3(mfxH(c),mfxH(c+17.3),mfxH(c+41.9))*.85+.075;vec3 r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=o.y;}else if(d<d2)d2=d;}
  return vec3(sqrt(d1),sqrt(d2),id);}
`;
const BUMP=`
vec3 mfxBump(vec3 sp,vec3 n,vec2 dh,float fd){vec3 sx=dFdx(sp),sy=dFdy(sp);vec3 r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*fd;
  vec3 g=sign(det)*(dh.x*r1+dh.y*r2);return normalize(abs(det)*n-g);}
`;
/* the look of each kind: sets mfxHt (relief 0..1), edits diffuseColor, mfxRo (roughness shift), mfxCav (cavity shade) */
const LOOK=`
  vec3 Q=vMfxP;float mfxHt=.5,mfxRo=0.,mfxCav=1.;vec3 dc=diffuseColor.rgb;
#if MFX_KIND==1
  float bl=mfxF(Q*3.1),wr=mfxR(Q*13.+bl*1.5),po=mfxN(Q*46.);
  mfxHt=wr*.62+po*.24+bl*.14;
  dc*=mix(.8,1.08,bl);dc=mix(dc,dc*vec3(.74,.6,.52),smoothstep(.6,.85,bl)*.45);dc=mix(dc,dc*vec3(1.12,1.05,.9),smoothstep(.5,.85,wr)*.25);
  mfxCav=mix(.62,1.,smoothstep(.12,.55,wr));mfxRo=(po-.5)*.22-wr*.08;
#elif MFX_KIND==2
  float cl=mfxF(Q*4.3),st=mfxN(vec3(Q.x*62.,Q.y*7.+cl*3.,Q.z*62.)),st2=mfxN(vec3(Q.x*31.,Q.y*4.,Q.z*31.)+9.);
  mfxHt=st*.6+st2*.25+cl*.15;
  dc*=mix(.55,1.18,st*.7+st2*.3);dc*=mix(.8,1.08,cl);dc=mix(dc,dc*vec3(1.15,1.08,.95),smoothstep(.7,.95,st)*.4);
  mfxCav=mix(.6,1.,smoothstep(.2,.65,st*.6+cl*.4));mfxRo=.12;
#elif MFX_KIND==3
  vec3 v=mfxV(Q*vec3(15.,18.,15.));float ed=v.y-v.x,dome=1.-smoothstep(0.,.55,v.x);
  mfxHt=smoothstep(0.,.14,ed)*.65+dome*.35;
  dc*=mix(.88,1.08,v.z);dc*=mix(.6,1.,smoothstep(0.,.14,ed));dc=mix(dc,dc*vec3(1.1,1.08,.92),dome*.3);
  mfxCav=mix(.6,1.,smoothstep(0.,.12,ed));mfxRo=-dome*.18+(1.-smoothstep(0.,.1,ed))*.2;
#elif MFX_KIND==4 && defined(MFX_LOW)
  float ck=smoothstep(.82,.97,mfxR(Q*7.)),gr=mfxF(Q*24.),bl=mfxF(Q*3.5);
  mfxHt=(1.-ck)*.6+gr*.4;dc*=mix(.82,1.1,bl);dc*=mix(.86,1.1,gr);dc*=1.-ck*.55;mfxCav=mix(.6,1.,1.-ck);mfxRo=.1;
#elif MFX_KIND==4
  vec3 v=mfxV(Q*6.5+mfxF(Q*3.)*.8);float ck=1.-smoothstep(0.,.07,v.y-v.x),gr=mfxF(Q*28.),sl=mfxF(Q*vec3(2.,9.,2.));
  vec3 v2=mfxV(Q*17.);float ck2=1.-smoothstep(0.,.045,v2.y-v2.x);
  mfxHt=(1.-ck)*.55+gr*.3+(1.-ck2)*.15;
  dc*=mix(.82,1.12,v.z);dc*=mix(.86,1.1,gr);dc*=mix(.9,1.06,sl);dc*=1.-ck*.62-ck2*.25;
  dc=mix(dc,dc*vec3(.78,.86,.7),smoothstep(.62,.8,mfxF(Q*5.+4.))*.45);
  mfxCav=mix(.55,1.,1.-max(ck,ck2*.5));mfxRo=.1+ck*.1;
#elif MFX_KIND==5
  vec3 v=mfxV(Q*15.);float ck=1.-smoothstep(0.,.035,v.y-v.x),gm=mfxF(Q*5.5),pt=mfxN(Q*38.);
  mfxHt=(1.-ck)*.6+pt*.25+gm*.15;
  dc=mix(dc,dc*vec3(.6,.5,.38),smoothstep(.45,.8,gm)*.75);dc*=mix(.9,1.06,pt);dc*=1.-ck*.5;
  mfxCav=mix(.55,1.,smoothstep(.3,.7,gm*.5+(1.-ck)*.5));mfxRo=gm*.15;
#elif MFX_KIND==6
  float wb=mfxN(Q*vec3(4.,1.,4.)),bd=fract(Q.y*26.+wb*2.5+Q.x*3.),fb=mfxN(vec3(Q.x*70.,Q.y*9.,Q.z*70.)),gm=mfxF(Q*4.);
  float edge=smoothstep(0.,.12,bd)*smoothstep(1.,.82,bd);
  mfxHt=edge*.6+fb*.25+gm*.15;
  dc*=mix(.55,1.05,edge);dc*=mix(.85,1.08,fb);dc=mix(dc,dc*vec3(.62,.5,.36),smoothstep(.5,.8,gm)*.7);
  mfxCav=mix(.6,1.,edge);mfxRo=.1;
#elif MFX_KIND==7
  float wv=mfxN(vec3(Q.x*90.,Q.y*90.,Q.z*90.)),fo=mfxF(Q*vec3(6.,2.2,6.)),gm=mfxF(Q*3.8+2.);
  mfxHt=fo*.7+wv*.3;
  dc*=mix(.7,1.08,fo);dc*=mix(.9,1.05,wv);dc=mix(dc,dc*vec3(.55,.48,.4),smoothstep(.45,.78,gm)*.6);
  dc=mix(dc,dc*.55,smoothstep(.2,0.,vMfxY)*.6);
  mfxCav=mix(.65,1.,smoothstep(.15,.55,fo));mfxRo=.12;
#elif MFX_KIND==8
  float wr=mfxR(Q*11.),sc=mfxN(Q*30.),gm=mfxF(Q*4.5);
  mfxHt=wr*.55+sc*.3+gm*.15;
  dc*=mix(.68,1.1,wr);dc=mix(dc,dc*vec3(1.25,1.15,1.),smoothstep(.72,.92,sc)*.35);dc=mix(dc,dc*vec3(.6,.52,.45),smoothstep(.55,.85,gm)*.5);
  mfxCav=mix(.62,1.,smoothstep(.1,.5,wr));mfxRo=(sc-.5)*.25;
#elif MFX_KIND==9
  float sr=mfxN(vec3(Q.x*140.,Q.y*5.,Q.z*140.)+mfxN(Q*4.)*4.),sr2=mfxN(vec3(Q.x*6.,Q.y*120.,Q.z*6.)),rs=mfxF(Q*4.2),pt=mfxN(Q*55.);
  float scr=smoothstep(.82,.95,sr)+smoothstep(.86,.97,sr2)*.6,rust=smoothstep(.56,.8,rs);
  mfxHt=.6-scr*.25-pt*.2-rust*.25;
  dc=mix(dc,vec3(.16,.09,.05),rust*.55);dc*=mix(.88,1.06,pt);dc+=scr*.07;
  mfxCav=mix(.7,1.,1.-rust*.6);mfxRo=rust*.45+pt*.08-scr*.12;
#elif MFX_KIND==11
  float sw=mfxF(Q*5.+vec3(0.,Q.y*3.,0.)),bb=smoothstep(.8,.9,mfxN(Q*22.));
  mfxHt=sw*.6+bb*.4;dc*=mix(.75,1.2,sw);dc+=bb*.08;mfxRo=-.08;
#elif MFX_KIND==12
  float rg=mfxR(Q*vec3(9.,26.,9.)),gr=mfxN(Q*40.),bl=mfxF(Q*3.5);
  mfxHt=rg*.6+gr*.4;dc*=mix(.7,1.12,rg);dc*=mix(.85,1.1,bl);mfxCav=mix(.65,1.,smoothstep(.15,.6,rg));mfxRo=(gr-.5)*.16;
#elif MFX_KIND==10
  mfxHt=.5;
#else
  float gr=mfxF(Q*14.),bl=mfxF(Q*3.3);
  mfxHt=gr;dc*=mix(.8,1.1,gr*.6+bl*.4);mfxCav=mix(.75,1.,gr);mfxRo=(gr-.5)*.15;
#endif
  /* contact shade where parts meet, ground shade towards the feet */
  float mfxOcc=(1.-vMfxA.x*.78)*mix(.6,1.,smoothstep(.0,.46,vMfxY));
  diffuseColor.rgb=dc*mfxCav*mfxOcc;
`;
/* phones: every soft surface shares the skin look, every hard one the stone look, so only five programs are ever linked */
const KEYS=new Set();
const LOWK={0:1,1:1,2:1,6:1,7:1,8:1,3:4,4:4,5:4,12:4,9:9,10:10,11:11};
function patch(m,kind0){PATCHED.add(m);const kind=LOW?LOWK[kind0]:kind0;
  const pr=P[kind],rime=+(m.userData.mfxRime||0),key='mfx'+kind+(LOW?'l':'')+(rime?'r'+rime.toFixed(1):'');
  m.userData.mfxKind=kind0;m.extensions=Object.assign({},m.extensions,{derivatives:true});
  m.onBeforeCompile=sh=>{
    const D=`#define MFX_KIND ${kind}\n#define MFX_OCT ${LOW?2:4}\n${LOW?'#define MFX_LOW 1\n':''}${rime?`#define MFX_RIME ${rime.toFixed(2)}\n`:''}`;
    sh.vertexShader=D+'attribute vec2 mfxA;\nvarying vec3 vMfxP;\nvarying float vMfxY;\nvarying vec2 vMfxA;\n'+NOISE+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec3 mfxS=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
  vMfxP=position*mfxS;vMfxA=mfxA;
  if(mfxA.y>0.){vec3 Q=vMfxP;float lm=0.;
#if MFX_KIND==1
    lm=(mfxF(Q*3.4)-.5)*.026+(mfxR(Q*9.)-.5)*.007;
#elif MFX_KIND==2
    lm=(mfxF(Q*4.5)-.5)*.014+pow(mfxN(vec3(Q.x*34.,Q.y*9.,Q.z*34.)),3.)*.024;
#elif MFX_KIND==4
    lm=(mfxF(Q*3.)-.5)*.036+(mfxF(Q*9.)-.5)*.012;
#else
    lm=(mfxF(Q*${pr[3].toFixed(2)})-.5)*${(pr[2]*2).toFixed(4)};
#endif
    transformed+=normal*lm*mfxA.y/max(mfxS,vec3(1e-4));}
  vMfxY=(modelMatrix*vec4(transformed,1.)).y;`);
    sh.fragmentShader=D+'varying vec3 vMfxP;\nvarying float vMfxY;\nvarying vec2 vMfxA;\n'+NOISE+(!LOW&&[3,4,5].includes(kind)?VORO:'')+BUMP+sh.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
  diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,${pr[0].toFixed(2)});
${LOOK}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=clamp(roughnessFactor+mfxRo,.04,1.);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  ${pr[1]>0?`normal=mfxBump(-vViewPosition,normal,vec2(dFdx(mfxHt),dFdy(mfxHt))*${pr[1].toFixed(4)},faceDirection);`:''}
#ifdef MFX_RIME
  /* b383 서리 왕국: hoarfrost and settled snow on every upward face, broken up by noise; rime crystals glint; a frosted bloom creeps up from the snow at the feet */
  {float up=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),br=mfxF(vMfxP*11.),fn=mfxN(vMfxP*46.);
   float rm=smoothstep(.5,.85,up+(br-.5)*.5)*MFX_RIME*.75;
   float hf=smoothstep(.86,.99,fn)*.12*MFX_RIME*(1.-rm);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.98),clamp(rm+hf,0.,1.));roughnessFactor=mix(roughnessFactor,.6,rm);}
#endif`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  ${kind==K.glow?`{float fl=mfxF(vMfxP*7.+vec3(0.,-vMfxP.y*4.,0.));float fc=clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance*=mix(.62,1.45,fl)*mix(.8,1.25,fc);}`:''}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  /* dark-fantasy light: thinner fill so the shade side sinks, a firmer key, and a soft sky term on upward faces */
  ${kind==K.glow?'':`{float upw=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz));float kl=.5;
  kl=smoothstep(-.08,.5,dot(normal,normalize((viewMatrix*vec4(-.42,.74,.52,0.)).xyz)));
  reflectedLight.directDiffuse*=mix(vec3(.26,.27,.36),vec3(1.32,1.2,1.04),kl);
  reflectedLight.indirectDiffuse*=mix(vec3(.3,.33,.44),vec3(.8,.76,.7),kl)*mix(.8,1.2,upw*.5+.5);}`}`)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
  reflectedLight.directSpecular*=mfxOcc;reflectedLight.indirectSpecular*=mfxOcc;`)
      .replace('#include <output_fragment>',`{vec3 vv=normalize(vViewPosition);float fr=pow(1.-clamp(dot(normal,vv),0.,1.),3.);
    float up=clamp(dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))*.6+.5,0.,1.);
    outgoingLight+=vec3(.46,.55,.78)*fr*up*${pr[4].toFixed(2)}*mfxOcc;}
#include <output_fragment>`)};
  KEYS.add(key);m.customProgramCacheKey=()=>key;m.needsUpdate=true}

/* ---------- organic forms: capsule limbs become muscled, tapering limbs; big round parts get a finer mesh so the surface can carry lumps and fur ---------- */
const LG={};let HSP=null;
const ROLE={ua:[.16,.36,.1,.07,.12,1,1],fa:[.2,.24,.04,.06,.3,1.08,.9],th:[.14,.3,.09,.04,.2,1,1],sh:[.1,.26,-.02,.22,.32,.96,1],gen:[.1,.35,.03,.03,.15,1,1]};
function limbGeo(TH,r,l,role){const k=r+'|'+l+'|'+role;if(LG[k])return LG[k];const[A,pk,fb,bb,tp,sx,sz]=ROLE[role],RS=LOW?14:24,NS=LOW?16:32,half=l/2+r,pos=[],uv=[],idx=[];
  for(let i=0;i<=NS;i++){const u=i/NS,t=.5-.5*Math.cos(u*Math.PI),y=half-2*half*t,dy=Math.abs(y)-l/2,base=dy>0?Math.sqrt(Math.max(0,r*r-dy*dy)):r,tt=Math.min(1,Math.max(0,(half-y)/(2*half)));
    const sw=1+A*Math.exp(-Math.pow((tt-pk)/.2,2))-tp*Math.max(0,tt-.45)/.55*.6,bell=Math.exp(-Math.pow((tt-pk)/.22,2));
    for(let j=0;j<=RS;j++){const a=j/RS*Math.PI*2,cx=Math.sin(a),cz=Math.cos(a);let rr=base*sw*(1+fb*bell*Math.pow(Math.max(0,cz),2)+bb*bell*Math.pow(Math.max(0,-cz),2));
      pos.push(cx*rr*sx,y,cz*rr*sz);uv.push(j/RS,1-u)}}
  for(let i=0;i<NS;i++)for(let j=0;j<RS;j++){const a=i*(RS+1)+j,b=a+RS+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new TH.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new TH.Float32BufferAttribute(pos,3));g.setAttribute('uv',new TH.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return LG[k]=g}

/* straight rods become living shapes: bones get knobbly joint ends, other rods swell a little in the middle and close round */
function rodGeo(TH,rt,rb,h,bone){const k='rod'+rt+'|'+rb+'|'+h+'|'+bone;if(LG[k])return LG[k];const NS=LOW?12:26,RS=LOW?10:18,pos=[],uv=[],idx=[];
  for(let i=0;i<=NS;i++){const t=i/NS,y=-h/2+h*t;let r=rb+(rt-rb)*t;
    r*=bone?1+.42*Math.exp(-Math.pow(t/.11,2))+.42*Math.exp(-Math.pow((1-t)/.11,2))-.1*Math.sin(Math.PI*t):1+.09*Math.sin(Math.PI*t);
    const e=Math.max(0,Math.abs(t-.5)*2-.86)/.14;r*=Math.sqrt(Math.max(0,1-e*e));
    for(let j=0;j<=RS;j++){const a=j/RS*Math.PI*2;pos.push(Math.sin(a)*r,y,Math.cos(a)*r);uv.push(j/RS,t)}}
  for(let i=0;i<NS;i++)for(let j=0;j<RS;j++){const a=i*(RS+1)+j,b=a+RS+1;idx.push(a,a+1,b,b,a+1,b+1)}
  const g=new TH.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new TH.Float32BufferAttribute(pos,3));g.setAttribute('uv',new TH.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return LG[k]=g}
/* horns, claws, tusks, quills: a concave taper that curls back along its length instead of a straight cone */
function hornGeo(TH,R,h){const k='hn'+R+'|'+h;if(LG[k])return LG[k];const NS=LOW?9:18,RS=LOW?8:14,pos=[],uv=[],idx=[];
  for(let i=0;i<=NS;i++){const t=i/NS,y=-h/2+h*t,r=R*Math.pow(1-t,1.3)*(1+.06*Math.sin(t*28)*(1-t)),bz=-.2*h*t*t;
    for(let j=0;j<=RS;j++){const a=j/RS*Math.PI*2;pos.push(Math.sin(a)*r,y,bz+Math.cos(a)*r);uv.push(j/RS,t)}}
  for(let i=0;i<NS;i++)for(let j=0;j<RS;j++){const a=i*(RS+1)+j,b=a+RS+1;idx.push(a,a+1,b,b,a+1,b+1)}
  const c=pos.length/3;pos.push(0,-h/2,0);uv.push(.5,0);for(let j=0;j<RS;j++)idx.push(c,j+1,j);
  const g=new TH.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new TH.Float32BufferAttribute(pos,3));g.setAttribute('uv',new TH.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return LG[k]=g}

/* ---------- humanoid anatomy: neck-to-shoulder muscle, knuckled fingers and a thumb, toes on bare feet ---------- */
function anatomy(H,TH,TX){const o=H.o||{};if(H.rig!=='hum'||(o.seg&&o.seg!=='cap'))return;const bw=o.bw||1;
  const firstBall=p=>p&&p.children.find(c=>c.isMesh&&c.geometry.type==='SphereGeometry'&&c.visible);
  const bare=m=>m&&m.isMeshStandardMaterial&&[K.skin,K.scale,K.plain,K.shell].includes(kindOf(m,TX));
  const ball=(p,m,rx,ry,rz,x,y,z)=>{const b=new TH.Mesh(new TH.SphereGeometry(1,20,14),m);b.scale.set(rx,ry,rz);b.position.set(x,y,z);p.add(b);return b};
  const rod=(p,m,r,l,x,y,z,rx,rz)=>{const g=new TH.Group();g.position.set(x,y,z);g.rotation.set(rx,0,rz);p.add(g);const t=new TH.Mesh(new TH.CylinderGeometry(r*.8,r,l,10),m);t.position.y=-l/2;g.add(t);return g};
  /* trapezius: the neck flows down into the shoulders instead of a peg on a ball */
  const neck=H.torso&&H.torso.children.find(c=>c.isMesh&&c.geometry.type==='CylinderGeometry'&&c.visible&&bare(c.material));
  if(neck)for(const x of[-1,1]){const t=ball(H.torso,neck.material,.11*bw,.05,.07*bw,x*.085*bw,.5,-.02);t.rotation.z=x*.5}
  for(const h of[H.handL,H.handR]){const b=firstBall(h);if(!b||!bare(b.material))continue;const m=b.material,sx=b.scale.x,sz=b.scale.z,r=Math.min(sx,sz)*.3;
    for(let f=0;f<4;f++){const z=(f-1.5)*sz*.55;const a=rod(h,m,r,b.scale.y*.75,0,-b.scale.y*.75,z,.35,0);const c=rod(a,m,r*.85,b.scale.y*.55,0,-b.scale.y*.72,0,.55,0)}
    rod(h,m,r*1.1,b.scale.y*.8,0,-b.scale.y*.2,sz*.95,-.5,0)}
  for(const f of[H.ftL,H.ftR]){const b=firstBall(f);if(!b||!bare(b.material))continue;const m=b.material;
    for(let k=0;k<3;k++)ball(f,m,b.scale.x*.3,b.scale.y*.42,b.scale.z*.22,(k-1)*b.scale.x*.62,b.position.y-b.scale.y*.25,b.position.z+b.scale.z*.92)}}
function forms(H,TH,TX){if((H.rig==='hum'||H.rig==='quad')&&!(H.o&&H.o.seg&&H.o.seg!=='cap'))for(const p of[H.torso,H.trunk])if(p)hull(p,TH);const role=new Map();for(const[n,rl]of[['shL','ua'],['shR','ua'],['elL','fa'],['elR','fa'],['thL','th'],['thR','th'],['knL','sh'],['knR','sh']])if(H[n])role.set(H[n],rl);
  if(H.legs)for(const L of H.legs){if(L.th)role.set(L.th,'th');if(L.kn)role.set(L.kn,'sh')}
  const bb=new TH.Box3().setFromObject(H.root),Hm=Math.max(.2,bb.max.y-bb.min.y),ws=new TH.Vector3(),q=new TH.Quaternion(),pp=new TH.Vector3();
  H.root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,m=[].concat(o.material)[0];if(!m||!m.isMeshStandardMaterial)return;const kd=kindOf(m,TX);
    if(g.type==='CapsuleGeometry'&&kd!==K.glow&&kd!==K.metal){const pr=g.parameters;o.geometry=limbGeo(TH,pr.radius,pr.height,role.get(o.parent)||'gen');return}
    const org=[K.skin,K.fur,K.bone,K.plain,K.shell,K.scale,K.stone].includes(kd);
    if(g.type==='CylinderGeometry'&&org&&!g.parameters.openEnded){const q=g.parameters;if(q.height>2.2*Math.max(q.radiusTop,q.radiusBottom)){o.geometry=rodGeo(TH,q.radiusTop,q.radiusBottom,q.height,kd===K.bone);return}}
    if(g.type==='ConeGeometry'&&org&&kd!==K.stone&&kd!==K.fur&&g.parameters.radius<g.parameters.height*.3){const q=g.parameters;o.geometry=hornGeo(TH,q.radius,q.height);return}
    if(!LOW&&g.type==='SphereGeometry'&&g.parameters.widthSegments===32&&g.parameters.thetaLength>3.1&&[K.skin,K.fur,K.stone,K.plain,K.gel,K.leather,K.cloth].includes(kd)){
      o.matrixWorld.decompose(pp,q,ws);if(Math.max(ws.x,ws.y,ws.z)>Hm*.035){if(!HSP){HSP=new TH.SphereGeometry(1,LOW?56:72,LOW?38:48);HSP.computeBoundingBox();HSP.computeBoundingSphere()}o.geometry=HSP}}})}

/* one smooth hull over the round parts that make up a torso or a beast's trunk: same skin, no seams or creases between the stacked balls */
function hull(P,TH){const ch=P.children.filter(o=>o.isMesh&&o.visible&&Math.abs(o.rotation.x)+Math.abs(o.rotation.y)+Math.abs(o.rotation.z)<1e-3&&
    ((o.geometry.type==='SphereGeometry'&&o.geometry.parameters.thetaLength>3.1)||(o.geometry.type==='CylinderGeometry'&&!o.geometry.parameters.openEnded)));
  const by=new Map();for(const o of ch){const m=o.material;if(Array.isArray(m)||!m.isMeshStandardMaterial||kindOf(m)===K.glow||kindOf(m)===K.metal||m.transparent)continue;if(!by.has(m))by.set(m,[]);by.get(m).push(o)}
  for(const[m,L]of by){if(L.length<2)continue;
    const E=L.map(o=>{const g=o.geometry,s=o.scale,p=o.position;if(g.type==='SphereGeometry'){const r=g.parameters.radius;return{c:[p.x,p.y,p.z],r:[r*s.x,r*s.y,r*s.z],cyl:0}}
      const q=g.parameters;return{c:[p.x,p.y,p.z],r:[Math.max(q.radiusTop,q.radiusBottom)*s.x,q.height/2*s.y,Math.max(q.radiusTop,q.radiusBottom)*s.z],cyl:1,rt:q.radiusTop,rb:q.radiusBottom,sx:s.x,sz:s.z}});
    const lo=[0,1,2].map(i=>Math.min(...E.map(e=>e.c[i]-e.r[i]))),hi=[0,1,2].map(i=>Math.max(...E.map(e=>e.c[i]+e.r[i])));
    const ax=(hi[2]-lo[2])>(hi[1]-lo[1])*1.15?2:1,u=0,v=ax==1?2:1;
    /* pieces must chain along the axis (each one overlapping the span of the others) */
    const sp=E.map(e=>[e.c[ax]-e.r[ax],e.c[ax]+e.r[ax]]).sort((a,b)=>a[0]-b[0]);let reach=sp[0][1],ok=true;for(let i=1;i<sp.length;i++){if(sp[i][0]>reach-.004){ok=false;break}reach=Math.max(reach,sp[i][1])}if(!ok)continue;
    const NS=LOW?24:44,RS=LOW?20:40,a0=lo[ax],a1=hi[ax],R=[],C=[];
    for(let i=0;i<=NS;i++){const t=a0+(a1-a0)*(.5-.5*Math.cos(i/NS*Math.PI));let cw=0,cs=0;const sl=[];
      for(const e of E){const d=(t-e.c[ax])/e.r[ax];if(Math.abs(d)>=1)continue;let ru,rv;
        if(e.cyl){const f=(e.c[ax]+e.r[ax]-t)/(2*e.r[ax]);const rr=e.rt+(e.rb-e.rt)*f;ru=rr*e.sx;rv=rr*e.sz}else{const k=Math.sqrt(1-d*d);ru=e.r[u]*k;rv=e.r[v]*k}
        sl.push([e.c[u],e.c[v],ru,rv]);const w=ru*rv;cw+=w;cs+=w*e.c[v]}
      const cv=cw>0?cs/cw:0;C.push(cv);const row=[];
      for(let j=0;j<RS;j++){const th=j/RS*Math.PI*2,du=Math.sin(th),dv=Math.cos(th);let acc=0;
        for(const[cu,cvv,ru,rv]of sl){const ox=(0-cu)/ru,oy=(cv-cvv)/rv,dx=du/ru,dy=dv/rv;const A=dx*dx+dy*dy,B=2*(ox*dx+oy*dy),Cc=ox*ox+oy*oy-1,D=B*B-4*A*Cc;if(D<0)continue;const tf=(-B+Math.sqrt(D))/(2*A);if(tf>0)acc+=Math.pow(tf,6)}
        row.push(Math.pow(acc,1/6))}R.push(row)}
    /* soften along the axis so the joins between parts flow */
    for(let pass=0;pass<3;pass++)for(let j=0;j<RS;j++){const col=R.map(r=>r[j]);for(let i=1;i<NS;i++)R[i][j]=(col[i-1]+2*col[i]+col[i+1])/4}
    for(let pass=0;pass<2;pass++)for(let i=0;i<=NS;i++){const r=R[i].slice();for(let j=0;j<RS;j++)R[i][j]=(r[(j+RS-1)%RS]+2*r[j]+r[(j+1)%RS])/4}
    const ana=ax==1&&[K.skin,K.plain,K.scale].includes(kindOf(m));
    const pos=[],uv=[],idx=[];
    for(let i=0;i<=NS;i++){const t=a0+(a1-a0)*(.5-.5*Math.cos(i/NS*Math.PI)),tn=(t-a0)/(a1-a0);for(let j=0;j<=RS;j++){const th=j/RS*Math.PI*2;let rr=(i==0||i==NS)?0:R[i][j%RS];
      if(ana&&rr>0){const fr=Math.cos(th),sd=Math.sin(th);
        if(fr>0){rr*=1+.05*Math.exp(-Math.pow((tn-.66)/.09,2))*Math.pow(Math.abs(sd),.5)*fr-.025*Math.exp(-Math.pow((tn-.56)/.05,2))*fr;
          if(tn>.2&&tn<.55)rr*=1+.018*fr*Math.pow(Math.abs(Math.cos(tn*Math.PI*9)),2)*(Math.abs(sd)<.35?1:0)}
        else rr*=1-.03*Math.exp(-Math.pow(sd/.12,2))*(-fr)}const q=[0,0,0];q[ax]=t;q[u]=Math.sin(th)*rr;q[v]=C[i]+Math.cos(th)*rr;pos.push(q[0],q[1],q[2]);uv.push(j/RS,i/NS)}}
    for(let i=0;i<NS;i++)for(let j=0;j<RS;j++){const a=i*(RS+1)+j,b=a+RS+1;if(ax==1)idx.push(a,a+1,b,b,a+1,b+1);else idx.push(a,b,a+1,b,b+1,a+1)}
    const g=new TH.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new TH.Float32BufferAttribute(pos,3));g.setAttribute('uv',new TH.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    const h=new TH.Mesh(g,m);h.frustumCulled=false;P.add(h);for(const o of L)o.visible=false}}

/* ---------- contact shade: every part is treated as an ellipsoid; vertices of a neighbour that sit inside or near it get darker ---------- */
const OWN=new Map(),order=[];
function release(type){const L=OWN.get(type);if(!L)return;OWN.delete(type);const i=order.indexOf(type);if(i>=0)order.splice(i,1);
  for(const[o,g0,g]of L){if(o.geometry===g)o.geometry=g0;g.index=null;for(const k of Object.keys(g.attributes))if(k!=='mfxA')delete g.attributes[k];g.dispose()}}
function contact(type,H,TH,TX){
  const ms=[];H.root.traverseVisible(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes.position)ms.push(o)});
  const bb=new TH.Box3().setFromObject(H.root),Hm=Math.max(.2,bb.max.y-bb.min.y);
  const occ=[],rec=[],v=new TH.Vector3(),tm=new TH.Matrix4(),sm=new TH.Matrix4();
  for(const o of ms){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingSphere)g.computeBoundingSphere();
    const m=o.material,mt=Array.isArray(m)?m[0]:m,kd=mt&&mt.isMeshStandardMaterial?kindOf(mt,TX):-1;
    const c=g.boundingBox.getCenter(new TH.Vector3()),hs=g.boundingBox.getSize(new TH.Vector3()).multiplyScalar(.53).max(new TH.Vector3(.002,.002,.002));
    const ws=new TH.Vector3();o.matrixWorld.decompose(new TH.Vector3(),new TH.Quaternion(),ws);const mx=Math.max(ws.x,ws.y,ws.z);
    const cw=c.clone().applyMatrix4(o.matrixWorld),rw=g.boundingSphere.radius*mx;
    const r={o,g,kd,cw,rw,mt,n:g.attributes.position.count};rec.push(r);
    const glow=kd===K.glow,clear=mt&&mt.transparent&&mt.opacity<.9;
    if(!glow&&!clear&&rw>Hm*.012){const E=new TH.Matrix4().copy(o.matrixWorld).multiply(tm.makeTranslation(c.x,c.y,c.z)).multiply(sm.makeScale(hs.x,hs.y,hs.z));occ.push({r,mt,inv:E.invert(),cw,rw})}}
  release(type);const own=[];
  for(const r of rec){const n=r.n,A=new Float32Array(n*2),P=r.g.attributes.position;
    if(r.kd!==K.glow&&r.kd>=0){let near=occ.filter(q=>q.r!==r&&q.cw.distanceTo(r.cw)<q.rw*1.35+r.rw);if(LOW&&near.length>8)near=near.sort((a,b)=>b.rw-a.rw).slice(0,8);
      const M=r.o.matrixWorld.elements;
      for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);const wx=M[0]*x+M[4]*y+M[8]*z+M[12],wy=M[1]*x+M[5]*y+M[9]*z+M[13],wz=M[2]*x+M[6]*y+M[10]*z+M[14];let a=0;
        for(const q of near){const e=q.inv.elements;const qx=e[0]*wx+e[4]*wy+e[8]*wz+e[12],qy=e[1]*wx+e[5]*wy+e[9]*wz+e[13],qz=e[2]*wx+e[6]*wy+e[10]*wz+e[14];const d2=qx*qx+qy*qy+qz*qz;
          if(d2<1.69){const d=Math.sqrt(d2);let c=Math.min(1,(1.3-d)/.36);c=c*c*(3-2*c);const w=Math.min(1,Math.max(.3,q.rw/(r.rw*.7)))*(q.mt===r.mt?.4:1);a=1-(1-a)*(1-.55*c*w)}}
        A[i*2]=a}
      /* gentle organic lumps only on round, finely divided parts (not on blades, teeth or thin plates) */
      const lump=(!LOW&&n>=150&&[K.skin,K.fur,K.stone,K.bone,K.plain,K.gel,K.wrap,K.leather].includes(r.kd))?Math.min(1,r.rw/(Hm*.07)):0;
      if(lump>0)for(let i=0;i<n;i++)A[i*2+1]=lump}
    const g2=new TH.BufferGeometry();g2.index=r.g.index;for(const k in r.g.attributes)g2.attributes[k]=r.g.attributes[k];g2.groups=r.g.groups.slice();g2.drawRange={...r.g.drawRange};
    g2.boundingBox=r.g.boundingBox;g2.boundingSphere=r.g.boundingSphere;g2.setAttribute('mfxA',new TH.BufferAttribute(A,2));r.o.geometry=g2;own.push([r.o,r.g,g2])}
  OWN.set(type,own);order.push(type);
  /* keep the extra buffers of at most a few dozen monster kinds (an evicted kind simply recomputes when it comes back) */
  while(order.length>(LOW?16:28))release(order[0])}


/* ---------- remade models, one race at a time (our own designs). They keep every joint of the original rig, so poses and attacks are unchanged ---------- */
const gs=t=>Math.exp(-t*t),sst=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
function sculpt(TH,key,fn,ws=56,hs=40){if(LOW){ws=Math.ceil(ws*.55);hs=Math.ceil(hs*.55)}if(LG[key])return LG[key];const g=new TH.SphereGeometry(1,ws,hs),P=g.attributes.position;
  for(let i=0;i<P.count;i++){const r=fn(P.getX(i),P.getY(i),P.getZ(i));P.setXYZ(i,r[0],r[1],r[2])}g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return LG[key]=g}
function KIT(H,TH,TX){const mats={};
  const mat=(k,c,o={})=>mats[k]||(mats[k]=new TH.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:0,envMapIntensity:.35},o)));
  const add=(p,g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const o=new TH.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.frustumCulled=false;p.add(o);return o};
  const SP=new TH.SphereGeometry(1,LOW?14:24,LOW?10:16);
  return{mat,add,ball:(p,m,rx,ry,rz,x,y,z)=>add(p,SP,m,x,y,z,rx,ry,rz),
    rod:(p,m,r0,r1,l,x,y,z,rx=0,ry=0,rz=0)=>{const g=new TH.Group();g.position.set(x,y,z);g.rotation.set(rx,ry,rz);p.add(g);add(g,new TH.CylinderGeometry(r0,r1,l,LOW?7:12),m,0,-l/2,0);return g},
    horn:(p,m,r,h,x,y,z,rx=0,ry=0,rz=0,sz=1)=>{const o=add(p,hornGeo(TH,r,h),m,x,y,z);o.rotation.set(rx,ry,rz);o.scale.z=sz;return o},
    slab:(p,m,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>{const o=add(p,new TH.BoxGeometry(w,h,d,3,6,1),m,x,y,z);o.rotation.set(rx,ry,rz);return o},
    leather:()=>mat('lea',0x4a3020,{map:TX.leather,roughness:.75}),bone:()=>mat('bone',0xd8ccb0,{map:TX.bone,roughness:.55}),
    iron:()=>mat('iron',0x4a4644,{metalness:.85,roughness:.42,envMapIntensity:1}),rag:c=>mat('rag'+c,c,{map:TX.rag,roughness:.95,side:TH.DoubleSide}),
    glow:c=>mat('gl'+c,0x220a04,{emissive:c,emissiveIntensity:1.6,roughness:.3})}}
/* hide the parts an old head was made of (skin, eyes, nose, tusks, hair) but keep helmets and big horns added by the outfit */
function clearHead(H,TX,extra=[],keepBoneR=.02){for(const c of H.head.children){if(!c.isMesh)continue;const m=[].concat(c.material)[0];if(!m||!m.isMeshStandardMaterial)continue;const k=kindOf(m,TX),hx=m.color.getHex();
  const old=m===H.o.sk||(k===K.glow&&c.scale.x<.03)||(k===K.bone&&c.geometry.type==='ConeGeometry'&&c.geometry.parameters.radius<keepBoneR)||[0x1a1410,0x0a0808,0x1a140c,0x3a1a14,0x2a2a20,0x050505,0xf0e8d0].includes(hx)||extra.includes(hx)||(m.map===TX.hide);
  if(old)c.visible=false}}
/* torn strips hanging from a joint: each one a thin, slightly twisted ribbon with a ragged end */
function strips(K2,p,m,n,y,z,w,len,spread,seed=1){for(let k=0;k<n;k++){const f=(k+.5)/n-.5,l=len*(.7+.45*((k*seed*7+3)%5)/4);const s=K2.slab(p,m,w*(.8+((k*3)%3)*.15)/n*2.2,l,.008,f*spread,y-l/2,z,z>0?.06:-.06,0,(((k*5)%3)-1)*.07)}}

const ORC={orc:{eye:0xffb020},orcw:{eye:0xff9020,helm:1},orca:{eye:0xffc040},orcl:{eye:0xff4020,paint:0x9a1a12,chief:1},orcs:{eye:0x80ff60,paint:0xd8d8c8,helm:1}};
function orcHead(H,TH,TX,K2,cfg){if(!H.o.sk.userData.mfxTone){H.o.sk.userData.mfxTone=1;H.o.sk.color.lerp(new TH.Color(0x4a4a34),.4).multiplyScalar(.82)}const sk=H.o.sk,dk=K2.mat('orcdk'+sk.color.getHex(),sk.color.clone().multiplyScalar(.6).getHex(),{map:TX.leather,roughness:.7});clearHead(H,TX,[0xe0e0e0,0xb02020]);const p=H.head;
  const g=sculpt(TH,'orchead',(x,y,z)=>{let X=x,Y=y,Z=z;const fz=Math.max(0,z),low=sst(.0,-.75,y);
    if(Y>.45)Y=.45+(Y-.45)*.78;X*=1+.24*low;Z+=.3*low*Math.max(0,z+.25);Y-=.14*low;
    Z+=.22*gs((y-.3)/.1)*fz*fz*(1-.35*Math.abs(x));Y+=.04*gs((y-.3)/.1)*fz;
    for(const s of[-1,1])Z-=.17*gs((x-s*.35)/.15)*gs((y-.12)/.11)*fz;
    Z+=.16*gs(x/.24)*gs((y+.06)/.15)*fz*fz*fz;X+=.05*Math.sign(x)*gs((Math.abs(x)-.6)/.15)*gs((y+.02)/.2)*fz;
    Z-=.05*gs((y+.36)/.045)*gs(x/.5)*fz;Z-=.08*gs(y/.6)*Math.max(0,-z)*.5;return[X,Y,Z]});
  K2.add(p,g,sk,0,.115,.008,.132,.138,.136);
  for(const s of[-1,1]){K2.ball(p,K2.mat('orceye',0x1a0804,{roughness:.3}),.016,.012,.01,s*.046,.132,.108);K2.ball(p,K2.glow(cfg.eye),.008,.006,.006,s*.046,.133,.116);
    K2.horn(p,K2.bone(),.013,.075,s*.052,.075,.148,0,0,-s*.25);
    const e=K2.horn(p,sk,.034,.15,s*.135,.13,-.015,-.35,0,-s*1.25,.35);
    K2.ball(p,K2.iron(),.009,.009,.009,s*.17,.115,-.01)}
  for(let k=0;k<3;k++)K2.slab(p,dk,.012,.07-k*.015,.006,(k-1)*.035+.02,.11+k*.01,.138,0,0,.6);
  if(cfg.paint)for(const s of[-1,1])K2.slab(p,K2.mat('paint'+cfg.paint,cfg.paint,{roughness:.8}),.016,.085,.004,s*.046,.122,.13,0,0,s*.15);
  if(!cfg.helm){const hr=K2.mat('orchair',0x140e0a,{map:TX.fur,roughness:.9});K2.rod(p,hr,.026,.032,.07,0,.29,-.05,-.3);for(let k=0;k<4;k++)K2.ball(p,hr,.022-k*.003,.026,.022-k*.003,0,.3-k*.045,-.1-k*.03);K2.ball(p,K2.iron(),.03,.01,.03,0,.27,-.045)}}
function orcGear(H,TH,TX,K2,cfg){const o=H.o,bw=o.bw||1,lr=o.lr||1,L=K2.leather(),B=K2.bone(),I=K2.iron(),T=H.torso;
  /* teeth necklace on a cord */
  const cord=K2.add(T,new TH.TorusGeometry(.12*bw,.006,6,28,Math.PI*1.1),L,0,.49,.015);cord.rotation.set(Math.PI/2+.35,0,Math.PI*-.05+Math.PI*1.45);
  for(let k=0;k<7;k++){const a=(k-3)*.32,x=Math.sin(a)*.115*bw,z=Math.cos(a)*.1*bw+.02;K2.horn(T,B,.01,.05,x,.455-Math.abs(k-3)*.006,z,Math.PI-.3,0,0)}
  /* bracers with iron studs */
  for(const e of[H.elL,H.elR]){const br=K2.rod(e,L,.06*bw*lr,.052*bw*lr,.13,0,-.07,0);for(let k=0;k<3;k++)K2.ball(e,I,.011,.011,.011,0,-.1-k*.035,.058*bw*lr)}
  /* belt trophy skull and ragged leather tassets */
  const sk=K2.ball(H.hips,B,.045,.05,.042,0,.06,.15*bw);for(const s of[-1,1])K2.ball(H.hips,K2.mat('void',0x050302,{roughness:.9}),.012,.012,.006,s*.016,.068,.188*bw);
  strips(K2,H.hips,L,5,.02,.13*bw,.2*bw,.2,.24*bw,1);strips(K2,H.hips,L,4,.02,-.12*bw,.18*bw,.18,.22*bw,2);
  /* old scars, raised and darker */
  const sc=K2.mat('scar'+o.sk.color.getHex(),o.sk.color.clone().multiplyScalar(.55).getHex(),{roughness:.5});
  K2.slab(T,sc,.008,.16,.008,.05,.33,.135*bw,0,0,.7);K2.slab(T,sc,.006,.1,.008,-.08,.25,.13*bw,0,0,-.5);if(H.shR)K2.slab(H.shR,sc,.006,.08,.006,.0,-.12,.055*bw,0,0,.4);
  /* chief: a fur mantle over the shoulders */
  if(cfg.chief){const fur=K2.mat('fur3',0x3a2a1c,{map:TX.fur,roughness:.95});const m=K2.add(T,new TH.TorusGeometry(.17*bw,.06,10,24),fur,0,.5,-.02);m.rotation.x=Math.PI/2;m.scale.z=.7}}
function zombie(H,TH,TX,K2){const sk=H.o.sk,p=H.head;if(!sk.userData.mfxTone){sk.userData.mfxTone=1;sk.color.lerp(new TH.Color(0x6a6a5c),.35).multiplyScalar(.85)}clearHead(H,TX);
  const g=sculpt(TH,'zhead',(x,y,z)=>{let X=x,Y=y,Z=z;const fz=Math.max(0,z);
    if(Y>.5)Y=.5+(Y-.5)*.85;for(const s of[-1,1]){X-=s*.14*gs((x-s*.62)/.25)*gs((y+.18)/.2)*fz;Z-=.26*gs((x-s*.34)/.15)*gs((y-.1)/.12)*fz}
    Z+=.12*gs((y-.27)/.09)*fz*fz;X+=Math.sign(x)*.05*gs((Math.abs(x)-.7)/.12)*gs((y-.02)/.1);Z-=.14*gs(x/.12)*gs((y+.08)/.1)*fz;
    if(y<-.35){Y=-.35+(y+.35)*.6;X*=.85}return[X,Y,Z]});
  K2.add(p,g,sk,0,.125,0,.108,.122,.117);
  const flesh=K2.mat('flesh',0x3a1410,{roughness:.45}),T2=K2.bone(),V=K2.mat('void',0x050302,{roughness:.9});
  for(const s of[-1,1]){K2.ball(p,V,.022,.018,.01,s*.038,.128,.093);K2.ball(p,K2.glow(0xc8d060),.006,.006,.005,s*.038,.128,.1)}
  K2.ball(p,V,.012,.018,.01,0,.098,.108);
  /* slack lower jaw hanging open, with a row of uneven teeth */
  const jw=new TH.Group();jw.position.set(0,.07,.02);jw.rotation.x=.32;p.add(jw);K2.add(jw,sculpt(TH,'zjaw',(x,y,z)=>[x*(1-.25*Math.max(0,-y)),y,z*(1+.2*Math.max(0,z))],24,16),sk,0,-.022,.035,.068,.03,.06);
  K2.ball(p,flesh,.055,.022,.03,0,.062,.07);for(let t=0;t<7;t++)K2.slab(p,T2,.009,.016-(t%3)*.003,.006,(t-3)*.014,.07,.098-Math.abs(t-3)*.006,0,0,(t%2-.5)*.2);
  /* thin hair clinging to the scalp */
  const hr=K2.mat('zhair',0x1a1612,{roughness:.9});for(let k=0;k<9;k++){const a=k*.7-2.8;K2.horn(p,hr,.006,.1+(k%3)*.04,Math.sin(a)*.09,.2,-.02+Math.cos(a)*.06-.04,Math.PI-.4+Math.cos(a)*.3,0,Math.sin(a)*.4)}
  /* torn ear stub on one side, the other ear intact */
  K2.ball(p,sk,.014,.03,.02,-.105,.12,0);K2.ball(p,flesh,.008,.012,.006,.104,.12,.005);
  /* gaunt limbs: thinner muscle over the same joints */
  for(const j of[H.shL,H.shR,H.elL,H.elR,H.thL,H.thR,H.knL,H.knR])if(j)for(const c of j.children)if(c.isMesh&&c.material===sk){c.scale.x*=.8;c.scale.z*=.8}
  /* ribs showing through the chest, wounds, and the bone of one forearm */
  const T=H.torso,rib=K2.mat('rib'+sk.color.getHex(),sk.color.clone().lerp(new TH.Color(0xd8d0b0),.35).getHex(),{map:TX.hide,roughness:.6});
  for(let r=0;r<4;r++)for(const s of[-1,1]){const t=K2.add(T,new TH.TorusGeometry(.085-r*.004,.008,6,16,Math.PI*.45),rib,s*.02,.4-r*.045,.06);t.rotation.set(0,s>0?-.3:Math.PI+.3,-s*.35-.1);t.scale.z=.9}
  for(const[pp,x,y,z,r]of[[T,.07,.18,.12,.035],[T,-.1,.34,.1,.025],[H.thL,.0,-.18,.07,.03]])if(pp){K2.ball(pp,flesh,r,r*1.2,r*.35,x,y,z);K2.ball(pp,T2,r*.25,r*.7,r*.2,x+r*.2,y,z+r*.15)}
  if(H.elL){K2.rod(H.elL,T2,.012,.009,.16,.015,-.06,.01);K2.ball(H.elL,flesh,.028,.012,.028,.0,-.055,0)}
  /* shirt torn to strips */
  strips(K2,T,K2.rag(0x4a4238),6,.17,.13,.26,.14,.26,3);strips(K2,T,K2.rag(0x4a4238),5,.17,-.12,.24,.12,.24,4)}
const MODELS={zombie,zombie2:zombie};for(const k in ORC)MODELS[k]=(H,TH,TX,K2)=>{orcHead(H,TH,TX,K2,ORC[k]);orcGear(H,TH,TX,K2,ORC[k])};

const tone=(m,c,k,d)=>{if(m&&!m.userData.mfxTone){m.userData.mfxTone=1;m.color.lerp(new (window.THREE.Color)(c),k).multiplyScalar(d)}};
/* a ridge of vertebrae and hooked spurs down the back: reads as a hunched, bony outline even at a few dozen pixels */
function spine(K2,p,m,n,y0,y1,z,r,spur){for(let k=0;k<n;k++){const t=k/(n-1),y=y0+(y1-y0)*t;K2.ball(p,m,r*(1-.25*t),r*.8,r*.9,0,y,z-.01*Math.sin(t*3));if(spur)K2.horn(p,spur,r*.55,r*3.2*(1-.3*Math.abs(t-.4)),0,y+r*.4,z-r*1.4,-1.1-t*.3,0,0)}}
function ghoul(H,TH,TX,K2){const sk=H.o.sk;tone(sk,0x52606a,.35,.82);const T=H.torso,B=K2.bone(),hr=K2.mat('ghair',0x16120f,{roughness:.9});
  spine(K2,T,B,6,.12,.5,-.11,.03,K2.mat('gspur',0x2a2420,{roughness:.4}));
  /* long lank hair falling over the back and face */
  for(let k=0;k<11;k++){const a=(k/10-.5)*2.6;K2.horn(H.head,hr,.012,.2+(k%3)*.06,Math.sin(a)*.08,.12,-.02+Math.cos(a)*.05-.06,Math.PI-.25+Math.cos(a)*.15,0,Math.sin(a)*.35)}
  /* grave-rags and a rusted shackle with a broken chain */
  strips(K2,H.hips,K2.rag(0x2e2a26),5,.02,.11,.2,.22,.22,5);strips(K2,H.hips,K2.rag(0x2e2a26),4,.02,-.1,.18,.2,.2,6);
  const I=K2.iron();if(H.elR){const c=K2.add(H.elR,new TH.TorusGeometry(.05,.012,6,16),I,0,-.2,0);c.rotation.x=Math.PI/2;for(let k=0;k<3;k++){const l=K2.add(H.elR,new TH.TorusGeometry(.016,.005,5,10),I,0,-.24-k*.028,.02);l.rotation.y=k%2?Math.PI/2:0}}}
function skel(H,TH,TX,K2){const B=H.o.bm||H.o.sk;tone(H.o.bm,0x6a5a40,.55,.72);tone(H.o.sk,0x6a5a40,.55,.72);H.head.traverse(c=>{if(c.isMesh&&c.material.map===TX.bone)tone(c.material,0x6a5a40,.55,.72)});const I=K2.iron(),rust=K2.mat('rust',0x5a3018,{roughness:.85,metalness:.3}),p=H.head;
  /* dented open helm with a nose guard and a rusted crest */
  const dome=K2.add(p,new TH.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI*.52),I,0,.14,-.005,.118,.12,.128);
  K2.add(p,new TH.TorusGeometry(.122,.012,6,24),rust,0,.145,-.005).rotation.x=Math.PI/2;K2.slab(p,I,.016,.08,.012,0,.12,.122);
  for(let k=0;k<5;k++)K2.slab(p,rust,.01,.05+(k%2)*.02,.04,0,.27-Math.abs(k-2)*.012,.06-k*.045,0,0,0);
  /* a long tattered mantle hanging from the shoulders, belt of rusted chain */
  const cl=K2.rag(0x2a2226);strips(K2,H.torso,cl,7,.5,-.09,.32,.6,.34,7);for(const sh of[H.shL,H.shR])if(sh)K2.ball(sh,cl,.07,.035,.07,0,.03,-.01);
  for(let k=0;k<9;k++){const a=k/9*Math.PI*2;const l=K2.add(H.hips,new TH.TorusGeometry(.018,.005,5,10),rust,Math.sin(a)*.11,.03,Math.cos(a)*.08);l.rotation.y=a+(k%2)*Math.PI/2}}
function goblin(H,TH,TX,K2){const sk=H.o.sk;tone(sk,0x5a5a2a,.4,.8);const L=K2.leather(),B=K2.bone(),p=H.head,T=H.torso;
  /* patched leather skullcap with a bent spike, ears poking out */
  K2.add(p,new TH.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI*.5),L,0,.15,-.01,.125,.1,.12);K2.horn(p,K2.iron(),.016,.1,0,.27,-.02,-.2,0,0);
  /* scrap pauldron on one shoulder, satchel, bone charms, foot wraps */
  if(H.shL){const sp=K2.add(H.shL,new TH.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI*.5),K2.iron(),0,.03,0,.085,.06,.085);sp.rotation.z=.3;K2.horn(H.shL,B,.012,.07,.03,.09,0,0,0,-.5)}
  const bag=K2.ball(H.hips,L,.05,.06,.035,-.12,-.02,.03);K2.slab(T,L,.02,.5,.008,0,.3,.11,0,0,.75);
  for(let k=0;k<4;k++)K2.horn(T,B,.008,.04,(k-1.5)*.03,.44,.1,Math.PI,0,0);
  for(const f of[H.ftL,H.ftR])if(f)K2.add(f,new TH.CylinderGeometry(.05,.05,.04,10),K2.rag(0x5a4a34),0,.01,.02)}
function lizard(H,TH,TX,K2){const sk=H.o.sk;tone(sk,0x3a4a2a,.35,.82);if(H.o.tm)tone(H.o.tm,0x3a4a2a,.35,.82);const fin=K2.mat('lfin',0xa02a18,{roughness:.55,side:TH.DoubleSide}),T=H.torso,L=K2.leather(),B=K2.bone();
  /* a crimson sail of spines from crown to tail tip */
  for(let k=0;k<6;k++){const y=.55-k*.08;K2.horn(T,fin,.03,.16+.06*Math.sin(k/5*Math.PI),0,y,-.12-.01*k,-.7,0,0,.4)}
  for(let k=0;k<3;k++)K2.horn(H.head,fin,.02,.12-k*.02,0,.22-k*.03,-.04-k*.05,-.9,0,0,.4);
  if(H.tail)H.tail.forEach((q,i)=>K2.horn(q,fin,.016*(1-i/8),.08*(1-i/7),0,.05*(1-i/8),-.05,-1.2,0,0,.4));
  /* crossed baldric with tooth charms, bone-and-feather headband */
  for(const s of[-1,1]){const b=K2.slab(T,L,.035,.55,.012,0,.3,s*.14,0,0,s*.6)}
  for(let k=0;k<5;k++)K2.horn(T,B,.009,.045,(k-2)*.035,.42-Math.abs(k-2)*.02,.15,Math.PI,0,0);
  K2.add(H.head,new TH.TorusGeometry(.1,.01,6,20),L,0,.17,0).rotation.x=Math.PI/2+.15;for(const s of[-1,1])K2.horn(H.head,K2.mat('feath'+s,s>0?0xb08a40:0x2a3a4a,{roughness:.8}),.015,.16,s*.08,.25,-.05,-.4,0,s*.5,.4)}
Object.assign(MODELS,{ghoul,ghoul2:ghoul,skel,skel2:skel,goblin,lizard});

/* ---------- batch 3: scorpions, spiders, golems ---------- */
/* bristles along a leg segment: short dark hairs that break the smooth tube into a living outline */
function bristle(K2,p,m,n,len,r,y0,y1,z){for(let k=0;k<n;k++){const t=k/(n-1),a=k*2.4;K2.horn(p,m,r*.25,len,Math.cos(a)*r,y0+(y1-y0)*t,z+Math.sin(a)*r,Math.sin(a)*1.2,0,-Math.cos(a)*1.2)}}
function scorpX(H,TH,TX,K2){const o=H.o,s=o.s||1,metal=o.m.metalness>=.5;
  if(!metal){tone(o.m,0x3a1a12,.55,.78);tone(o.d,0x1a0c08,.5,.75)}else{tone(o.m,0x6a4a18,.45,.7);tone(o.d,0x3a2810,.45,.7)}
  const ridge=K2.mat('sridge'+o.d.color.getHex(),o.d.color.clone().multiplyScalar(.7).getHex(),{roughness:.35,metalness:o.d.metalness,envMapIntensity:.9});
  const T=H.trunk;
  /* armoured back plates with a keel and side spurs */
  for(let k=0;k<4;k++){const z=(.12-k*.1)*s;K2.ball(T,ridge,(.17-k*.012)*s,.03*s,.045*s,0,.085*s,z);K2.horn(T,ridge,.012*s,.06*s,0,.11*s,z,-.5,0,0);
    for(const x of[-1,1])K2.horn(T,ridge,.012*s,.07*s,x*.19*s,.02*s,z,0,0,-x*1.6)}
  /* tail: a spur on every segment, the sting thicker and hooked */
  H.tl.forEach((q,i)=>{K2.horn(q,ridge,.014*s,(.07-i*.006)*s,0,.06*s,-.04*s,-.6,0,0);for(const x of[-1,1])K2.ball(q,ridge,.02*s,.018*s,.03*s,x*.05*s,.01*s,-.04*s)});
  if(H.sting)K2.horn(H.sting,K2.mat('sting',0x120604,{roughness:.25}),.032*s,.2*s,0,-.07*s,-.07*s,Math.PI*.75,0,0);
  /* serrated pincers */
  for(const c of H.claws){const pc=c.j.parent;for(let k=0;k<5;k++)K2.horn(pc,ridge,.008*s,.035*s,-c.x*.03*s,.0,(.06+k*.025)*s,0,0,c.x*1.4);K2.horn(pc,ridge,.014*s,.08*s,c.x*.05*s,.02*s,.0,0,0,-c.x*1.2)}
  /* leg bristles */
  const hm=K2.mat('shair',0x140a06,{roughness:.6});for(const L of H.legs)bristle(K2,L.a,hm,4,.05*s,.014*s,.05*s,.12*s,.1*s)}
function spiderX(H,TH,TX,K2){const o=H.o,s=o.s||1;if(o.m.map===TX.fur){tone(o.m,0x2a2018,.4,.8);tone(o.d,0x140e0a,.4,.8);if(o.hair)tone(o.hair,0x3a2e22,.3,.85)}
  const hm=o.hair||o.d,T=H.trunk,glow=o.mk&&o.mk.emissive&&o.mk.emissiveIntensity>.5;
  /* knobbly leg joints and long bristles on every segment */
  for(const L of H.legs){bristle(K2,L.a,hm,5,.06*s,.022*s,.04*s,.2*s,.12*s);const b=L.a.children.find(c=>c.isGroup);if(b){bristle(K2,b,hm,5,.05*s,.015*s,-.04*s,-.3*s,.05*s);K2.ball(b,o.d,.03*s,.028*s,.03*s,0,0,0)}}
  /* abdomen: a shaggy crown of spines and a pale skull-like marking (our own pattern) */
  const ab=T.children.find(c=>c.isGroup&&c.children.length>20);if(ab){for(let k=0;k<14;k++){const a=k*2.4,r=.13+.05*(k%2);K2.horn(ab,hm,.012*s,(.08+.03*(k%3))*s,Math.cos(a)*r*s,(.14+.04*Math.sin(k))*s,(-.2+Math.sin(a)*r)*s,-.4+Math.sin(a)*.5,0,-Math.cos(a)*.6)}
    const mk=glow?o.mk:K2.mat('smark',0x8a7a5a,{roughness:.7});for(const x of[-1,1])K2.ball(ab,mk,.035*s,.012*s,.03*s,x*.045*s,.19*s,-.14*s);K2.ball(ab,mk,.03*s,.012*s,.06*s,0,.2*s,-.24*s);K2.ball(ab,mk,.05*s,.01*s,.015*s,0,.18*s,-.3*s)}
  /* heavier fangs */
  for(const c of H.claws)K2.horn(c.j,K2.mat('fang',0x0a0604,{roughness:.2,metalness:.2}),.02*s,.1*s,0,-.08*s,.02*s,Math.PI-.2,0,0)}
function golemX(H,TH,TX,K2,type){const I=K2.iron(),rust=K2.mat('rust',0x5a3018,{roughness:.85,metalness:.3});
  /* broken shackles and hanging chain on the wrists, rubble on the shoulders */
  for(const h of[H.elL,H.elR])if(h){const c=K2.add(h,new TH.TorusGeometry(.1,.025,6,16),I,0,-.18,0);c.rotation.x=Math.PI/2;for(let k=0;k<4;k++){const l=K2.add(h,new TH.TorusGeometry(.03,.009,5,10),k%2?rust:I,.06,-.23-k*.05,.04);l.rotation.y=k%2?Math.PI/2:0}}
  if(type==='sgolem'){const mo=K2.mat('moss',0x2a3a18,{map:TX.fur,roughness:.95});for(const sh of[H.shL,H.shR])if(sh)for(let k=0;k<6;k++)K2.horn(sh,mo,.018,.12+(k%3)*.05,(k-2.5)*.035,-.02,.12,Math.PI-.1,0,(k-2.5)*.1)}}
Object.assign(MODELS,{scorp:scorpX,kscorp:scorpX,bscorp:scorpX,spider:spiderX,vspider:spiderX});
for(const g of['sgolem','rgolem','cgolem','mgolem','ogolem','tgolem','igolem'])MODELS[g]=(H,TH,TX,K2)=>golemX(H,TH,TX,K2,g);

/* ---------- the frost kingdom (our own designs over the frost copies): cold palette, ice crystals, glowing eyes ----------
   the bake grade takes about half the saturation and warms the blues, so these colours are picked deeper and bluer than they will read */
function recol(H,fn){const C=new Map();H.root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material)||!o.material.color)return;const m=o.material;if(C.has(m)){o.material=C.get(m);return}const f=fn(m,o);if(!f){C.set(m,m);return}const n=m.clone();n.userData={};f(n);C.set(m,n);o.material=n})}
const isGlow=m=>m.emissive&&(m.emissive.r+m.emissive.g+m.emissive.b)*(m.emissiveIntensity||1)>.6;
const lumOf=c=>.3*c.r+.59*c.g+.11*c.b;
/* re-tint a whole body along a dark->light ice ramp, keeping each part's relative brightness */
function frost(H,dark,light,o={}){const TH=window.THREE,D=new TH.Color(dark),Lc=new TH.Color(light);let lo=9,hi=-9;
  H.root.traverse(q=>{if(q.isMesh&&q.material&&q.material.color&&!isGlow(q.material)){const l=lumOf(q.material.color);lo=Math.min(lo,l);hi=Math.max(hi,l)}});
  recol(H,(m,q)=>isGlow(m)||(o.skip&&o.skip(m,q))?null:(n=>{const t=hi-lo>.02?(lumOf(m.color)-lo)/(hi-lo):.6;n.color.copy(D).lerp(Lc,Math.pow(t,o.g||.8));
    if(o.rough!=null)n.roughness=o.rough;if(o.metal!=null)n.metalness=o.metal;if(o.em){n.emissive=new TH.Color(o.em);n.emissiveIntensity=o.ei||.35}else if(n.emissive)n.emissive.setHex(0);
    if(o.op){n.transparent=true;n.opacity=o.op}if(o.map!==undefined&&n.map!==TX0.hide)n.map=o.map}))}
let TX0={},ICEL=[];
/* crystals must not grow the body's box: the game fits each model to its height, so a tall shard would shrink the whole monster */
/* the point is the ornament's root pulled inside the body's own box, expressed in the ornament's space (kept for later geometry swaps) */
function ptBox(o,B0){const TH=window.THREE;if(!o.userData.mfxPtL){o.updateMatrixWorld(true);const w=o.localToWorld(new TH.Vector3());if(B0&&!B0.isEmpty())B0.clampPoint(w,w);o.userData.mfxPtL=o.worldToLocal(w).toArray()}
  const v=new TH.Vector3(...o.userData.mfxPtL);if(!isFinite(v.x+v.y+v.z))v.set(0,0,0);o.geometry.boundingBox=new TH.Box3(v.clone(),v.clone())}
function keepBox(H,b0){/* the game fits each model to its box height, so ornaments (horns, crowns, shards) get a bounding box of a single point at their root:
  they still draw in full, but the body keeps exactly the size it had without them */
  const TH=window.THREE,B0=new TH.Box3(),T=new TH.Box3(),orn=new Set(ICEL);H.root.updateMatrixWorld(true);H.root.traverse(q=>{if(q.isMesh&&!orn.has(q)&&!q.userData.mfxOrn&&q.geometry){if(!q.geometry.boundingBox)q.geometry.computeBoundingBox();T.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld);B0.union(T)}});
  for(const o of ICEL){if(!o.isMesh||!o.geometry)continue;o.userData.mfxOrn=1;o.frustumCulled=false;o.geometry=o.geometry.clone();o.geometry.userData.mfxPt=1;ptBox(o,B0)}}
function ICEK(K2,TH){const ice=K2.mat('icecr',0xc4e4f6,{roughness:.06,metalness:.12,transparent:true,opacity:.86,emissive:0x2a6cb0,emissiveIntensity:.42,envMapIntensity:1.6});
  const OCT=new TH.OctahedronGeometry(1,0);return{ice,cr:(p,x,y,z,r,l,rx=0,rz=0,ry=0)=>{const o=K2.add(p,OCT,ice,x,y,z,r,l,r);o.rotation.set(rx,ry,rz);ICEL.push(o);return o},
    eye:(p,x,y,z,r=.012)=>K2.ball(p,K2.glow(0x7fe4ff),r,r*.7,r*.6,x,y,z)}}
/* a ridge of ice shards along a four-legged back */
function backShards(C,T,s,n=7,len=1){for(let k=0;k<n;k++){const z=(.3-k*.6/(n-1))*s;C.cr(T,(k%2?.035:-.035)*s,(.13+.015*Math.sin(k))*s,z,.026*s,(.08+.04*(k%3))*s*len,-1.15,(k%2?-.45:.45))}}
/* hanging icicles under a limb */
function icicles(C,p,y,n=3,z=.05,r=.012){for(let k=0;k<n;k++)C.cr(p,(k-(n-1)/2)*.03,y,z,r,.06+k%2*.03)}
/* long ice talons on both hands */
function talons(C,H,l=.1){for(const h of[H.handL,H.handR])if(h)for(let k=0;k<3;k++)C.cr(h,(k-1)*.025,-.08-l*.5,.03,.01,l,.25,(k-1)*.25)}
/* shaggy fur tufts on the shoulders and upper arms */
function tufts(K2,H,fur){for(const e of[H.elL,H.elR,H.shL,H.shR])if(e)for(let k=0;k<5;k++){const a=k*1.25;K2.horn(e,fur,.03,.14,Math.cos(a)*.06,-.05,Math.sin(a)*.06,Math.PI+Math.sin(a)*.3,0,Math.cos(a)*.3)}}
function isLeg(H,o){return!!(H.legs&&H.legs.some(L=>[L.th,L.kn,L.a].includes(o.parent)))}
function fwolf(H,TH,TX,K2){const C=ICEK(K2,TH);frost(H,0x5a5e66,0xeceef0,{rough:.85,g:.7,skip:(m)=>m.metalness>.5});recol(H,(m,o)=>isLeg(H,o)?(n=>{n.color.multiplyScalar(.6)}):null);
  const s=H.o.s||1;backShards(C,H.trunk,s);for(let k=0;k<5;k++)C.cr(H.head,(k-2)*.025*s,-.08*s,.12*s,.01*s,.05*s,0,0)}
function iboar(H,TH,TX,K2){const C=ICEK(K2,TH);recol(H,(m,o)=>isGlow(m)?null:(n=>{const L=lumOf(m.color);n.color.setHex(L<.12?0x14100c:L<.3?0x3e2e22:0x6e5a48);n.roughness=.88}));
  const s=H.o.s||1;backShards(C,H.trunk,s,9,1.3);for(const x of[-1,1])C.cr(H.head,x*.06*s,-.01*s,.17*s,.02*s,.11*s,-1.1,x*.45);for(const x of[-1,1])C.eye(H.head,x*.05*s,.05*s,.12*s,.012*s)}
function yeti(H,TH,TX,K2){const C=ICEK(K2,TH);
  /* the ogre's topknot and hair go: a yeti's crown is a rounded fur cap */
  for(const c of[...H.head.children])if(c.isMesh&&c.position.y>.2&&!isGlow(c.material))c.visible=false;
  recol(H,(m,o)=>isGlow(m)||m.metalness>.5?null:(n=>{const face=o.parent===H.head&&o.material.map===TX.hide;n.color.setHex(face?0x3a3a44:0xe6dcc6);n.roughness=.9;if(!face)n.map=TX.fur}));
  const fur=K2.mat('yfur2',0xf2eadc,{map:TX.fur,roughness:.95}),T=H.torso,bw=H.o.bw||1;
  for(let k=0;k<7;k++){const a=(k-3)*.4;K2.horn(H.head,fur,.035,.1,Math.sin(a)*.09,.2,Math.cos(a)*.06-.03,-.5,0,-a*.6)}
  for(let k=0;k<12;k++){const a=(k/11-.5)*3;K2.horn(T,fur,.05,.22+(k%3)*.06,Math.sin(a)*.2*bw,.5,Math.cos(a)*.12*bw-.02,Math.PI-.15,0,Math.sin(a)*.35)}
  tufts(K2,H,fur);for(const e of[H.elL,H.elR])if(e)icicles(C,e,-.26);
  for(const x of[-1,1])C.eye(H.head,x*.045,.135,.125,.014)}
function itroll(H,TH,TX,K2){const C=ICEK(K2,TH);frost(H,0x24302a,0x7c9080,{rough:.8,skip:(m)=>m.metalness>.5});
  const fur=K2.mat('tpelt',0x6a4a30,{map:TX.fur,roughness:.95}),T=H.torso;tufts(K2,H,fur);
  for(let k=0;k<6;k++)C.cr(T,(k%2?.08:-.08)*(1+k*.1),.3+k*.06,-.18,.03,.1+(k%3)*.05,-.8,(k%2?-.3:.3));for(const e of[H.elL,H.elR])if(e)icicles(C,e,-.3,4);if(H.wpn)for(let k=0;k<5;k++){const a=k*1.26;C.cr(H.wpn,Math.cos(a)*.05,.3+(k%2)*.06,Math.sin(a)*.05,.02,.09,Math.sin(a)*.9,-Math.cos(a)*.9)}}
function iwwolf(H,TH,TX,K2){const C=ICEK(K2,TH);recol(H,(m,o)=>isGlow(m)||m.metalness>.5?null:(n=>{n.color.setHex(isLeg(H,o)?0x2e2e36:0x4a4a56);n.roughness=.85}));
  const T=H.torso;for(let k=0;k<6;k++)C.cr(T,(k%2?.05:-.05),.25+k*.07,-.16,.022,.08+(k%3)*.04,-.9,(k%2?-.3:.3));
  for(const sh of[H.shL,H.shR])if(sh)for(let k=0;k<3;k++)C.cr(sh,(k-1)*.04,.1+(k%2)*.03,-.02,.018,.08+(k%2)*.04,-.3,(k-1)*.35);talons(C,H,.1);
  const mane=K2.mat('wmane',0xf4f4f0,{map:TX.fur,roughness:.95});for(let k=0;k<10;k++){const a=(k/9-.5)*3.4;K2.horn(T,mane,.04,.16+(k%3)*.04,Math.sin(a)*.16,.52,Math.cos(a)*.1-.04,Math.PI-.4,0,Math.sin(a)*.4)}}
function iwraith(H,TH,TX,K2){const C=ICEK(K2,TH),p=H.head;frost(H,0x2a8a78,0xb8f4e4,{em:0x1a8a70,ei:.45,op:.84});
  for(let k=0;k<7;k++){const a=(k-3)*.32;C.cr(p,Math.sin(a)*.1,.27+(3-Math.abs(k-3))*.02,Math.cos(a)*.08-.04,.014,.07+(3-Math.abs(k-3))*.03,-.2,-a*.6)}
  for(const x of[-1,1])C.eye(p,x*.035,.12,.115,.016);for(let k=0;k<5;k++){const a=k*1.26;C.cr(H.torso,Math.cos(a)*.32,.2+(k%2)*.22,Math.sin(a)*.22,.03,.08,a,.5)}
  strips(K2,H.hips,K2.mat('wrag3',0x4ac0a4,{map:TX.rag,transparent:true,opacity:.7,side:TH.DoubleSide,roughness:.9,emissive:0x1a7a64,emissiveIntensity:.4}),8,-.82,0,.5,.25,.5,9)}
function ighoul(H,TH,TX,K2){const C=ICEK(K2,TH);frost(H,0x241a2e,0xb4a6c2,{rough:.65,g:1.2});for(const e of[H.elL,H.elR])if(e)icicles(C,e,-.24);
  for(let k=0;k<5;k++)C.cr(H.torso,(k-2)*.05,.32+(2-Math.abs(k-2))*.05,-.14,.018,.07+(2-Math.abs(k-2))*.03,-1,(k-2)*.25);talons(C,H,.12);
  for(const sh of[H.shL,H.shR])if(sh)for(let k=0;k<2;k++)C.cr(sh,(k-.5)*.05,.1,-.02,.018,.09,-.3,(k-.5)*.6)}
function iknight(H,TH,TX,K2){const C=ICEK(K2,TH);recol(H,(m,o)=>isGlow(m)?null:(n=>{if(n.metalness>.4){n.color.setHex(0xc4c8d0);n.metalness=.6;n.roughness=.25;n.envMapIntensity=1.3}else{n.color.setHex(0x8a1a24)}}));
  for(const sh of[H.shL,H.shR])if(sh)for(let k=0;k<4;k++)C.cr(sh,(k-1.5)*.04,.14+(k%2)*.03,-.02,.022,.1+(k%2)*.05,-.2,(k-1.5)*.35);
  for(let k=0;k<3;k++)C.cr(H.head,(k-1)*.05,.3,-.02,.02,.1+(k==1?.06:0),-.2,(k-1)*.4);
  K2.ball(H.head,K2.glow(0x7fe4ff),.05,.006,.006,0,.13,.125);strips(K2,H.torso,K2.mat('kcape2',0x6a1018,{map:TX.rag,roughness:.9,side:TH.DoubleSide}),6,.5,-.17,.4,.75,.42,11)}
function iglem(H,TH,TX,K2){const C=ICEK(K2,TH);frost(H,0x1e4c96,0x9ad6ff,{rough:.18,metal:.15,op:.95,em:0x0a3a6a,ei:.45,g:.7});
  for(const sh of[H.shL,H.shR])if(sh)for(let k=0;k<4;k++)C.cr(sh,(k-1.5)*.06,.22+(k%2)*.06,-.04,.04,.2+(k%3)*.08,-.3,(k-1.5)*.3);
  for(let k=0;k<5;k++)C.cr(H.torso,(k-2)*.07,.5+(2-Math.abs(k-2))*.04,-.18,.045,.18+(2-Math.abs(k-2))*.08,-.6,(k-2)*.2);
  for(const h of[H.handL,H.handR])if(h)for(let k=0;k<3;k++)C.cr(h,(k-1)*.05,-.12,.08,.025,.09,.4,(k-1)*.4)}
function igargo(H,TH,TX,K2){const C=ICEK(K2,TH);frost(H,0x2a2e36,0x8c94a0,{rough:.85,metal:.05,g:.8});
  for(const sh of[H.shL,H.shR])if(sh)for(let k=0;k<3;k++)C.cr(sh,(k-1)*.05,.16+(k%2)*.04,-.03,.026,.12+(k%2)*.06,-.3,(k-1)*.35);
  for(const x of[-1,1])C.cr(H.head,x*.07,.2,-.03,.016,.09,-.5,x*.5);for(let k=0;k<4;k++)C.cr(H.torso,0,.28+k*.08,-.17,.02,.07+(k%2)*.03,-1,0);talons(C,H,.09);for(const x of[-1,1])C.eye(H.head,x*.04,.13,.12,.013)}
function ispider(H,TH,TX,K2){const C=ICEK(K2,TH),s=H.o.s||1;frost(H,0x08080c,0x3a3644,{rough:.35,metal:.2,g:1.1});
  const T=H.trunk;for(let k=0;k<6;k++){const a=k*1.05;C.cr(T,Math.cos(a)*.09*s,.17*s,(-.24+Math.sin(a)*.09)*s,.026*s,(.08+.04*(k%2))*s,-1.1+Math.sin(a)*.3,-Math.cos(a)*.7)}}
function iwitch(H,TH,TX,K2,queen){const C=ICEK(K2,TH),p=H.head,T=H.torso;
  recol(H,(m,o)=>isGlow(m)?null:(n=>{const hair=m.map===TX.fur;if(hair){n.color.setHex(queen?0xeef6ff:0xa8c0e0);return}if(o.parent===p){n.color.setHex(0xc4dcf4);return}
    n.color.setHex(queen?0xe8eef6:0x3a1a5a);n.transparent=queen;n.opacity=queen?.92:1;n.emissive=new (window.THREE.Color)(queen?0x3a6aa0:0x2a0a48);n.emissiveIntensity=queen?.25:.3;n.map=TX.rag}));
  for(const x of[-1,1])C.eye(p,x*.035,.12,.105,.012);
  /* white fur collar, ice staff with a crystal head */
  K2.add(T,new TH.TorusGeometry(.17,.05,8,20),K2.mat('wcol',0xeef4ff,{map:TX.fur,roughness:.95}),0,.5,0).rotation.x=Math.PI/2;
  if(H.handR){K2.rod(H.handR,K2.mat('wstaff',0x1c3a66,{roughness:.5}),.016,.02,1.2,0,.95,.02,0);C.cr(H.handR,0,1.02,.02,.045,.13);for(let k=0;k<3;k++)C.cr(H.handR,Math.cos(k*2.1)*.04,.96,Math.sin(k*2.1)*.04+.02,.015,.07,Math.sin(k*2.1)*.5,-Math.cos(k*2.1)*.5)}
  if(queen){/* tall crystal crown, a deep blue train and shards circling her */for(let k=0;k<9;k++){const a=(k-4)*.3;C.cr(p,Math.sin(a)*.1,.24+(4-Math.abs(k-4))*.025,Math.cos(a)*.09-.02,.018,.08+(4-Math.abs(k-4))*.04,-.15,-a*.5)}
    strips(K2,T,K2.mat('qcape',0x123a80,{map:TX.rag,roughness:.85,side:TH.DoubleSide,emissive:0x082a66,emissiveIntensity:.45}),8,.48,-.15,.42,1.1,.46,13);
    for(let k=0;k<6;k++){const a=k*1.05;C.cr(T,Math.cos(a)*.42,.15+(k%3)*.18,Math.sin(a)*.3,.035,.1,a,.6)}}}
/* each frost kin is first built with its mainland remodel (if it has one), then frozen over */
const ICEB={fwolf:'dwolf',yeti:'ogre',iwraith:'wraith',iknight:'dknight',iglem:'sgolem',iwitch:'banshee',iqueen:'banshee',iboar:'boar',ispider:'spider',ighoul:'ghoul',iwwolf:'wwolf',itroll:'gtroll',igargo:'gargo'};
const ICEF={fwolf,yeti,iwraith,iknight,iglem,iboar,ispider,ighoul,iwwolf,itroll,igargo,iwitch:(H,TH,TX,K2)=>iwitch(H,TH,TX,K2,0),iqueen:(H,TH,TX,K2)=>iwitch(H,TH,TX,K2,1)};
for(const k in ICEF)MODELS[k]=(H,TH,TX,K2)=>{TX0=TX;const b=MODELS[ICEB[k]];if(b)b(H,TH,TX,K2);H.root.updateMatrixWorld(true);const b0=new TH.Box3().setFromObject(H.root);ICEL=[];ICEF[k](H,TH,TX,K2);keepBox(H,b0);ICEL=[]};

/* ---------- the abyss, floor 2: corrupted kin a step above their floor-1 selves (our own designs): violet soul-fire, black iron, bone spurs ---------- */
/* where a ray from outside first meets the part's own surface (part-local coords): ornaments sit on the real armour, hood or skull */
const RC=new (window.THREE?window.THREE.Raycaster:Object)();
function hit(p,o,d,f){const TH=window.THREE;p.updateMatrixWorld(true);const O=p.localToWorld(new TH.Vector3(...o)),D=p.localToWorld(new TH.Vector3(...o).add(new TH.Vector3(...d))).sub(O).normalize();
  RC.set(O,D);const ms=[];p.traverse(q=>{if(q.isMesh&&q.visible&&!ICEL.includes(q))ms.push(q)});const h=RC.intersectObjects(ms,false)[0];return h?p.worldToLocal(h.point.clone()).toArray():f}
const backOf=(p,x,y,f)=>hit(p,[x,y,-3],[0,0,1],[x,y,f])[2],topOf=(p,x,z,f)=>hit(p,[x,3,z],[0,-1,0],[x,f,z])[1],frontOf=(p,x,y,f)=>hit(p,[x,y,3],[0,0,-1],[x,y,f])[2];
function AKIT(K2,TH,TX){const vg=K2.glow(0x8a5cff),B=K2.mat('abone',0xcfc2a8,{map:TX.bone,roughness:.5}),I=K2.mat('aIron',0x241c2c,{metalness:.85,roughness:.35,envMapIntensity:1.1}),
    rim=K2.mat('aRim',0xa080d0,{metalness:.8,roughness:.3});
  const sp=(p,m,r,h,x,y,z,rx=0,ry=0,rz=0)=>{const o=K2.horn(p,m,r,h,x,y,z,rx,ry,rz);ICEL.push(o);return o};
  return{vg,B,I,rim,sp,eye:(p,x,y,z,r=.014)=>K2.ball(p,vg,r,r*.7,r*.6,x,y,z),
    /* a ridge of bone spurs down the back */spine:(T,n,y0,y1,z,len=.1,r=.02)=>{for(let k=0;k<n;k++){const t=k/(n-1||1),y=y1+(y0-y1)*t;sp(T,B,r,len*(1-.3*Math.abs(t-.4)),0,y,backOf(T,0,y,z)+.01,-1.25,0,0)}},
    /* rune scars: small violet glows laid on a surface */runes:(p,pts,r=.012)=>{for(const[x,y,z]of pts)K2.ball(p,vg,r,r*1.6,r*.4,x,y,Math.max(z,frontOf(p,x,y,z)+r*.2))},
    /* curled horns on a head */horns:(p,x,y,z,r,h,out=1)=>{for(const sx of[-1,1])sp(p,B,r,h,sx*x,y,z,-.12,0,-sx*.6*out)},
    shackle:(h)=>{const c=K2.add(h,new TH.TorusGeometry(.07,.02,6,14),I,0,-.18,0);c.rotation.x=Math.PI/2;for(let k=0;k<4;k++){const l=K2.add(h,new TH.TorusGeometry(.028,.008,5,10),I,.05,-.22-k*.045,.03);l.rotation.y=k%2?Math.PI/2:0}},
    orbs:(p,n,r,y,s=.03)=>{for(let k=0;k<n;k++){const a=k*6.283/n;K2.ball(p,vg,s,s,s,Math.cos(a)*r,y+(k%2)*.12,Math.sin(a)*r)}}}}
function zombie2(H,TH,TX,K2){const A=AKIT(K2,TH,TX),T=H.torso;recol(H,(m,o)=>isGlow(m)?null:(n=>{const L=lumOf(m.color);n.color.lerp(new (window.THREE.Color)(0x5a3c86),.6).multiplyScalar(L<.25?.8:1)}));A.horns(H.head,.07,.17,-.02,.04,.26,.9);
  /* bone spurs burst from spine and shoulders, a violet soul-light burns through the split ribs, shackles on both wrists */
  A.spine(T,5,.12,.46,-.13,.2,.034);for(const sh of[H.shL,H.shR])if(sh){A.sp(sh,A.B,.03,.2,0,.08,-.02,-.3,0,0);A.sp(sh,A.B,.022,.13,.04,.05,-.04,-.6,0,-.6)}
  for(const[x,y]of[[.05,.34],[-.05,.3],[.02,.24],[-.03,.4]])K2.ball(T,A.vg,.045,.03,.012,x,y,frontOf(T,x,y,.15)+.003);for(const x of[-1,1])A.eye(H.head,x*.038,.12,.11,.028);for(const e of[H.elL,H.elR])if(e)A.shackle(e)}
function ghoul2(H,TH,TX,K2){const A=AKIT(K2,TH,TX),T=H.torso;recol(H,(m,o)=>isGlow(m)?null:(n=>{n.color.lerp(new (window.THREE.Color)(0x4a3070),.6)}));A.horns(H.head,.06,.16,-.03,.04,.28,1.1);
  for(const[x,y]of[[.04,.32],[-.05,.26],[0,.2]])K2.ball(T,A.vg,.04,.028,.012,x,y,frontOf(T,x,y,.14)+.003);A.spine(T,7,.05,.5,-.15,.22,.03);for(const x of[-1,1])A.eye(H.head,x*.036,.11,.11,.028);
  for(const h of[H.handL,H.handR])if(h)for(let k=0;k<3;k++)A.sp(h,A.vg,.016,.24,(k-1)*.03,-.1,.03,Math.PI-.3,0,(k-1)*.25);for(const sh of[H.shL,H.shR])if(sh)K2.ball(sh,A.B,.08,.05,.08,0,.06,0);A.runes(T,[[.05,.3,.14],[-.06,.25,.15]])}
function skel2(H,TH,TX,K2){const A=AKIT(K2,TH,TX),T=H.torso,p=H.head;recol(H,(m,o)=>isGlow(m)||m.metalness>.5?null:(n=>{n.color.lerp(new (window.THREE.Color)(0x8a70b0),.5)}));
  /* black iron breastplate with a violet sigil, horned half-helm, round spiked shield, tattered cape */
  K2.ball(T,A.I,.17,.16,.13,0,.32,.02);K2.ball(T,A.rim,.175,.03,.135,0,.2,.02);A.runes(T,[[0,.36,.15],[0,.29,.152],[.06,.32,.14],[-.06,.32,.14]],.026);
  K2.ball(p,A.I,.13,.09,.13,0,.15,-.01);A.horns(p,.09,.18,-.02,.04,.26,.9);
  for(const sh of[H.shL,H.shR])if(sh){K2.ball(sh,A.I,.09,.06,.09,0,.04,0);A.sp(sh,A.rim,.016,.09,0,.09,0,0,0,0)}
  if(H.handL){const g=new TH.Group();g.position.set(-.06,-.06,.08);g.rotation.set(0,-.4,Math.PI/2);H.handL.add(g);const d=K2.add(g,new TH.CylinderGeometry(.16,.16,.03,LOW?10:18),A.I,0,0,0);
    K2.add(g,new TH.TorusGeometry(.16,.015,6,20),A.rim,0,0,0).rotation.x=Math.PI/2;A.sp(g,A.rim,.025,.08,0,.03,0,0,0,0);A.runes(g,[[0,.02,.09],[.08,.02,-.04],[-.08,.02,-.04]],.01)}
  strips(K2,T,K2.mat('acape',0x1c1224,{map:TX.rag,roughness:.9,side:TH.DoubleSide}),6,.48,-.15,.36,.6,.4,7);for(const x of[-1,1])A.eye(p,x*.035,.12,.1,.028)}
function skull2(H,TH,TX,K2){const A=AKIT(K2,TH,TX),p=H.head;recol(H,(m,o)=>isGlow(m)?(n=>{n.emissive.setHex(0xa040ff)}):(n=>{n.color.lerp(new (window.THREE.Color)(0x4a3a2a),.3)}));
  /* hellfire: ram horns, a crown of violet flame tongues, jaw spurs */
  A.horns(p,.08,.14,-.03,.035,.22,1.1);for(let k=0;k<7;k++){const a=(k-3)*.42;const o=K2.horn(p,K2.glow(0xc060ff),.016,.06+(3-Math.abs(k-3))*.02,Math.sin(a)*.08,.2,Math.cos(a)*.07-.03,-.2,0,-a*.5);ICEL.push(o)}
  for(const x of[-1,1])A.sp(p,A.B,.008,.04,x*.05,.0,.09,Math.PI-.4,0,x*.3)}
function wraith2(H,TH,TX,K2){const A=AKIT(K2,TH,TX),p=H.head;recol(H,(m,o)=>isGlow(m)?null:(n=>{if(m.map!==TX.bone){n.color.setHex(0x3a2456);if(n.emissive){n.emissive.setHex(0x4a1a80);n.emissiveIntensity=.4}}}));
  /* broken bone crown, chains wound round the body, long violet talons */
  for(let k=0;k<5;k++){const a=(k-2)*.4;const x=Math.sin(a)*.1,z=Math.cos(a)*.08-.02;A.sp(p,A.B,.026,.14+(2-Math.abs(k-2))*.07,x,topOf(p,x,z,.22)-.04,z,-.25,0,-a*.7)}
  const T=H.torso;for(let k=0;k<10;k++){const a=k*.75;const l=K2.add(T,new TH.TorusGeometry(.03,.009,5,10),A.I,Math.cos(a)*.2,.1-k*.035,Math.sin(a)*.16);l.rotation.set(k%2?Math.PI/2:0,a,0)}
  strips(K2,H.hips,K2.mat('wrag2',0x5a2a90,{map:TX.rag,transparent:true,opacity:.85,side:TH.DoubleSide,roughness:.9,emissive:0x6a20c0,emissiveIntensity:.8}),8,-.82,0,.5,.25,.5,9);A.orbs(T,4,.36,.1,.04);for(const x of[-1,1])K2.ball(p,A.vg,.03,.02,.015,x*.04,.11,frontOf(p,x*.04,.11,.1)+.01)}
function banshee2(H,TH,TX,K2){const A=AKIT(K2,TH,TX),p=H.head,T=H.torso;recol(H,(m,o)=>isGlow(m)?null:(n=>{const hair=m.map===TX.fur;n.color.setHex(hair?0x1a1222:o.parent===p?0xb8b0c8:0x3a2452);if(!hair&&o.parent!==p&&n.emissive){n.emissive.setHex(0x3a0a6a);n.emissiveIntensity=.4}}));
  /* queen of the dead: tall bone crown with violet gems, high spiked collar, a halo of soul lights */
  for(let k=0;k<7;k++){const a=(k-3)*.34;const x=Math.sin(a)*.09,z=Math.cos(a)*.08-.02;A.sp(p,A.B,.022,.12+(3-Math.abs(k-3))*.06,x,topOf(p,x,z,.22)-.03,z,-.15,0,-a*.55)}for(const x of[-1,0,1])K2.ball(p,A.vg,.012,.012,.012,x*.05,.25,.07);
  for(let k=0;k<8;k++){const a=(k/7-.5)*3.6;A.sp(T,A.I,.014,.1+(k%2)*.04,Math.sin(a)*.15,.5,Math.cos(a)*.1-.05,-.4,0,Math.sin(a)*.6)}
  A.orbs(T,6,.42,.15,.045);for(const x of[-1,1])A.eye(p,x*.035,.12,.1,.022)}
function dknight2(H,TH,TX,K2,lord){const A=AKIT(K2,TH,TX),p=H.head,T=H.torso;
  recol(H,(m,o)=>isGlow(m)?null:(n=>{if(n.metalness>.4){n.color.setHex(lord?0x4a3264:0x3e3056);n.metalness=.65;n.roughness=.3}}));
  /* spiked pauldrons and violet rune seams; the lord adds great curled horns, a spiked crown, a long cape and a soul-fire blade */
  for(const sh of[H.shL,H.shR])if(sh)for(let k=0;k<(lord?4:3);k++)A.sp(sh,A.rim,.03,.17+(k%2)*.07,(k-1)*.05,.12,-.02,-.2,0,(k-1)*.4);K2.ball(p,A.vg,.055,.008,.008,0,.13,frontOf(p,0,.13,.12)+.004);if(H.wpn)for(let k=0;k<5;k++)K2.ball(H.wpn,A.vg,.01,.05,.006,0,.2+k*.12,0);
  A.runes(T,[[0,.38,.16],[.06,.3,.16],[-.06,.3,.16],[0,.22,.165]],.024);if(!lord)A.horns(p,.1,.2,-.02,.035,.22,.8);
  strips(K2,T,K2.mat('dcape'+(lord?1:0),lord?0x3a0c4a:0x1a1424,{map:TX.rag,roughness:.85,side:TH.DoubleSide,emissive:lord?0x1a0430:0,emissiveIntensity:.4}),lord?9:6,.5,-.17,.42,lord?1.05:.7,.44,11);
  if(lord){A.horns(p,.1,.2,-.02,.065,.5,1.1);for(let k=0;k<5;k++){const a=(k-2)*.35;A.sp(p,A.vg,.014,.07+(2-Math.abs(k-2))*.03,Math.sin(a)*.11,.25,Math.cos(a)*.1-.02,-.15,0,-a*.6)}
    A.orbs(T,5,.45,.2,.045);for(const sh of[H.shL,H.shR])if(sh)K2.ball(sh,A.B,.04,.045,.04,0,.08,.06)}}
const ABYB={zombie2:'zombie',ghoul2:'ghoul',skel2:'skel',skull2:'skull',wraith2:'wraith',banshee2:'banshee',dknight2:'dknight',dlord:'dknight'};
const ABYF={zombie2,ghoul2,skel2,skull2,wraith2,banshee2,dknight2:(H,TH,TX,K2)=>dknight2(H,TH,TX,K2,0),dlord:(H,TH,TX,K2)=>dknight2(H,TH,TX,K2,1)};
for(const k in ABYF)MODELS[k]=(H,TH,TX,K2)=>{const b=MODELS[ABYB[k]];if(b)b(H,TH,TX,K2);H.root.updateMatrixWorld(true);const b0=new TH.Box3().setFromObject(H.root);ICEL=[];ABYF[k](H,TH,TX,K2);keepBox(H,b0);ICEL=[]};

/* ---------- 솔빛 던전 boss, 폐광의 수정 거수: an old mine's guardian overgrown with sun-amber crystal (our own design) ---------- */
function sboss(H,TH,TX,K2){const am=K2.mat('amber',0xe89a2a,{roughness:.1,metalness:.1,transparent:true,opacity:.92,emissive:0xb04a00,emissiveIntensity:.75,envMapIntensity:1.3}),
    OCT=new TH.OctahedronGeometry(1,0),W=K2.mat('beam',0x8a6038,{map:TX.leather,roughness:.85}),I=K2.iron(),T=H.torso;
  recol(H,(m,o)=>(isGlow(m)||m.transparent||(m.emissive&&m.emissive.getHex()))?(n=>{n.color.setHex(0xe89a2a);n.emissive=new TH.Color(0xb04a00);n.emissiveIntensity=isGlow(m)?1.2:.7}):(n=>{const L=lumOf(m.color);if(n.metalness<.5)n.color.setHex(L<.22?0x4a3c30:0x7a6a56)}));
  const cr=(p,x,y,z,r,l,rx=0,rz=0)=>{const o=K2.add(p,OCT,am,x,y,z,r,l,r);o.rotation.set(rx,0,rz);ICEL.push(o);return o};
  /* great crystal clusters breaking out of the shoulders and back */
  for(const sh of[H.shL,H.shR])if(sh){const sx=sh===H.shL?-1:1;for(let k=0;k<5;k++)cr(sh,sx*(.02+k*.03),.14+(k%2)*.05,(k-2)*.04,.05+(k%2)*.02,.22+(k%3)*.12,(k-2)*.25,-sx*(.2+k*.15))}
  for(let k=0;k<6;k++){const a=(k-2.5)*.35;cr(T,Math.sin(a)*.14,.45+(2.5-Math.abs(k-2.5))*.05,backOf(T,Math.sin(a)*.14,.45,-.2)+.02,.05,.18+(2.5-Math.abs(k-2.5))*.1,-.9,a*.6)}
  /* a burning crystal heart in the chest */
  cr(T,0,.32,frontOf(T,0,.32,.2)+.01,.06,.1,0,0);K2.ball(T,K2.glow(0xffb040),.03,.03,.03,0,.32,frontOf(T,0,.32,.2)+.04);
  /* the mine it guarded: a timber yoke over the shoulders, two pickaxes driven into its back, a hanging lantern, iron rail bands on the forearms, crystal knuckles */
  K2.slab(T,W,.8,.08,.09,0,.52,-.04,0,0,0);for(const sx of[-1,1])K2.add(T,new TH.TorusGeometry(.05,.012,5,12),I,sx*.32,.52,-.04).rotation.y=Math.PI/2;
  for(const sx of[-1,1]){const g=new TH.Group();g.position.set(sx*.12,.3,backOf(T,sx*.12,.3,-.2));g.rotation.set(-.6,0,sx*.5);T.add(g);K2.rod(g,W,.012,.014,.5,0,.45,0);const hd=K2.add(g,new TH.BoxGeometry(.26,.03,.03),I,0,.45,0);hd.rotation.z=.12}
  const lan=new TH.Group();lan.position.set(.2,.1,.12);H.hips.add(lan);K2.rod(lan,I,.004,.004,.12,0,0,0);K2.add(lan,new TH.BoxGeometry(.06,.08,.06),I,0,-.16,0);K2.ball(lan,K2.glow(0xffc060),.024,.03,.024,0,-.16,0);
  for(const e of[H.elL,H.elR])if(e)for(let k=0;k<2;k++){const b=K2.add(e,new TH.TorusGeometry(.1,.018,5,14),I,0,-.08-k*.12,0);b.rotation.x=Math.PI/2}
  for(const h of[H.handL,H.handR])if(h)for(let k=0;k<4;k++)cr(h,(k-1.5)*.05,-.04,.1,.025,.07,1.2,(k-1.5)*.3)}
MODELS.sboss=(H,TH,TX,K2)=>{H.root.updateMatrixWorld(true);ICEL=[];sboss(H,TH,TX,K2);keepBox(H);ICEL=[]};

/* ---------- 가시멧돼지 remodel: a real wild-boar build (our own design) — heavy high shoulders falling to narrow hips, long wedge snout with a disc nose,
   upturned tusks, a black bristle mane down the spine with pale thorn-spikes growing through it, slim legs and a tufted tail ---------- */
function boarX(H,TH,TX,K2){const s=(H.o&&H.o.s)||1,T=H.trunk;
  /* keep the old shapes for the fit box (so the on-screen size is unchanged) but stop drawing them */
  for(const c of T.children)if(c.isMesh)c.visible=false;H.head.traverse(c=>{if(c.isMesh)c.visible=false});
  const fur=K2.mat('bfur',0x76624c,{map:TX.fur,roughness:.92}),dk=K2.mat('bdk',0x4a3a2c,{map:TX.fur,roughness:.95}),mane=K2.mat('bmane',0x261c14,{map:TX.fur,roughness:.95}),
    snt=K2.mat('bsnt',0x7a6250,{map:TX.fur,roughness:.85}),nose=K2.mat('bnose',0x4a2e2a,{roughness:.55}),ivory=K2.mat('btusk',0xece0c4,{map:TX.bone,roughness:.4}),
    thorn=K2.mat('bthorn',0xcab894,{map:TX.bone,roughness:.5}),eye=K2.glow(0xff5a20);
  const B=(m,rx,ry,rz,x,y,z)=>K2.ball(T,m,rx*s,ry*s,rz*s,x*s,y*s,z*s);
  /* body: shoulders and hump up front, a deep barrel, small hindquarters lower down */
  B(fur,.17,.18,.2,0,.04,.16);B(fur,.13,.13,.19,0,.16,.11);B(fur,.165,.155,.25,0,.0,-.04);B(fur,.14,.135,.14,0,-.02,-.24);B(dk,.13,.06,.2,0,-.11,.02);
  B(fur,.12,.14,.12,0,-.01,.3);B(fur,.1,.12,.1,0,-.03,.38);/* thick neck into the head */
  /* bristle mane from neck to mid-back, longest over the shoulders, with pale thorn spikes breaking through */
  for(let k=0;k<13;k++){const t=k/12,z=(.34-t*.56)*s,y=(.22+.06*Math.sin(Math.min(1,t*1.6)*Math.PI)-t*.1)*s,l=(.09+.08*Math.sin(Math.min(1,t*1.3)*Math.PI))*s;
    for(const x of[-1,-.5,0,.5,1]){const o=K2.horn(T,mane,.011*s,l*(1-Math.abs(x)*.3),x*.03*s,y-Math.abs(x)*.012*s,z,-.75,0,x*.6);ICEL.push(o)}}
  for(let k=0;k<9;k++){const t=k/8,z=(.26-t*.46)*s,y=(.24-t*.07+.03*Math.sin(t*3.1))*s;for(const x of(k%2?[-1,1]:[0])){const o=K2.horn(T,thorn,.016*s,(.16+.07*Math.sin(t*3.1))*s,x*.06*s,y,z,-.55,0,x*.55);ICEL.push(o)}}
  /* head: a wedge skull tipping down, long snout, disc nose, small eyes, pricked ears, curling tusks */
  const G=new TH.Group();G.rotation.x=.3;G.position.z=.04*s;H.head.add(G);const P=(m,rx,ry,rz,x,y,z)=>K2.ball(G,m,rx*s,ry*s,rz*s,x*s,y*s,z*s);
  P(fur,.1,.115,.13,0,.03,.0);P(fur,.09,.05,.1,0,.1,-.02);P(snt,.07,.075,.15,0,-.03,.15);P(snt,.055,.05,.1,0,-.06,.24);P(dk,.06,.035,.09,0,-.09,.14);
  K2.add(G,new TH.CylinderGeometry(.045*s,.05*s,.025*s,LOW?10:18),nose,0,-.055*s,.33*s).rotation.x=Math.PI/2;for(const x of[-1,1])P(K2.mat('bnost',0x120a08,{roughness:.6}),.009,.012,.006,x*.017,-.055,.343);
  for(const x of[-1,1]){P(K2.mat('beyeb',0x120c08,{roughness:.5}),.018,.014,.012,x*.07,.06,.1);P(eye,.01,.008,.006,x*.072,.06,.11);
    const e=K2.horn(G,dk,.03*s,.09*s,x*.075*s,.13*s,-.03*s,-.5,0,-x*.5);ICEL.push(e);
    const t=K2.horn(G,ivory,.022*s,.17*s,x*.055*s,-.07*s,.23*s,-.35,0,-x*.6);ICEL.push(t);const t2=K2.horn(G,ivory,.01*s,.06*s,x*.045*s,-.07*s,.2*s,-.9,0,-x*.3);ICEL.push(t2)}
  /* slim legs: a muscled upper leg, a thin shank and a cloven hoof (the old leg shapes stay for the fit box only) */
  const lh=(H.o&&H.o.lh)||.32,hoof=K2.mat('bhoof',0x0e0a08,{roughness:.4});for(const L of H.legs||[]){for(const q of[L.th,L.kn])for(const c of q.children)if(c.isMesh)c.visible=false;
    const fr=L.th.position.z>0;K2.ball(L.th,fur,.06*s,.1*s,.075*s,0,-.02*s,0);K2.rod(L.th,dk,.026*s,.036*s,lh*.55,0,-.04*s,0);K2.rod(L.kn,dk,.018*s,.024*s,lh*.48,0,0,0);
    for(const x of[-1,1])K2.ball(L.kn,hoof,.016*s,.022*s,.03*s,x*.012*s,-lh*.5,.008*s);K2.ball(L.kn,dk,.022*s,.02*s,.022*s,0,-lh*.42,0)}
  /* tail: thin with a dark tuft */
  if(H.tail){H.tail.traverse(c=>{if(c.isMesh)c.visible=false});const r=K2.rod(H.tail,dk,.008*s,.012*s,.14*s,0,.02*s,-.02*s,-2.3);K2.ball(r,mane,.025*s,.04*s,.025*s,0,-.14*s,0)}}
MODELS.boar=(H,TH,TX,K2)=>{H.root.updateMatrixWorld(true);ICEL=[];boarX(H,TH,TX,K2);keepBox(H);ICEL=[]};

/* ---------- realism pass, batch 1 (Lv1~5): believable materials and natural detail instead of toy shapes ---------- */
/* 이끼방울 / 꽃이끼방울: a wet, cloudy moss-gel with grit and twigs suspended inside, moss and grass growing on its crown, small dark beady eyes */
function slimeX(H,TH,TX,K2,flower){const s=(H.o&&H.o.s)||1,B=H.b;
  recol(H,(m,o)=>{if(m.transparent)return n=>{n.color.setHex(flower?0x6e8a48:0x4e7432);n.opacity=.86;n.roughness=.1;n.envMapIntensity=1.1};
    if(m.emissive&&m.emissive.getHex()===0xffffff)return n=>{n.emissive.setHex(0x9aa898);n.emissiveIntensity=.25;n.color.setHex(0xcfd8cc)};
    if(m.color.getHex()===0x101010)return n=>{n.color.setHex(0x0c0e08);n.roughness=.08};return n=>{n.color.lerp(new TH.Color(0x2e4a1e),.5)}});
  for(const c of B.children)if(c.isMesh&&c.material.color){const hx=c.material.color.getHex();if(hx===0xcfd8cc)c.scale.multiplyScalar(.4);if(hx===0x0c0e08)c.scale.multiplyScalar(.6)}
  const grit=K2.mat('sgrit',0x3a3226,{roughness:.9}),tw=K2.mat('stwig',0x4a3a26,{map:TX.leather,roughness:.85}),moss=K2.mat('smoss',0x3e5a22,{map:TX.fur,roughness:.95}),
    grass=K2.mat('sgrass',0x5a7a2e,{roughness:.8,side:TH.DoubleSide}),leaf=K2.mat('sleaf',0x7a5a26,{roughness:.8,side:TH.DoubleSide});
  for(let k=0;k<7;k++){const a=k*2.4,r=(.05+(k%3)*.05)*s;K2.ball(B,grit,.014*s,.012*s,.014*s,Math.cos(a)*r,(.1+(k%4)*.04)*s,Math.sin(a)*r)}
  for(let k=0;k<2;k++){const t=K2.rod(B,tw,.005*s,.006*s,.12*s,(k?.06:-.05)*s,(.18+k*.06)*s,(k?-.04:.05)*s,.6+k,0,1.1-k*.6)}
  const top=r=>(.17+.3*1.18*Math.sqrt(Math.max(0,1-(r/.3)**2)))*s;
  for(let k=0;k<9;k++){const a=k*2.4+.4,r=(.04+(k%4)*.035)*s,x=Math.cos(a)*r,z=Math.sin(a)*r*.9;ICEL.push(K2.ball(B,moss,(.05-r*.06)*1.0,.016*s,(.05-r*.06)*1.0,x,top(Math.hypot(x,z)/s)-.006*s,z))}
  for(let k=0;k<14;k++){const a=k*1.7,r=(.02+(k%5)*.025)*s,x=Math.cos(a)*r,z=Math.sin(a)*r;const g=K2.horn(B,grass,.004*s,(.05+(k%3)*.025)*s,x,top(Math.hypot(x,z)/s)+.005*s,z,Math.sin(a)*.35,0,-Math.cos(a)*.35);ICEL.push(g)}
  const lf=K2.ball(B,leaf,.04*s,.004*s,.025*s,.08*s,top(.08)-.002*s,-.06*s);ICEL.push(lf);lf.rotation.set(.3,.7,.2);
  if(flower)for(let k=0;k<5;k++){const a=k*1.26+.2,r=(.06+(k%2)*.06)*s,x=Math.cos(a)*r,z=Math.sin(a)*r,y=top(Math.hypot(x,z)/s)+.03*s;
    const st=K2.rod(B,grass,.003*s,.003*s,.035*s,x,y,z,0,0,0);st.traverse(q=>{if(q.isMesh)ICEL.push(q)});const pc=K2.mat(k%2?'spet1':'spet2',k%2?0xf4f0e4:0xf0dc8a,{roughness:.7,side:TH.DoubleSide});
    for(let q=0;q<6;q++){const pa=q*1.047,pe=K2.ball(B,pc,.014*s,.003*s,.006*s,x+Math.cos(pa)*.013*s,y+.002*s,z+Math.sin(pa)*.013*s);pe.rotation.y=-pa;ICEL.push(pe)}
    const c=K2.ball(B,K2.mat('sctr',0xd8a020,{roughness:.6}),.007*s,.005*s,.007*s,x,y+.004*s,z);ICEL.push(c)}}
/* 독포자 버섯꼬마: a fungus that walks: fibrous pale stalk-flesh stained with soil, a russet cap with cream scales and fine gills, tiny caps sprouting on its shoulders, white mycelium threads trailing from the feet */
function mushrX(H,TH,TX,K2){const p=H.head;
  recol(H,(m,o)=>{const hx=m.color.getHex();if(hx===0xb8402a)return n=>{n.color.setHex(0x7a3a22);n.roughness=.62};if(hx===0xf8f0e0)return n=>{n.color.setHex(0xe2d6bc);n.roughness=.8};
    if(m.emissive&&m.emissive.getHex()===0xffffff)return n=>{n.emissive.setHex(0);n.color.setHex(0x2a2018)};if(hx===0x141010)return n=>{n.color.setHex(0x0e0a08);n.roughness=.15};
    if(isGlow(m)&&m.transparent)return n=>{n.color.setHex(0xb8c080);n.emissive.setHex(0x3a4010);n.emissiveIntensity=.25;n.opacity=.35};
    if(hx===0xe8dcc4||hx===0xd8c8a8)return n=>{n.color.setHex(hx===0xd8c8a8?0xa89676:0xa8946e);n.map=TX.bone;n.roughness=.9};return null});
  /* a torn ring (annulus) hanging from the stalk under the cap, like a real mushroom's veil */
  const ring=K2.mat('mring',0xd6c9a8,{map:TX.rag,roughness:.95,side:TH.DoubleSide});const rg=K2.add(H.torso,new TH.CylinderGeometry(.15,.2,.1,LOW?10:18,1,true),ring,0,.44,0);
  for(const c of p.children)if(c.isMesh&&c.material.color.getHex()===0x2a2018)c.scale.multiplyScalar(.4);
  /* gills: thin radial blades under the cap */
  const gm=K2.mat('mgill',0xa89676,{roughness:.9,side:TH.DoubleSide});for(let k=0;k<24;k++){const a=k*.2618,g=K2.slab(p,gm,.0025,.022,.12,Math.cos(a)*.18,.085,Math.sin(a)*.18);g.rotation.y=-a+Math.PI/2}
  /* soil stain up the legs, moss at the hips */
  const soil=K2.mat('msoil',0x4a3a28,{map:TX.leather,roughness:.95});for(const k of[H.knL,H.knR])if(k)K2.ball(k,soil,.05,.09,.05,0,-.12,0);
  const moss=K2.mat('mmoss',0x3e5a22,{map:TX.fur,roughness:.95});for(let k=0;k<5;k++)K2.ball(H.hips,moss,.04,.015,.035,Math.cos(k*1.3)*.12,.02,Math.sin(k*1.3)*.1);
  /* little caps sprouting from the shoulders */
  const cp=K2.mat('mcap2',0x8a4426,{roughness:.6}),st=K2.mat('mstem',0xd8ccb0,{map:TX.bone,roughness:.85});
  for(const sh of[H.shL,H.shR])if(sh)for(let k=0;k<2;k++){const x=(k?.03:-.02),z=(k?-.02:.03);K2.rod(sh,st,.008,.01,.05,x,.09+k*.01,z);const c=K2.ball(sh,cp,.028-k*.006,.014,.028-k*.006,x,.095+k*.01,z);ICEL.push(c)}
  /* mycelium threads trailing at the feet */
  const my=K2.mat('mmyc',0xece6d6,{roughness:.9});for(const f of[H.ftL,H.ftR])if(f)for(let k=0;k<5;k++){const a=k*1.25;const t=K2.horn(f,my,.003,.08,Math.cos(a)*.04,-.03,Math.sin(a)*.05,Math.PI/2,0,a);ICEL.push(t)}}
/* 풀숲 고블린: mottled grey-green skin, a stitched leather jerkin and hood, arm wraps, a bone-and-tooth necklace, a pitted rusty blade */
function goblinX(H,TH,TX,K2){const T=H.torso;tone(H.o.sk,0x5a6a42,.55,.88);
  recol(H,(m,o)=>{if(isGlow(m))return n=>{n.emissive.setHex(0xc8a030);n.emissiveIntensity=.55;n.color.setHex(0x3a2a08)};if(m.metalness>.5)return n=>{n.color.setHex(0x6a4c34);n.metalness=.5;n.roughness=.75};return null});
  const lea=K2.mat('gjer',0x4e3824,{map:TX.leather,roughness:.82}),dk=K2.mat('gjer2',0x34261a,{map:TX.leather,roughness:.85}),wr=K2.mat('gwrap',0x8a7a5e,{map:TX.rag,roughness:.95}),bn=K2.bone();
  K2.ball(T,lea,.165,.15,.13,0,.3,.0);K2.ball(T,dk,.17,.03,.135,0,.18,.0);for(let k=0;k<4;k++)K2.ball(T,K2.mat('gstitch',0x1a120a,{roughness:.9}),.006,.012,.004,0,.38-k*.05,.132);
  /* hood bunched on the shoulders */
  K2.ball(T,lea,.15,.06,.12,0,.5,-.05);
  for(const e of[H.elL,H.elR])if(e)for(let k=0;k<3;k++){const w=K2.add(e,new TH.TorusGeometry(.045,.012,5,12),wr,0,-.05-k*.045,0);w.rotation.x=Math.PI/2;w.rotation.y=k*.3}
  for(let k=0;k<7;k++){const a=(k-3)*.32;const t=K2.horn(T,bn,.006,.03,Math.sin(a)*.11,.44-Math.cos(a)*.03,.1+Math.cos(a)*.02,Math.PI-.2,0,0);}}
/* 가시덩굴 늑대: a lean wolf in natural grey-brown with a pale belly; bramble vines grown over it, woody thorns instead of green cones */
function thornwX(H,TH,TX,K2){recol(H,(m,o)=>{const hx=m.color.getHex();if(hx===0x3a6a20)return n=>{n.color.setHex(0x3e3020);n.roughness=.75;n.map=TX.leather};if(hx===0x5a8a2a)return n=>{n.color.setHex(0x8a7a5a);n.roughness=.55;n.map=TX.bone};
    if(hx===0x3a5a1a)return n=>{n.color.setHex(0x3a4422);n.roughness=.85};if(isGlow(m))return n=>{n.emissive.setHex(0xc8a840);n.emissiveIntensity=.5};
    if(m.map===TX.fur)return n=>{n.color.lerp(new TH.Color(0x6e6450),.55)};return null});
  const s=(H.o&&H.o.s)||1,bel=K2.mat('twbelly',0xb0a488,{map:TX.fur,roughness:.95});K2.ball(H.trunk,bel,.13*s,.06*s,.24*s,0,-.12*s,.02*s);
  const lf=K2.mat('twleaf',0x4a5a26,{roughness:.8,side:TH.DoubleSide});for(let k=0;k<6;k++){const l=K2.ball(H.trunk,lf,.03*s,.004*s,.016*s,(k%2?.17:-.17)*s,.04*s,(.2-k*.08)*s);l.rotation.set(.4,k,k%2?-.8:.8)}}
/* ---------- realism batch 2 (Lv4~7) ---------- */
/* worn armour: no mirror-chrome; dull forged steel with soot, cloth in dirty undyed tones */
function wornKit(H,TH,TX,steel,cloth,o={}){recol(H,(m,q)=>{if(isGlow(m))return o.ember?n=>{n.emissive.setHex(o.ember);n.emissiveIntensity=Math.min(n.emissiveIntensity,.9)}:null;
    if(m.metalness>.5)return n=>{n.color.setHex(steel);n.metalness=.55;n.roughness=.52;n.envMapIntensity=.7};
    const hx=m.color.getHex(),L=lumOf(m.color);if(L>.45&&m.map!==TX.fur)return n=>{n.color.setHex(cloth);n.map=n.map||TX.rag;n.roughness=.92};
    if(m.map===TX.rag||m.map===TX.cloth)return n=>{n.color.lerp(new TH.Color(cloth),.6);n.roughness=.92};return null})}
function soot(K2,p,n,r,y0,y1,z){const m=K2.mat('soot',0x1e1a18,{roughness:.95,transparent:true,opacity:.55});for(let k=0;k<n;k++){const a=k*2.4;K2.ball(p,m,r,r*.6,r*.25,Math.cos(a)*r*1.5,y0+(y1-y0)*((k*.37)%1),z)}}
function wardenX(H,TH,TX,K2){wornKit(H,TH,TX,0x6e6a64,0x8a8070,{ember:0xd07a30});const T=H.torso;
  const tb=K2.mat('wtab',0x5a5650,{map:TX.rag,roughness:.95,side:TH.DoubleSide});K2.slab(T,tb,.2,.5,.01,0,.12,.17,.05);K2.slab(T,tb,.2,.4,.01,0,.14,-.17,-.05);
  const rust=K2.mat('wrust',0x6a3a1e,{roughness:.9,transparent:true,opacity:.6});for(const sh of[H.shL,H.shR])if(sh)K2.ball(sh,rust,.05,.03,.04,.02,.0,.05)}
function ashkX(H,TH,TX,K2){wornKit(H,TH,TX,0x4e4a48,0x5a5048,{ember:0xd05a20});const T=H.torso;
  strips(K2,T,K2.mat('akcl',0x2e2a28,{map:TX.rag,roughness:.95,side:TH.DoubleSide}),6,.5,-.16,.38,.62,.4,5);
  const rust=K2.mat('wrust',0x6a3a1e,{roughness:.9,transparent:true,opacity:.6});K2.ball(T,rust,.06,.04,.02,.05,.28,.15);K2.ball(T,rust,.04,.05,.02,-.06,.36,.15)}
function ashmX(H,TH,TX,K2){wornKit(H,TH,TX,0x5a5650,0x3e3a36,{ember:0xe08a40});const T=H.torso;
  const bp=K2.bone();for(let k=0;k<5;k++)K2.ball(T,bp,.012,.016,.008,(k-2)*.025,.46-Math.abs(k-2)*.015,.13);
  strips(K2,H.hips,K2.mat('amhem',0x34302c,{map:TX.rag,roughness:.95,side:TH.DoubleSide}),9,-.82,0,.36,.12,.42,4)}
function ashhX(H,TH,TX,K2){const s=(H.o&&H.o.s)||1;recol(H,(m,o)=>{if(isGlow(m))return n=>{n.emissive.setHex(0xc85a20);n.emissiveIntensity=.7};if(m.map===TX.fur)return n=>{n.color.lerp(new TH.Color(0x3a3634),.5)};return null});
  /* ash dusting on the back and soot-dark legs */
  const ash=K2.mat('hash',0x8a8682,{map:TX.fur,roughness:.98,transparent:true,opacity:.7});for(let k=0;k<6;k++)K2.ball(H.trunk,ash,.08*s,.02*s,.07*s,(k%2?.05:-.05)*s,.15*s,(.25-k*.1)*s)}
function gwolfX(H,TH,TX,K2){const s=(H.o&&H.o.s)||1;recol(H,(m,o)=>{if(isGlow(m))return n=>{n.emissive.setHex(0xd8a040);n.emissiveIntensity=.55};
    if(m.map===TX.fur)return n=>{const L=lumOf(m.color);n.color.setHex(0x8a867e).multiplyScalar(Math.min(1.15,.55+L*2.2))};return null});
  const cr=K2.mat('gwcream',0xc4b8a0,{map:TX.fur,roughness:.95});K2.ball(H.trunk,cr,.11*s,.06*s,.22*s,0,-.11*s,.03*s);K2.ball(H.trunk,cr,.08*s,.07*s,.08*s,0,-.05*s,.3*s);
  const sd=K2.mat('gwsad',0x2e2c2a,{map:TX.fur,roughness:.95});K2.ball(H.trunk,sd,.12*s,.04*s,.22*s,0,.15*s,-.02*s)}
function gargoX(H,TH,TX,K2){recol(H,(m,o)=>{if(isGlow(m))return n=>{n.emissiveIntensity=Math.min(n.emissiveIntensity,.7)};if(m.map===TX.stone||lumOf(m.color)>.25)return n=>{n.color.setHex(0x625e56);n.roughness=.95};return null});
  /* weathering: lichen patches, dark rain streaks, a few chips */
  const li=K2.mat('glich',0x9a9a52,{roughness:.95}),li2=K2.mat('glich2',0x5a6a3a,{roughness:.95}),st=K2.mat('gstreak',0x3a3832,{roughness:.95,transparent:true,opacity:.5});
  const T=H.torso;for(let k=0;k<6;k++){const a=k*2.1;K2.ball(T,k%2?li:li2,.035,.025,.012,Math.cos(a)*.12,.2+(k%3)*.1,.14)}for(const sh of[H.shL,H.shR])if(sh){K2.ball(sh,li,.04,.012,.04,0,.07,0)}
  for(let k=0;k<4;k++)K2.ball(T,st,.012,.09,.006,(k-1.5)*.06,.25,.15);if(H.head)K2.ball(H.head,li2,.04,.015,.04,0,.22,0)}
Object.assign(MODELS,{warden:wardenX,ashk:ashkX,ashm:ashmX,ashh:ashhX,gwolf:gwolfX,gargo:gargoX});
for(const k of['warden','ashk','ashm','ashh','gwolf','gargo']){const f=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{H.root.updateMatrixWorld(true);ICEL=[];f(H,TH,TX,K2);keepBox(H);ICEL=[]}}
Object.assign(MODELS,{slime:(H,TH,TX,K2)=>slimeX(H,TH,TX,K2,0),bslime:(H,TH,TX,K2)=>slimeX(H,TH,TX,K2,1),mushr:mushrX,goblin:goblinX,thornw:thornwX});
for(const k of['slime','bslime','mushr','goblin','thornw']){const f=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{H.root.updateMatrixWorld(true);ICEL=[];f(H,TH,TX,K2);keepBox(H);ICEL=[]}}

/* ---------- realism batch 3 (Lv8~11): orc band, dwarf, venom spider, dire wolf ---------- */
/* orc skin: no toy green; a weathered olive-khaki hide that differs by rank, with darker mottling */
const ORCSK={orc:0x7a7c58,orca:0x86805e,orcw:0x667050,orcs:0x7e8070,orcl:0x5a5e4a};
function orcSkin(H,TH,TX,k){const tgt=new TH.Color(ORCSK[k]);recol(H,(m,o)=>{if(isGlow(m))return n=>{n.emissiveIntensity=Math.min(n.emissiveIntensity,.75)};
    const c=m.color;if(c.g>c.r*1.12&&c.g>c.b*1.25){const L=lumOf(c);return n=>{n.color.copy(tgt).multiplyScalar(Math.max(.55,Math.min(1.25,L/.3)));n.roughness=Math.max(n.roughness,.72)}}
    if(m.metalness>.5)return n=>{n.color.setHex(k==='orcl'?0x4a4642:0x55504a);n.metalness=.5;n.roughness=.6;n.envMapIntensity=.6};
    if(m.map===TX.bone||lumOf(c)>.6)return n=>{n.color.lerp(new TH.Color(0xb8ac8c),.5)};return null})}
function orcMottle(H,K2,k){const m=K2.mat('omot'+k,new (window.THREE.Color)(ORCSK[k]).multiplyScalar(.72).getHex(),{roughness:.85,transparent:true,opacity:.55});const T=H.torso;
  for(let i=0;i<7;i++){const a=i*2.3;K2.ball(T,m,.03,.022,.008,Math.cos(a)*.1,.22+((i*.37)%1)*.24,.13)}for(const e of[H.elL,H.elR])if(e)K2.ball(e,m,.03,.02,.03,0,-.18,.02)}
function orcX(H,TH,TX,K2){orcSkin(H,TH,TX,'orc');orcMottle(H,K2,'orc');const T=H.torso,rope=K2.mat('orope',0x7a6646,{map:TX.rag,roughness:.95});
  /* a twisted rope belt with a knot and two hanging ends, a patched hide vest strap */
  const r=K2.add(H.hips,new TH.TorusGeometry(.19,.014,6,24),rope,0,.07,0);r.rotation.x=Math.PI/2;K2.ball(H.hips,rope,.026,.022,.02,.08,.07,.17);
  for(const x of[.07,.095])K2.rod(H.hips,rope,.008,.006,.12,x,.0,.17);K2.slab(T,K2.leather(),.04,.42,.012,0,.3,.14,0,0,.62)}
function orcaX(H,TH,TX,K2){orcSkin(H,TH,TX,'orca');orcMottle(H,K2,'orca');const T=H.torso,L=K2.mat('oahood',0x4a3a28,{map:TX.leather,roughness:.85});
  /* hooded cowl lying back on the shoulders, a bracer and shooting tab on the bow arm, feathered arrows */
  if(H.head)K2.ball(H.head,L,.15,.14,.14,0,.14,-.035);K2.ball(T,L,.17,.06,.14,0,.5,-.02);
  if(H.elL){const b=K2.rod(H.elL,K2.mat('oabr',0x2e2218,{map:TX.leather,roughness:.8}),.055,.048,.12,0,-.11,0)}
  const f1=K2.mat('oafea',0x7a7266,{roughness:.9,side:TH.DoubleSide}),f2=K2.mat('oafea2',0x3a3026,{roughness:.9,side:TH.DoubleSide});
  for(let i=0;i<4;i++)K2.slab(T,i%2?f1:f2,.022,.06,.003,-.09+i*.022,.6,-.15,-.2,0,(i-1.5)*.12)}
function orcwX(H,TH,TX,K2){orcSkin(H,TH,TX,'orcw');orcMottle(H,K2,'orcw');const T=H.torso,M=K2.mat('owmail',0x4e4c48,{map:TX.mail,metalness:.5,roughness:.6,envMapIntensity:.5}),I=K2.iron();
  /* a mail skirt under the belt, a riveted gorget, rust and dents on the plates */
  for(let i=0;i<11;i++){const a=i/11*Math.PI*2;K2.slab(H.hips,M,.13,.26,.012,Math.sin(a)*.235,-.14,Math.cos(a)*.2,0,a,0)}
  const g=K2.add(T,new TH.TorusGeometry(.12,.03,6,20),I,0,.53,0);g.rotation.x=Math.PI/2;for(let i=0;i<6;i++){const a=i/6*Math.PI*2;K2.ball(T,I,.008,.008,.008,Math.sin(a)*.14,.55,Math.cos(a)*.12)}
  const rust=K2.mat('wrust',0x6a3a1e,{roughness:.9,transparent:true,opacity:.6});for(const sh of[H.shL,H.shR])if(sh){K2.ball(sh,rust,.04,.02,.035,.02,.03,.05);K2.ball(sh,rust,.025,.02,.02,-.03,.0,-.05)}}
function orcsX(H,TH,TX,K2){orcSkin(H,TH,TX,'orcs');const T=H.torso,ash=K2.mat('osash',0xc8c2b2,{roughness:.95,transparent:true,opacity:.7}),B=K2.bone(),cord=K2.mat('oscord',0x3a2a1a,{roughness:.9});
  /* pale ash hand-marks and dots, bone and feather charms hanging from the belt, a ragged hide cape */
  for(const x of[-.06,.07])K2.ball(T,ash,.035,.04,.006,x,.36,.135);for(let i=0;i<5;i++)K2.ball(T,ash,.008,.008,.004,(i-2)*.03,.2,.14);
  for(let i=0;i<3;i++){const x=-.12+i*.06;K2.rod(H.hips,cord,.004,.004,.14,x,-.02,.17);K2.horn(H.hips,B,.012,.05,x,-.1,.17,Math.PI,0,0);if(i!==1)K2.slab(H.hips,K2.mat('osfea',0x5a5248,{roughness:.9,side:TH.DoubleSide}),.016,.07,.003,x+.012,-.13,.172,0,0,.2)}
  strips(K2,T,K2.mat('oscape',0x5a4632,{map:TX.leather,roughness:.9,side:TH.DoubleSide}),7,.52,-.15,.36,.5,.38,6)}
function orclX(H,TH,TX,K2){orcSkin(H,TH,TX,'orcl');orcMottle(H,K2,'orcl');const T=H.torso,I=K2.iron(),M=K2.mat('owmail',0x4e4c48,{map:TX.mail,metalness:.5,roughness:.6,envMapIntensity:.5});
  recol(H,m=>m.map===TX.fur&&lumOf(m.color)<.25?n=>{n.color.setHex(0x5a4c3e)}:m.color.getHex()===0x9a1a12?n=>{n.color.setHex(0x6a221a)}:null);
  /* chief: a wolf pelt over the mantle (head on the shoulder), mail shirt, a heavy iron buckle and a chain of trophies */
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;K2.slab(H.hips,M,.13,.3,.012,Math.sin(a)*.245,-.16,Math.cos(a)*.21,0,a,0)}
  const pel=K2.mat('olpel',0x6a5a48,{map:TX.fur,roughness:.95}),pd=K2.mat('olpel2',0x3a3028,{map:TX.fur,roughness:.95});
  if(H.shL){K2.ball(H.shL,pel,.075,.06,.085,.0,.06,.0);K2.ball(H.shL,pd,.04,.035,.05,.0,.08,.07);K2.horn(H.shL,K2.bone(),.008,.03,.015,.06,.11,Math.PI/2,0,0);K2.horn(H.shL,K2.bone(),.008,.03,-.015,.06,.11,Math.PI/2,0,0)}
  K2.ball(H.hips,I,.05,.04,.015,0,.08,.19);K2.ball(H.hips,K2.mat('olbr',0x7a6440,{metalness:.5,roughness:.5}),.02,.02,.01,0,.08,.205);
  for(let i=0;i<6;i++){const l=K2.add(T,new TH.TorusGeometry(.02,.006,5,10),I,-.12+i*.045,.44-Math.abs(i-2.5)*.03,.14);l.rotation.y=i%2?Math.PI/2:0}}
/* 난쟁이: weathered ruddy skin, a chestnut braided beard with iron rings, dull riveted mail, a leather apron and tool belt */
function dwarfX(H,TH,TX,K2){tone(H.o.sk,0xb07a5a,.45,.92);recol(H,(m,o)=>{const hx=m.color.getHex();
    if(hx===0xb04a20)return n=>{n.color.setHex(0x5e3418);n.roughness=.95};if(hx===0xe0b090)return n=>{n.color.setHex(0xc08a68);n.roughness=.7};
    if(m.metalness>.5)return n=>{n.color.setHex(m.map===TX.mail?0x6a6862:0x5e5a54);n.metalness=.5;n.roughness=.7;n.envMapIntensity=.45};
    if(m.map===TX.cloth&&hx===0x8a6a4a)return n=>{n.color.setHex(0x5a4636);n.roughness=.92};return null});
  const p=H.head,bd=K2.mat('dwbeard',0x5e3418,{map:TX.fur,roughness:.95}),bd2=K2.mat('dwbeard2',0x7a4a26,{map:TX.fur,roughness:.95}),I=K2.iron();
  /* fuller moustache, two forked braids with iron rings */
  for(const s of[-1,1]){K2.ball(p,bd2,.05,.018,.03,s*.035,.088,.105);const b=K2.rod(p,bd,.016,.01,.14,s*.035,-.07,.1);K2.add(p,new TH.TorusGeometry(.017,.006,5,10),I,s*.035,-.1,.1).rotation.x=Math.PI/2;K2.ball(p,bd,.014,.02,.014,s*.035,-.15,.1)}
  K2.ball(p,bd,.085,.08,.05,0,.0,.09);
  const T=H.torso;const gm=K2.mat('dwgam',0x4a3a2c,{map:TX.rag,roughness:.95});K2.ball(T,gm,.2,.18,.175,0,.1,.03);/* the torso and upper-arm skin is under a padded wool gambeson, only hands and face stay bare */for(const j of[H.torso,H.hips,H.shL,H.shR])if(j)for(const c of j.children)if(c.isMesh&&c.material===H.o.sk)c.material=gm;const ap=K2.mat('dwapr',0x3e2a1a,{map:TX.leather,roughness:.82,side:TH.DoubleSide});K2.slab(H.hips,ap,.2,.3,.01,0,-.1,.2,.06);
  K2.ball(H.hips,K2.mat('dwbuck',0x8a7448,{metalness:.5,roughness:.5}),.035,.03,.01,0,.05,.215);
  for(const x of[-.14,.14])K2.slab(H.hips,K2.mat('dwpouch',0x4a3220,{map:TX.leather,roughness:.85}),.06,.07,.04,x,-.02,.14,0,x>0?-.4:.4,0)}
/* 맹독 거미: no neon. A velvety brown-black body with fine hair, a dull blood-red warning mark, rust-banded legs and a wet drop at the fangs */
function vspiderX(H,TH,TX,K2){spiderX(H,TH,TX,K2);const o=H.o,s=o.s||1;recol(H,(m,q)=>{const hx=m.color.getHex();
    if(isGlow(m)||(m.emissive&&m.emissive.getHex()>0x101010))return q.scale.x<.03*s&&q.scale.y<.03*s?n=>{n.color.setHex(0x0a0606);n.emissive.setHex(0x4a1008);n.emissiveIntensity=.5;n.roughness=.2}
      :n=>{n.color.setHex(0x6a1c12);n.emissive.setHex(0x1a0402);n.emissiveIntensity=.3;n.roughness=.75};
    if(hx===0x1c1426)return n=>{n.color.setHex(0x2a2018);n.map=TX.fur;n.roughness=.8;n.envMapIntensity=.4};if(hx===0x100916||hx===0x100a16)return n=>{n.color.setHex(0x1a140e);n.roughness=.6};
    if(m.map===TX.fur)return n=>{n.color.setHex(0x4a3a2a)};return null});
  const dr=K2.mat('vsdrop',0x9a9a58,{roughness:.1,transparent:true,opacity:.8});for(const c of H.claws||[])ICEL.push(K2.ball(c.j,dr,.012*s,.016*s,.012*s,0,-.15*s,.03*s))}
/* 검은 다이어울프: charcoal, not ink-black; grizzled tips along the back, a heavy neck ruff, a greyer muzzle and old scars */
function dwolfX(H,TH,TX,K2){const s=(H.o&&H.o.s)||1;recol(H,(m,o)=>{if(isGlow(m))return n=>{n.emissive.setHex(0xc86a20);n.emissiveIntensity=.55};
    if(m.map===TX.fur)return n=>{const L=lumOf(m.color);n.color.setHex(0x3a3632).multiplyScalar(Math.min(1.2,.6+L*3))};return null});
  const T=H.trunk,gz=K2.mat('dwgriz',0x58534c,{map:TX.fur,roughness:.98,transparent:true,opacity:.5}),ruff=K2.mat('dwruff',0x2e2a26,{map:TX.fur,roughness:.98});
  for(let i=0;i<12;i++)K2.ball(T,gz,.045*s,.012*s,.06*s,(i%3-1)*.05*s,(.15-(i%3?.01:0))*s,(.32-i*.055)*s);
  for(let i=0;i<9;i++){const a=(i/8-.5)*2.6;K2.ball(T,ruff,.07*s,.09*s,.06*s,Math.sin(a)*.12*s,(.05+Math.cos(a)*.08)*s,.32*s)}
  if(H.head){const mz=K2.mat('dwmuz',0x5a5650,{map:TX.fur,roughness:.95,transparent:true,opacity:.8});ICEL.push(K2.ball(H.head,mz,.04,.03,.06,0,.0,.12))}
  const sc=K2.mat('dwscar',0x6a5a52,{roughness:.6});for(const[x,z,r]of[[.12,.1,.5],[-.12,-.05,-.4]])K2.slab(T,sc,.006*s,.12*s,.006*s,x*s,.05*s,z*s,0,0,r)}
for(const[k,f]of Object.entries({orc:orcX,orca:orcaX,orcw:orcwX,orcs:orcsX,orcl:orclX,dwarf:dwarfX,vspider:vspiderX,dwolf:dwolfX})){const f0=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{H.root.updateMatrixWorld(true);if(f0&&k[0]==='o')f0(H,TH,TX,K2);ICEL=[];f(H,TH,TX,K2);keepBox(H);ICEL=[]}}

/* ---------- realism batch 4 (Lv13~15): werewolf pack, ogre, zombie, flame skull, skeleton ---------- */
/* werewolves: real wolf coats that differ by rank (grey-brown, tawny, slate, near-black, silver), a paler chest and muzzle */
const WWC={wwolf:[0x7e7262,0xa89a86],wwarch:[0x8e7252,0xb8a688],wwspear:[0x6a6662,0x9a968e],wwaxe:[0x4e443a,0x7a7064],wwalpha:[0x9a9894,0xd0ccc4]};
function wwX(H,TH,TX,K2,k){const[c,lt]=WWC[k],C=new TH.Color(c);recol(H,(m,o)=>{if(isGlow(m))return n=>{n.emissive.setHex(0xd09a40);n.emissiveIntensity=.55};
    if(m.map===TX.fur||m.map===TX.hide)return n=>{const L=lumOf(m.color);n.color.copy(C).multiplyScalar(Math.max(.7,Math.min(1.3,.7+L*2)))};
    if(m.metalness>.5)return n=>{n.color.setHex(0x5a5650);n.metalness=.5;n.roughness=.6;n.envMapIntensity=.6};return null});
  const T=H.torso,pl=K2.mat('wwlt'+k,lt,{map:TX.fur,roughness:.97});K2.ball(T,pl,.15,.16,.06,0,.34,frontOf(T,0,.34,.14)-.03);
  if(H.head)ICEL.push(K2.ball(H.head,K2.mat('wwmz'+k,lt,{map:TX.fur,roughness:.95,transparent:true,opacity:.75}),.045,.03,.06,0,.05,.13));
  const L=K2.leather();
  if(k==='wwarch'){K2.slab(T,L,.035,.5,.012,0,.3,frontOf(T,0,.3,.14)+.004,0,0,.7)}
  if(k==='wwspear')for(const e of[H.elL,H.elR])if(e)K2.rod(e,L,.06,.054,.13,0,-.08,0);
  if(k==='wwaxe'){const sc=K2.mat('wwscar',0x8a7466,{roughness:.6});for(const[x,y,r]of[[.06,.36,.6],[-.05,.28,-.5]])K2.slab(T,sc,.008,.13,.006,x,y,frontOf(T,x,y,.14)+.002,0,0,r);if(H.shR)K2.ball(H.shR,K2.iron(),.08,.05,.08,0,.06,0)}
  if(k==='wwalpha'){const mn=K2.mat('wwmane',0xbab6ae,{map:TX.fur,roughness:.98});for(let i=0;i<11;i++){const a=(i/10-.5)*3.2;ICEL.push(K2.horn(T,mn,.04,.16+(i%3)*.04,Math.sin(a)*.17,.5,Math.cos(a)*.12-.03,-.5+Math.cos(a)*.3,0,Math.sin(a)*.7))}}}
/* 오우거: a heavy, weathered tan-ruddy hide (no toy green), mottled, with a stitched hide loincloth and a knotted wooden club */
function ogreX(H,TH,TX,K2){const C=new TH.Color(0x9e7c62);recol(H,(m,o)=>{const c=m.color;if(isGlow(m))return n=>{n.emissiveIntensity=Math.min(n.emissiveIntensity,.6)};
    if(c.g>=c.r*.9&&c.g>c.b*1.3&&m.map!==TX.leather&&m.map!==TX.fur)return n=>{n.color.copy(C).multiplyScalar(Math.max(.55,Math.min(1.25,lumOf(c)/.3)));n.roughness=Math.max(n.roughness,.75)};
    if(m.metalness>.5)return n=>{n.color.setHex(0x55504a);n.metalness=.5;n.roughness=.6};return null});
  const T=H.torso,mo=K2.mat('ogmot',0x5a4636,{roughness:.85,transparent:true,opacity:.5});for(let i=0;i<8;i++){const a=i*2.3;K2.ball(T,mo,.04,.03,.01,Math.cos(a)*.13,.2+((i*.37)%1)*.28,frontOf(T,Math.cos(a)*.13,.3,.15))}
  K2.ball(H.hips,K2.mat('oghide',0x5a4430,{map:TX.leather,roughness:.88}),.24,.1,.2,0,.0,.0);strips(K2,H.hips,K2.mat('oghide2',0x4a3624,{map:TX.leather,roughness:.9,side:TH.DoubleSide}),6,-.02,.19,.3,.2,.34,2)}
/* 좀비: grey-mauve dead flesh with bruising and dried blood instead of pale green */
function zombieR(H,TH,TX,K2){const sk=H.o.sk;if(!sk.userData.mfxZ){sk.userData.mfxZ=1;sk.color.lerp(new TH.Color(0x847c72),.6)}const T=H.torso,br=K2.mat('zbruise',0x4a3a44,{roughness:.7,transparent:true,opacity:.55}),bl=K2.mat('zblood',0x3a1410,{roughness:.5,transparent:true,opacity:.7});
  for(const[x,y]of[[.07,.3],[-.06,.22],[.02,.4]])K2.ball(T,br,.035,.03,.008,x,y,frontOf(T,x,y,.13)+.002);for(const e of[H.elL,H.elR])if(e)K2.ball(e,br,.03,.04,.03,0,-.12,.01);K2.slab(T,bl,.02,.12,.004,-.03,.3,frontOf(T,-.03,.3,.13)+.003,0,0,.1)}
/* 불꽃 해골: aged ivory bone with dark seams, a real fire (orange at the root, dimmer and half-clear at the tips) instead of neon cones */
function skullR(H,TH,TX,K2){recol(H,(m,o)=>{if(isGlow(m)||(m.emissive&&lumOf(m.emissive)>.1))return n=>{const e=n.emissive.getHSL({});n.emissive.setHSL(.065,.9,.4);n.emissiveIntensity=Math.min(n.emissiveIntensity,1.1);n.color.setHex(0x3a1a08);n.transparent=true;n.opacity=.78};
    if(lumOf(m.color)>.45)return n=>{n.color.setHex(0xc8b894);n.roughness=.8};return null})}
/* 스켈레톤: old yellowed bone, a rusted iron cap, a rotten wooden shield rim */
function skelR(H,TH,TX,K2){recol(H,(m,o)=>{if(isGlow(m))return null;if(m.metalness>.5)return n=>{n.color.setHex(0x5a4a3c);n.metalness=.4;n.roughness=.8};
    if(lumOf(m.color)>.45)return n=>{n.color.setHex(0xc4b694);n.roughness=.75};return null});const p=H.head;if(p){const r=K2.mat('wrust',0x6a3a1e,{roughness:.9,transparent:true,opacity:.6});ICEL.push(K2.ball(p,r,.05,.02,.05,.03,.22,.0))}}
for(const[k,f]of Object.entries({wwolf:wwX,wwarch:wwX,wwspear:wwX,wwaxe:wwX,wwalpha:wwX,ogre:ogreX,zombie:zombieR,skull:skullR,skel:skelR})){const f0=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{if(f0)f0(H,TH,TX,K2);H.root.updateMatrixWorld(true);ICEL=[];f(H,TH,TX,K2,k);keepBox(H);ICEL=[]}}

/* ---------- frost realism pass: natural winter hides (white-grey fur, blue-grey skin, rimed steel) and settled snow on top surfaces ---------- */
const iceLike=m=>m.transparent&&m.opacity<.95||m.emissive&&lumOf(m.emissive)>.04||isGlow(m);
function natTone(H,tgt,k,f){const TH=window.THREE,T=new TH.Color(tgt),Lt=lumOf(T)||.3;recol(H,(m,o)=>{if(iceLike(m)||(f&&!f(m,o)))return null;const L=lumOf(m.color);
  return n=>{const c=T.clone().multiplyScalar(Math.max(f&&f.lo||.35,Math.min(1.5,(L+.02)/(Lt+.02))));n.color.lerp(c,k);n.roughness=Math.max(n.roughness,.7);n.metalness=Math.min(n.metalness,.55)}})}
/* settled snow: flattened matte white lumps found by casting down onto the part (so they sit on fur, pauldrons, brows) */
function snowOn(K2,p,pts,r){const sn=K2.mat('snow',0xdfe3e5,{roughness:1}),sn2=K2.mat('snow2',0xc2cacf,{roughness:1});
  pts.forEach(([x,z,s=1],i)=>{for(let j=0;j<3;j++){const a=i*1.7+j*2.1,q=r*s*(.75-.15*j),xx=x+Math.cos(a)*r*s*.45*(j>0),zz=z+Math.sin(a)*r*s*.45*(j>0),y=topOf(p,xx,zz,null);if(y==null)continue;ICEL.push(K2.ball(p,(i+j)%3?sn:sn2,q,q*.22,q*.75,xx,y-q*.04,zz))}})}
function rimeDots(K2,p,n,r,y0,y1,z){const m=K2.mat('rime',0xe4ecf0,{roughness:.9});for(let i=0;i<n;i++){const a=i*2.4,y=y0+(y1-y0)*((i*.37)%1),x=Math.cos(a)*r*3;ICEL.push(K2.ball(p,m,r,r*.7,r*.4,x,y,frontOf(p,x,y,z)+r*.2))}}
const SNOWX={
 fwolf(H,K2,s){const g=()=>1;g.lo=.62;natTone(H,0xc4c4be,.85,g);const T=H.trunk;snowOn(K2,T,[[0,.25],[.04,.12],[-.04,0],[0,-.12],[.03,-.24],[-.03,.3,.8]].map(([x,z,q])=>[x*s,z*s,q]),.07*s);if(H.head)snowOn(K2,H.head,[[0,-.02,.7]],.05)},
 iboar(H,K2,s){natTone(H,0x4a3a2c,.3);snowOn(K2,H.trunk,[[0,.2],[.03,.05],[-.03,-.1],[0,-.25,.8]].map(([x,z,q])=>[x*s,z*s,q]),.07*s)},
 ispider(H,K2,s){natTone(H,0x6a645e,.6);const ab=H.trunk.children.find(c=>c.isGroup&&c.children.length>20)||H.trunk;snowOn(K2,ab,[[0,-.2],[.05,-.12,.7],[-.05,-.28,.7]].map(([x,z,q])=>[x*s,z*s,q]),.07*s)},
 yeti(H,K2){natTone(H,0xd6d6d0,.5,(m,o)=>lumOf(m.color)>.12);if(H.head)recol(H,(m,o)=>o.parent===H.head&&lumOf(m.color)<.12&&!iceLike(m)?n=>{n.color.setHex(0x3a3e44)}:null);
   const fur=K2.mat('yfur',0xd0d0ca,{map:TX0&&TX0.fur,roughness:.98}),T=H.torso;for(let i=0;i<10;i++){const a=(i/9-.5)*2.6;ICEL.push(K2.horn(T,fur,.03,.14+(i%3)*.04,Math.sin(a)*.2,.12+(i%2)*.06,Math.cos(a)*.14,Math.PI,0,Math.sin(a)*.2))}
   for(const e of[H.elL,H.elR])if(e)for(let i=0;i<3;i++)ICEL.push(K2.horn(e,fur,.025,.1,(i-1)*.03,-.12,.05,Math.PI-.2,0,(i-1)*.2));for(const sh of[H.shL,H.shR])if(sh)snowOn(K2,sh,[[0,0],[.03,.03,.6]],.07);if(H.head)snowOn(K2,H.head,[[0,-.02,.8]],.06)},
 itroll(H,K2){natTone(H,0x7c868a,.78);for(const sh of[H.shL,H.shR])if(sh)snowOn(K2,sh,[[0,0],[.04,-.03,.6]],.08);snowOn(K2,H.torso,[[0,-.05],[.08,-.06,.7],[-.08,-.04,.7]],.09)},
 iwwolf(H,K2){const g=()=>1;g.lo=.6;natTone(H,0xb0b0aa,.75,g);for(const sh of[H.shL,H.shR])if(sh)snowOn(K2,sh,[[0,0]],.07);if(H.head)snowOn(K2,H.head,[[0,-.03,.7]],.05)},
 ighoul(H,K2){natTone(H,0x8a949c,.6);rimeDots(K2,H.torso,6,.012,.2,.45,.12)},
 iknight(H,K2){recol(H,(m)=>{const c=m.color;if(iceLike(m))return null;if(c.r>c.g*1.6&&c.r>c.b*1.6)return n=>{n.color.setHex(0x3a4452);n.roughness=.9};if(m.metalness>.4)return n=>{n.color.setHex(0x8a929a);n.metalness=.5;n.roughness=.55;n.envMapIntensity=.6};return null});
   for(const sh of[H.shL,H.shR])if(sh)snowOn(K2,sh,[[0,0],[-.03,.02,.6]],.07);if(H.head)snowOn(K2,H.head,[[0,-.01,.7]],.05);rimeDots(K2,H.torso,5,.012,.22,.42,.14)},
 iwraith(H,K2){recol(H,(m)=>m.emissiveIntensity>1.2?null:n=>{const L=lumOf(m.color);n.color.lerp(new (window.THREE.Color)(0xb4bec6).multiplyScalar(Math.min(1.3,.6+L)),.75);if(n.emissive){n.emissive.setHex(0x3a4a58);n.emissiveIntensity=Math.min(n.emissiveIntensity,.3)}})},
 iwitch(H,K2){recol(H,(m)=>{const c=m.color;if(isGlow(m))return null;if(c.b>c.g*1.3&&c.r>c.g*1.1)return n=>{n.color.setHex(0x2c3240);n.roughness=.9;if(n.emissive)n.emissiveIntensity=Math.min(n.emissiveIntensity,.15)};return null})},
 igargo(H,K2){natTone(H,0x6a6e72,.3);for(const sh of[H.shL,H.shR])if(sh)snowOn(K2,sh,[[0,0]],.07);if(H.head)snowOn(K2,H.head,[[0,-.02,.7]],.05)},
 iglem(H,K2){recol(H,(m)=>n=>{const L=lumOf(m.color);n.color.lerp(new (window.THREE.Color)(0xa8bcc8).multiplyScalar(Math.min(1.25,.55+L)),.55);if(n.emissive)n.emissiveIntensity*=.35;n.roughness=Math.max(n.roughness,.35)})}};
for(const k in SNOWX){const f=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{f(H,TH,TX,K2);H.root.updateMatrixWorld(true);const s=(H.o&&H.o.s)||1;ICEL=[];SNOWX[k](H,K2,s);keepBox(H);ICEL=[]}}

/* ---------- realism batch 5 (Lv16~23): natural materials over toy colours ---------- */
/* retone every non-glow part toward a natural colour, keeping each part's own light/dark so the model's shading survives */
function natAll(H,tgt,k,lo=.45,f){const TH=window.THREE,T=new TH.Color(tgt),Lt=lumOf(T)||.3;recol(H,(m,o)=>{if(isGlow(m)||(m.transparent&&m.opacity<.6)||(f&&!f(m,o)))return null;const L=lumOf(m.color);
  return n=>{const c=T.clone().multiplyScalar(Math.max(lo,Math.min(1.5,(L+.02)/(Lt+.02))));n.color.lerp(c,k);n.roughness=Math.max(n.roughness,.7);n.metalness=Math.min(n.metalness,.55);if(n.emissive&&!isGlow(m))n.emissiveIntensity*=.5}})}
const dimGlow=(H,c,i)=>recol(H,m=>isGlow(m)?n=>{if(c!=null)n.emissive.setHex(c);n.emissiveIntensity=Math.min(n.emissiveIntensity,i)}:null);
const R5={
 ghoul(H,K2){natAll(H,0x5c5e50,.7,.45,m=>lumOf(m.color)>.2&&m.map!==(TX0&&TX0.bone));dimGlow(H,0xb0b060,.6)},
 wraith(H,K2,TH,TX){recol(H,m=>isGlow(m)?null:n=>{n.color.lerp(new TH.Color(0x2c3036),.6);n.roughness=.92});strips(K2,H.hips||H.torso,K2.mat('wrshroud',0x2a2c30,{map:TX.rag,roughness:.95,side:TH.DoubleSide,transparent:true,opacity:.85}),7,-.6,0,.42,.22,.44,5);dimGlow(H,null,.8)},
 banshee(H,K2,TH){recol(H,(m,o)=>isGlow(m)?null:m.map===(TX0&&TX0.fur)?n=>{n.color.setHex(0x2a2622)}:lumOf(m.color)>.4?n=>{n.color.lerp(new TH.Color(0xa49e92),.5);n.roughness=.92}:null)},
 fhound(H,K2){natAll(H,0x3a3430,.6,.5,m=>!isGlow(m));dimGlow(H,0xc0501a,.7)},
 bogm(H,K2,TH,TX){const ms=K2.mat('bmoss',0x4a5226,{map:TX.fur,roughness:.98}),mud=K2.mat('bmud',0x2e2618,{roughness:.6,transparent:true,opacity:.7});
   for(const j of[H.shL,H.shR,H.elL,H.elR])if(j)for(let i=0;i<3;i++)ICEL.push(K2.horn(j,ms,.012,.12+i*.04,(i-1)*.03,-.04,.04,Math.PI,0,(i-1)*.15));for(const f of[H.knL,H.knR])if(f)K2.ball(f,mud,.07,.08,.07,0,-.18,0)},
 fimp(H,K2,TH){recol(H,(m,o)=>{const c=m.color;return c.r>c.g*1.8&&c.r>c.b*1.8&&!(m.emissive&&m.emissive.g>m.emissive.r*.5)?n=>{const L=lumOf(c);n.color.setHex(0x5a2418).multiplyScalar(Math.max(.6,Math.min(1.3,L/.2)));n.roughness=.75;if(n.emissive)n.emissiveIntensity*=.2}:null});dimGlow(H,0xd07020,.9)},
 dknight(H,K2,TH){recol(H,m=>{if(isGlow(m))return null;if(m.metalness>.4||lumOf(m.color)<.08)return n=>{n.color.setHex(0x3c4046);n.metalness=.55;n.roughness=.5;n.envMapIntensity=.6};return null});
   const ed=K2.mat('dkedge',0x6a6e72,{metalness:.5,roughness:.45});for(const sh of[H.shL,H.shR])if(sh)K2.add(sh,new TH.TorusGeometry(.08,.008,5,18),ed,0,.02,0).rotation.x=Math.PI/2},
 lizard(H,K2,TH){natAll(H,0x8a7a52,.75,.5,m=>m.metalness<.5&&m.map!==(TX0&&TX0.leather));const bd=K2.mat('lzband',0x4e4230,{roughness:.7,transparent:true,opacity:.6});const T=H.torso;for(let i=0;i<4;i++)K2.ball(T,bd,.15,.015,.13,0,.2+i*.08,-.01)},
 tstag(H,K2){natAll(H,0x6a5440,.5,.5,m=>m.map===(TX0&&TX0.fur))},
 lslime(H,K2,TH){recol(H,(m,o)=>{if(isGlow(m)&&!(o.scale.x>.15))return null;const c=m.color;if(c.r>c.b*1.6&&lumOf(c)>.12)return n=>{n.color.setHex(0x2a1810);n.roughness=.55;n.emissive=n.emissive||new TH.Color();n.emissive.setHex(0xa03206);n.emissiveIntensity=.6};return null});
   /* no cartoon face on molten rock */H.root.traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&o.scale.x<.12&&o.material.color.getHex()===0x14120f)o.visible=false})},
 scorp(H,K2){natAll(H,0x5a2a1c,.5,.5,m=>!isGlow(m)&&m.metalness<.6);dimGlow(H,null,.7)},
 mummy(H,K2){natAll(H,0xa89a7a,.6,.5,m=>lumOf(m.color)>.35&&!isGlow(m));dimGlow(H,null,.8)},
 salam(H,K2){dimGlow(H,0xc05a18,.8)}};
for(const k in R5){const f0=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{TX0=TX;if(f0)f0(H,TH,TX,K2);H.root.updateMatrixWorld(true);ICEL=[];R5[k](H,K2,TH,TX);keepBox(H);ICEL=[]}}

/* ---------- realism batch 6 (Lv24~30): desert, giants, troll, bear, fire ---------- */
const see=(H,op,f)=>recol(H,(m,o)=>(!f||f(m,o))?n=>{n.transparent=true;n.opacity=Math.min(n.opacity??1,op);n.depthWrite=op>.9}:null);
const mossOn=(K2,TX,js,n=3,len=.14)=>{const ms=K2.mat('gmoss',0x4a5226,{map:TX.fur,roughness:.98});for(const j of js)if(j)for(let i=0;i<n;i++)ICEL.push(K2.horn(j,ms,.014,len+i*.04,(i-1)*.04,-.03,.05,Math.PI,0,(i-1)*.15))};
const R6={
 sworm(H,K2){natAll(H,0x7a6048,.5,.5,m=>!isGlow(m))},
 bandit(H,K2){natAll(H,0xa89470,.45,.5,m=>lumOf(m.color)>.35&&!isGlow(m)&&m.metalness<.5)},
 djinn(H,K2,TH){natAll(H,0xb4a688,.5,.5,m=>!isGlow(m));see(H,.82,m=>!isGlow(m));dimGlow(H,0x80c0c8,.8)},
 fspirit(H,K2,TH){recol(H,m=>isGlow(m)?n=>{n.emissive.setHSL(.05,.92,.42);n.emissiveIntensity=Math.min(n.emissiveIntensity,1.2);n.transparent=true;n.opacity=.85}:null)},
 dbear(H,K2,TH,TX){const gz=K2.mat('bgriz',0x6a5a48,{map:TX.fur,roughness:.98,transparent:true,opacity:.45}),s=(H.o&&H.o.s)||1;for(let i=0;i<8;i++)ICEL.push(K2.ball(H.trunk,gz,.07*s,.015*s,.09*s,(i%3-1)*.07*s,.2*s,(.3-i*.08)*s))},
 kscorp(H,K2){recol(H,m=>isGlow(m)?null:m.metalness>.4?n=>{n.color.lerp(new (window.THREE.Color)(0x8a6a2a),.6);n.metalness=.3;n.roughness=.45}:null)},
 gskel(H,K2){natAll(H,0xb8ac8c,.6,.5,m=>lumOf(m.color)>.4&&!isGlow(m))},
 gsham(H,K2,TH,TX){natAll(H,0x9a8470,.55,.5,m=>!isGlow(m)&&m.metalness<.5&&m.map!==TX.leather&&m.map!==TX.rag);mossOn(K2,TX,[H.shL,H.shR],2)},
 garch(H,K2,TH,TX){natAll(H,0x94806a,.55,.5,m=>!isGlow(m)&&m.metalness<.5&&m.map!==TX.leather&&m.map!==TX.rag)},
 ggrd(H,K2,TH,TX){natAll(H,0x7a766c,.35,.5,m=>!isGlow(m));mossOn(K2,TX,[H.shL,H.shR,H.elL,H.elR],3)},
 gtroll(H,K2,TH,TX){natAll(H,0x6a6e5a,.6,.5,m=>!isGlow(m)&&m.metalness<.5);mossOn(K2,TX,[H.shL,H.shR],3,.16)},
 gwraith(H,K2,TH){recol(H,m=>isGlow(m)?null:n=>{n.color.lerp(new TH.Color(0x34383e),.6);n.roughness=.92});see(H,.88,m=>!isGlow(m))},
 bogel(H,K2,TH,TX){mossOn(K2,TX,[H.shL,H.shR,H.elL,H.elR,H.torso],3,.18)},
 flord(H,K2){recol(H,m=>isGlow(m)?n=>{n.emissive.setHSL(.06,.9,.45);n.emissiveIntensity=Math.min(n.emissiveIntensity,1.3)}:lumOf(m.color)<.15?n=>{n.color.setHex(0x2e2a28);n.roughness=.9;n.metalness=Math.min(n.metalness,.2)}:null)}};
for(const k in R6){const f0=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{TX0=TX;if(f0)f0(H,TH,TX,K2);H.root.updateMatrixWorld(true);ICEL=[];R6[k](H,K2,TH,TX);keepBox(H);ICEL=[]}}

/* ---------- realism batch 7 (Lv31~ and dungeon kin): weathered metal, dimmer cores, abyss violet muted to bruised grey ---------- */
const R7={
 gking(H,K2,TH){recol(H,m=>isGlow(m)?null:m.metalness>.4?n=>{n.color.lerp(new TH.Color(0x7a6438),.65);n.metalness=.5;n.roughness=.5;n.envMapIntensity=.6}:null)},
 sgolem(H){dimGlow(H,null,.8)},rgolem(H){dimGlow(H,null,.8)},cgolem(H){dimGlow(H,null,.8)},mgolem(H){dimGlow(H,null,.9)},igolem(H){dimGlow(H,null,.8)},ogolem(H){dimGlow(H,null,.8)},tgolem(H){dimGlow(H,null,.9)},
 bscorp(H){dimGlow(H,null,.7)}};
/* the abyss: keep the violet soul-fire as the mark of the place, but bodies read as real flesh, bone and iron in a bruised grey-violet */
for(const k of['zombie2','ghoul2','skel2','skull2','wraith2','banshee2','dknight2','dlord'])R7[k]=(H,K2,TH)=>{recol(H,m=>{if(isGlow(m))return n=>{n.emissiveIntensity=Math.min(n.emissiveIntensity,.9)};const c=m.color,hs=c.getHSL({});
  if(hs.s>.25&&hs.h>.68&&hs.h<.92)return n=>{const L=lumOf(c);n.color.lerp(new TH.Color(0x3e3844).multiplyScalar(Math.max(.6,Math.min(1.6,L/.12))),.6);n.roughness=Math.max(n.roughness,.6);if(n.emissive){n.emissive.setHex(0x1c1622);n.emissiveIntensity=Math.min(n.emissiveIntensity,.3)}};return null});if(k==='skull2')recol(H,m=>isGlow(m)?n=>{n.emissive.setHSL(.8,.55,.38);n.transparent=true;n.opacity=.8}:null)};
R7.fcguard=(H,K2)=>recol(H,m=>!isGlow(m)&&(m.metalness>.4||lumOf(m.color)>.6)?n=>{n.color.setHex(0x8e9296);n.metalness=.5;n.roughness=.55;n.envMapIntensity=.6}:null);
for(const k in R7){const f0=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{TX0=TX;if(f0)f0(H,TH,TX,K2);H.root.updateMatrixWorld(true);ICEL=[];R7[k](H,K2,TH,TX);keepBox(H);ICEL=[]}}

/* ---------- realism batch 8: the shapes that still read as toys ----------
   slimes: no more perfect plastic domes; a heavy gel that sags under its own weight, pools out at the ground in a lip, wobbles in lumps
           and leaves a wet dark film where it sits
   fire (flame skull, fire spirit, imp tails): the stiff cones become curling tongues of flame, bulbous at the root and licking into
           a thin bent tip, each with a hotter inner tongue; slightly see-through so they layer like real fire
   mushroom: the cap is a real cap, not half a ball: a low umbo, a wavy margin rolled in at the edge
   all of it is baked once per strip, so nothing here costs a frame in play */
/* gel body: the unit sphere the game builds slimes from, reshaped */
function slimeGeo(TH){return sculpt(TH,'slime8',(x,y,z)=>{const a=Math.atan2(z,x),lump=1+.035*Math.sin(3*a+1.1)*Math.cos(2.3*y+.4)+.022*Math.sin(5*a+2.2)*Math.sin(3.1*y)+.015*Math.cos(7*a);
    let X=x,Y=y,Z=z;if(y>=0){const sag=Math.pow(1-y,4);Y=y*(1+.12*y)-.04*sag;const rs=(1+.17*sag)*lump;X*=rs;Z*=rs;
      /* a gentle forward lean and a slumped back, like a weight settling */Z+=.05*y*y}
    else{Y=y*.3;const rs=(1.17+.12*-y)*(1+.5*(lump-1));X*=rs;Z*=rs}
    return[X,Y,Z]},LOW?32:48,LOW?18:28)}
function slime8(H,TH,TX,K2){const s=(H.o&&H.o.s)||1,B=H.b,G=slimeGeo(TH);
  for(const c of B.children)if(c.isMesh&&c.geometry&&c.geometry.type==='SphereGeometry'&&c.geometry.parameters&&c.geometry.parameters.widthSegments===28&&c.material&&c.material.transparent){c.geometry=G;
    /* the gel takes the ground light at its foot and stays clear above: a deeper, wetter look */
    const m=c.material.clone();m.roughness=Math.min(m.roughness,.12);m.opacity=Math.min(m.opacity,.8);m.envMapIntensity=1.2;m.depthWrite=false;c.material=m}
  /* the inner core settles toward the bottom instead of floating like a yolk */
  for(const c of B.children)if(c.isMesh&&c.geometry&&c.geometry.type==='SphereGeometry'&&c.geometry.parameters&&c.geometry.parameters.widthSegments!==28&&!c.material.transparent&&c.scale.x>.08*s){c.position.y*=.8;c.scale.y*=.85;c.scale.x*=1.1}
}
/* a tongue of flame in the space of the game's cone (radius r at the root, height h, apex up) */
function flameGeo(TH,r,h,seed){const k='fl8|'+r+'|'+h+'|'+seed;if(LG[k])return LG[k];const g=new TH.CylinderGeometry(1,1,1,LOW?8:12,LOW?8:14,false),P=g.attributes.position,bx=Math.sin(seed*1.7)*.22,bz=Math.cos(seed*2.3)*.18;
  for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),t=Math.min(1,Math.max(0,y+.5)),a=Math.atan2(z,x);
    /* bulb at the root, long licking taper to the tip */
    let R=Math.pow(Math.sin(Math.min(1,t/.28)*Math.PI/2),.7)*Math.pow(1-t,1.25)*1.25;R*=1+.14*Math.sin(3*a+t*9+seed)*t;
    const ben=t*t*h;P.setXYZ(i,x*R*r+bx*ben+Math.sin(t*5+seed)*.06*h*t,(t-.5)*h,z*R*r*.8+bz*ben)}
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return LG[k]=g}
function fire8(H,TH){let n=0;H.root.traverse(o=>{if(!o.isMesh||!o.geometry||o.geometry.type!=='ConeGeometry'||!o.material||!isGlow(o.material))return;const p=o.geometry.parameters;if(!p||p.height<.1)return;
    o.geometry=flameGeo(TH,p.radius,p.height,n++);const m=o.material.clone();m.transparent=true;m.opacity=.78;m.depthWrite=false;o.material=m;
    /* hotter inner tongue: smaller, paler, brighter */
    const ic=m.clone();ic.emissive=m.emissive.clone().lerp(new TH.Color(0xfff0c0),.55);ic.emissiveIntensity=m.emissiveIntensity*1.15;ic.opacity=.7;
    const q=new TH.Mesh(flameGeo(TH,p.radius*.5,p.height*.62,n+7),ic);q.position.y=-p.height*.17;q.frustumCulled=false;o.add(q);ICEL.push(q)})}
/* mushroom cap: a low umbo, a soft wavy margin that rolls in at the rim */
function capGeo(TH){const k='cap8';if(LG[k])return LG[k];const g=new TH.SphereGeometry(1,LOW?24:40,LOW?12:20,0,Math.PI*2,0,Math.PI*.58),P=g.attributes.position;
  for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=Math.atan2(z,x),u=Math.max(0,1-y);
    let rs=1+(.045*Math.sin(7*a+1.3)+.02*Math.sin(13*a+.4))*u*u*u;let Y=y-.08*y*y*y+.07*Math.exp(-(((1-y)/.12)**2))-.05*Math.pow(u,4)*(1+Math.sin(5*a));
    if(y<.12)rs*=1-.14*Math.min(1,(.12-y)/.25);P.setXYZ(i,x*rs,Y,z*rs)}
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return LG[k]=g}
function mushr8(H,TH){const p=H.head;if(!p)return;for(const c of p.children)if(c.isMesh&&c.geometry&&c.geometry.type==='SphereGeometry'&&c.geometry.parameters&&Math.abs(c.geometry.parameters.thetaLength-Math.PI*.55)<1e-3&&Math.abs(c.scale.x-.34)<.01)c.geometry=capGeo(TH)}
/* fire spirit: the body is no longer a smooth glowing doll; a charred core of ember-cracked coal wrapped in rising tongues of flame */
function fspirit8(H,TH,TX,K2){fire8(H,TH);const T=H.torso;
  T.children.forEach(c=>{if(c.isMesh&&c.material&&isGlow(c.material)&&c.geometry.type==='SphereGeometry'){const m=c.material.clone();m.transparent=true;m.opacity=.55;m.depthWrite=false;c.material=m}});
  const coal=K2.mat('fcoal',0x1c1410,{map:TX.stone,roughness:.95}),seam=K2.glow(0xff7a20);
  for(let k=0;k<6;k++){const a=k*1.05,r=.06;K2.ball(T,coal,.06-k*.004,.07,.05,Math.cos(a)*r,.2+(k%3)*.06,Math.sin(a)*r*.7)}
  for(let k=0;k<4;k++)K2.ball(T,seam,.008,.05,.006,(k-1.5)*.035,.27,.075);
  const om=K2.mat('fouter',0x220a04,{emissive:0xff8a28,emissiveIntensity:1.5,roughness:.3,transparent:true,opacity:.7,depthWrite:false});
  for(let k=0;k<7;k++){const a=k*.9,r=.12,q=new TH.Mesh(flameGeo(TH,.07,.36+(k%3)*.08,k+20),om);q.position.set(Math.cos(a)*r*.8,.36+(k%2)*.04,Math.sin(a)*r*.6);q.rotation.z=-Math.cos(a)*.25;q.rotation.x=Math.sin(a)*.2;q.frustumCulled=false;T.add(q);ICEL.push(q)}}
const R8={slime:slime8,bslime:slime8,lslime:slime8,skull:fire8,skull2:fire8,fspirit:fspirit8,mushr:mushr8};
for(const k in R8){const f0=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{TX0=TX;if(f0)f0(H,TH,TX,K2);H.root.updateMatrixWorld(true);ICEL=[];R8[k](H,TH,TX,K2);keepBox(H);ICEL=[]}}

/* ---------- finishing the baked strip: a hairline edge instead of the thick ink line, then crisp detail and a grimmer, earthier grade ---------- */
const OL=[[-1,0],[1,0],[0,-1],[0,1]];
/* frost kin skip the warm earthy grade: a cold one keeps their blues (contrast, slight darkening, a touch more chroma) */
const ownGrade=k=>!!(k&&(ICEF[k.slice(4)]||ABYF[k.slice(4)]));
function coldGrade(g,w,h){const id=g.getImageData(0,0,w,h),D=id.data;for(let i=0;i<D.length;i+=4){if(!D[i+3])continue;const r=D[i],gg=D[i+1],b=D[i+2],L=.3*r+.59*gg+.11*b,
    f=v=>{v=v+(v-L)*.04;v=((v/255-.5)*1.12+.5)*255*.92;return v<0?0:v>255?255:v};D[i]=f(r)*.99;D[i+1]=f(gg);D[i+2]=Math.min(255,f(b)*1.01)}g.putImageData(id,0,0)}
function post(g,w,h,k){const cold=ownGrade(k);if(cold)coldGrade(g,w,h);if(LOW)return postLite(g,w,h,cold);const id=g.getImageData(0,0,w,h),D=id.data,N=w*h,L=new Float32Array(N),A=new Uint8Array(N);
  for(let i=0;i<N;i++){A[i]=D[i*4+3];L[i]=.3*D[i*4]+.59*D[i*4+1]+.11*D[i*4+2]}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(A[i]<8)continue;let s=0,c=0;
    for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=h)continue;for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx<0||xx>=w)continue;const j=yy*w+xx;if(A[j]<128)continue;s+=L[j];c++}}
    const l=L[i],bl=c?s/c:l,sh=(l-bl)*(SHARP),k=i*4;const r=D[k],gg=D[k+1],b=D[k+2],mx=Math.max(r,gg,b);
    /* glows keep their colour; everything else loses some more saturation and gets a deeper low end */
    const de=mx>225||cold?0:.24;
    const f=v=>{v=v+(l-v)*de+sh;v/=255;v=v*v*(3-2*v)*.55+v*.45;v=v*255*1.04-6;return v<0?0:v>255?255:v};D[k]=f(r);D[k+1]=f(gg);D[k+2]=f(b)}
  lux(D,w,h,0);g.putImageData(id,0,0)}
const SHARP=.85;
/* natural finish, once per baked strip (no per-frame cost), tuned for realism over flash:
   1) soft daylight from above: a faint warm catch-light on top edges and a gentle falloff from crown to feet,
   2) a grounding shade toward the feet, 3) only a faint glow around truly emissive parts (eyes, runes, embers) */
function lux(D,w,h,lite){const N=w*h,A=new Uint8Array(N);for(let i=0;i<N;i++)A[i]=D[i*4+3];
  /* where each column's sprite ends, for the grounding shade (frames sit side by side, so do it per column) */
  const bot=new Int16Array(w).fill(-1),top=new Int16Array(w).fill(h);for(let x=0;x<w;x++){for(let y=h-1;y>=0;y--)if(A[y*w+x]>40){bot[x]=y;break}for(let y=0;y<h;y++)if(A[y*w+x]>40){top[x]=y;break}}
  let H0=0;for(let x=0;x<w;x++)if(bot[x]>=0)H0=Math.max(H0,bot[x]-top[x]);const gr=Math.max(4,H0*.28);
  const G=new Float32Array(N*3);let any=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(A[i]<40)continue;const k=i*4;let r=D[k],g=D[k+1],b=D[k+2];const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
    /* glow source: bright and coloured (eyes, runes, crystals, fire) */
    if(mx>215&&mx-mn>90){const s=(mx-215)/40*.5;G[i*3]=r*s;G[i*3+1]=g*s;G[i*3+2]=b*s;any=1}
    const up=y<2||A[i-2*w]<40||A[i-w]<40,lf=x<1||A[i-1]<40,rt=x>=w-1||A[i+1]<40;
    let e=up?.12:0;if(lf)e=Math.max(e,.04);
    /* specular pop: lift the brightest neutral highlights a touch (polished metal, wet skin, bone) */
    const L0=.3*r+.59*g+.11*b;if(!e&&L0>185&&mx-mn<50){const q=(L0-185)/70*.08;r+=(255-r)*q;g+=(255-g)*q;b+=(255-b)*q}
    if(e){r+=(255-r)*e;g+=(246-g)*e;b+=(228-b)*e*.9}
    /* daylight falloff: the upper body sits a little brighter than the middle (light from above, as on the ground) */
    if(top[x]<h){const span=Math.max(1,bot[x]-top[x]),u=(y-top[x])/span;if(u<.35){const f=1+.06*(1-u/.35);r*=f;g*=f;b*=f*.98}}
    /* grounding: the last stretch above the feet sinks into a cool shade */
    const d=bot[x]-y;if(d>=0&&d<gr){const t=1-d/gr,f=1-.16*t*t;r*=f;g*=f;b*=f*1.02}
    D[k]=r>255?255:r;D[k+1]=g>255?255:g;D[k+2]=b>255?255:b}
  if(!any)return;
  /* bloom: separable box blur of the glow sources, then added (and allowed to tint a thin halo outside the body) */
  const R=2,T=new Float32Array(N*3),O=new Float32Array(N*3);
  for(let y=0;y<h;y++){const row=y*w;for(let x=0;x<w;x++){let a=0,b=0,c=0;for(let d=-R;d<=R;d++){const xx=x+d;if(xx<0||xx>=w)continue;const j=(row+xx)*3;a+=G[j];b+=G[j+1];c+=G[j+2]}const j=(row+x)*3;T[j]=a;T[j+1]=b;T[j+2]=c}}
  const nrm=1/((2*R+1)*(2*R+1));
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){let a=0,b=0,c=0;for(let d=-R;d<=R;d++){const yy=y+d;if(yy<0||yy>=h)continue;const j=(yy*w+x)*3;a+=T[j];b+=T[j+1];c+=T[j+2]}const j=(y*w+x)*3;O[j]=a*nrm;O[j+1]=b*nrm;O[j+2]=c*nrm}
  for(let i=0;i<N;i++){const j=i*3,a=O[j],b=O[j+1],c=O[j+2],m=Math.max(a,b,c);if(m<3)continue;const k=i*4;
    if(A[i]>=40){D[k]=Math.min(255,D[k]+a*.3);D[k+1]=Math.min(255,D[k+1]+b*.3);D[k+2]=Math.min(255,D[k+2]+c*.3)}
    else{const al=Math.min(70,m*.6),cur=D[k+3];if(al>cur){const s=255/m;D[k]=Math.min(255,a*s);D[k+1]=Math.min(255,b*s);D[k+2]=Math.min(255,c*s);D[k+3]=al}}}}
function postLite(g,w,h,cold){const id=g.getImageData(0,0,w,h),D=id.data;for(let k=0;k<D.length;k+=4){if(D[k+3]<8)continue;const r=D[k],gg=D[k+1],b=D[k+2],l=.3*r+.59*gg+.11*b,de=Math.max(r,gg,b)>225||cold?0:.24;
    for(let c=0;c<3;c++){let v=D[k+c];v=(v+(l-v)*de)/255;v=v*v*(3-2*v)*.55+v*.45;v=v*255*1.04-6;D[k+c]=v<0?0:v>255?255:v}}lux(D,w,h,1);g.putImageData(id,0,0)}
/* ---------- b383 frost kingdom upgrade: each kin gets gear of its own and a body you can believe in the cold ----------
   얼음 기사: a white fur mantle, a heater shield with a frost crest, a long tabard; 얼어붙은 망자: rotten furs, a beard of icicles, a frozen chain;
   서리 마녀: a deep hood edged in fur; 서리 트롤: long yellowed tusks and a hide kilt; 설인: a heavy brow and a shaggy belly;
   서리 늑대 / 눈엄니 멧돼지: thick neck ruffs; 얼음 가고일: cracked stone horns. All bodies get hoarfrost on top faces in the shader (MFX_RIME). */
/* a part's own box in its local space (visible mesh children only), so gear sits on the real surface whatever the rig's proportions */
function lbox(p){const TH=window.THREE,B=new TH.Box3(),T=new TH.Box3();for(const c of p.children){if(!c.isMesh||!c.visible||!c.geometry||c.userData.mfxOrn)continue;if(!c.geometry.boundingBox)c.geometry.computeBoundingBox();c.updateMatrix();T.copy(c.geometry.boundingBox).applyMatrix4(c.matrix);B.union(T)}
  if(B.isEmpty())B.set(new TH.Vector3(-.15,0,-.1),new TH.Vector3(.15,.5,.1));return B}
/* a collar of fur or rags round the top of a torso: n tufts on an ellipse just inside the box, hanging out and down */
function collar(K2,T,m,n,r,h,drop=.05){const B=lbox(T),cx=(B.min.x+B.max.x)/2,cz=(B.min.z+B.max.z)/2,rx=(B.max.x-B.min.x)/2*.92,rz=(B.max.z-B.min.z)/2*.92,y=B.max.y-drop;
  for(let k=0;k<n;k++){const a=k/n*6.283,sx=Math.sin(a),cz2=Math.cos(a);ICEL.push(K2.horn(T,m,r,h*(.8+.4*((k*7)%5)/4),cx+sx*rx,y,cz+cz2*rz,Math.PI-1.1*cz2,0,1.1*sx))}}
const FROSTT=new Set(['fwolf','yeti','iwraith','iknight','iglem','iwitch','iqueen','iboar','ispider','ighoul','iwwolf','itroll','igargo']);
const GEAR={
 iknight(H,K2,TH,TX){const T=H.torso,fur=K2.mat('kmantle',0xe8e4da,{map:TX.fur,roughness:.97}),st=K2.mat('kshield',0x8e98a4,{metalness:.7,roughness:.32,envMapIntensity:1.1}),
   cr=K2.mat('kcrest',0x1e3456,{roughness:.6}),tr=K2.mat('ktrim',0xc8ccd2,{metalness:.8,roughness:.25}),tb=K2.mat('ktabard',0x1c2c48,{map:TX.rag,roughness:.9,side:TH.DoubleSide});
   const B=lbox(T),fy=B.min.y+(B.max.y-B.min.y)*.45,fz=B.max.z;collar(K2,T,fur,20,.06,.16,.03);
   ICEL.push(K2.slab(T,tb,.2,.62,.008,0,B.min.y+.02,fz+.02,.06,0,0));ICEL.push(K2.slab(T,tr,.2,.016,.01,0,B.min.y-.28,fz+.04,.06,0,0));
   const e=H.elL||H.shL;if(e){const g=new TH.Group();g.position.set(.09,-.2,.03);g.rotation.set(0,Math.PI/2-.35,0);e.add(g);
     const sh=new TH.Shape();sh.moveTo(-.15,.17);sh.lineTo(.15,.17);sh.lineTo(.15,.0);sh.quadraticCurveTo(.13,-.17,0,-.27);sh.quadraticCurveTo(-.13,-.17,-.15,0);sh.closePath();
     const geo=new TH.ExtrudeGeometry(sh,{depth:.025,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2});ICEL.push(K2.add(g,geo,st,0,0,0));
     const cg=new TH.ExtrudeGeometry((()=>{const c=new TH.Shape();c.moveTo(0,.12);c.lineTo(.045,.0);c.lineTo(0,-.17);c.lineTo(-.045,0);c.closePath();return c})(),{depth:.01,bevelEnabled:false});ICEL.push(K2.add(g,cg,cr,0,0,.04));
     ICEL.push(K2.add(g,new TH.TorusGeometry(.03,.008,6,14),tr,0,.02,.05))}},
 ighoul(H,K2,TH,TX){const T=H.torso,rf=K2.mat('grfur',0x5a5048,{map:TX.fur,roughness:.98}),rag=K2.mat('grrag',0x3e3a36,{map:TX.rag,roughness:.95,side:TH.DoubleSide}),ic=K2.mat('gicicle',0xdcecf6,{roughness:.1,transparent:true,opacity:.85}),ir=K2.iron();
   collar(K2,T,rf,16,.055,.18,.03);if(H.hips){const B=lbox(H.hips);strips(K2,H.hips,rag,8,B.max.y,B.max.z+.01,.42,.34,.38,3);strips(K2,H.hips,rag,7,B.max.y,B.min.z-.01,.4,.3,.36,5)}
   if(H.head)for(let k=0;k<6;k++)ICEL.push(K2.horn(H.head,ic,.009,.05+(k%3)*.025,(k-2.5)*.018,.03,.1,Math.PI+.25,0,(k-2.5)*.08));
   },
 iwitch(H,K2,TH,TX){const p=H.head;if(!p)return;const hd=K2.mat('whood',0x262c3a,{map:TX.rag,roughness:.92,side:TH.DoubleSide}),fur=K2.mat('whfur',0xeceae4,{map:TX.fur,roughness:.97});
   const HB=lbox(p),hc=HB.getCenter(new TH.Vector3()),hs=HB.getSize(new TH.Vector3()),g=new TH.SphereGeometry(1,LOW?14:22,LOW?10:16,0,Math.PI*2,0,Math.PI*.6),h=K2.add(p,g,hd,hc.x,hc.y+hs.y*.02,hc.z-hs.z*.12,hs.x*.6,hs.y*.56,hs.z*.62);h.rotation.x=-.5;ICEL.push(h);
   strips(K2,H.torso,hd,5,.55,-.16,.32,.55,.34,7)},
 itroll(H,K2,TH,TX){const tk=K2.mat('ttusk',0xd8ccaa,{map:TX.bone,roughness:.5}),hide=K2.mat('tkilt',0x4a3626,{map:TX.leather,roughness:.85,side:TH.DoubleSide});
   if(H.head)for(const x of[-1,1])ICEL.push(K2.horn(H.head,tk,.022,.14,x*.05,.02,.1,-2.4,0,x*.35));if(H.hips){const B=lbox(H.hips);strips(K2,H.hips,hide,7,B.max.y,B.max.z+.01,.3,.3,.5,5);strips(K2,H.hips,hide,6,B.max.y,B.min.z-.01,.3,.28,.5,7)}},
 yeti(H,K2,TH,TX){const fur=K2.mat('ybelly',0xd6ccb8,{map:TX.fur,roughness:.97}),T=H.torso,bw=H.o&&H.o.bw||1;
   collar(K2,T,fur,12,.055,.17,.06);
   if(H.head)ICEL.push(K2.ball(H.head,K2.mat('ybrow',0xcfc4ae,{map:TX.fur,roughness:.97}),.1,.03,.05,0,.15,.09))},
 fwolf(H,K2,TH,TX){const T=H.trunk,s=H.o&&H.o.s||1,fur=K2.mat('fruff',0xe4e2dc,{map:TX.fur,roughness:.97});if(!T)return;
   for(let k=0;k<14;k++){const a=k/14*6.283;ICEL.push(K2.horn(T,fur,.04*s,(.11+(k%3)*.03)*s,Math.cos(a)*.1*s,(.06+Math.sin(a)*.06)*s,.3*s,-1.2+Math.sin(a)*.4,0,Math.cos(a)*.8))}},
 iboar(H,K2,TH,TX){const T=H.trunk,s=H.o&&H.o.s||1,fur=K2.mat('bruff',0x4a3a2c,{map:TX.fur,roughness:.97});if(!T)return;
   for(let k=0;k<12;k++){const a=k/12*6.283;ICEL.push(K2.horn(T,fur,.045*s,(.12+(k%3)*.04)*s,Math.cos(a)*.11*s,(.08+Math.sin(a)*.07)*s,.26*s,-1.25+Math.sin(a)*.4,0,Math.cos(a)*.8))}},
 igargo(H,K2,TH,TX){const st=K2.mat('ghorn',0x5a5c60,{roughness:.85});if(H.head)for(const x of[-1,1])ICEL.push(K2.horn(H.head,st,.028,.17,x*.06,.16,-.04,-.7,0,x*.5))}};
for(const k in GEAR){const f0=MODELS[k];MODELS[k]=(H,TH,TX,K2)=>{TX0=TX;if(f0)f0(H,TH,TX,K2);H.root.updateMatrixWorld(true);ICEL=[];try{GEAR[k](H,K2,TH,TX)}catch(e){console.warn('GEAR',k,e)}keepBox(H);ICEL=[]}}
/* own copies of every surface for the frost kin, so their frost never leaks onto a mainland monster sharing a material */
function rimeOn(type,H){if(!FROSTT.has(type))return;const C=new Map();H.root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const m=o.material;if(!m.isMeshStandardMaterial)return;
  let n=C.get(m);if(!n){n=m.clone();n.userData=Object.assign({},m.userData);delete n.userData.mfxKind;const glow=isGlow(m),clear=m.transparent&&m.opacity<.9,ice=m.emissive&&lumOf(m.emissive)>.08;
    n.userData.mfxRime=glow||clear||ice||type==='iwraith'?0:(m.map&&TX0&&m.map===TX0.fur?.9:m.metalness>.4?.55:.7);C.set(m,n)}o.material=n})}
window.MOBFX={v:3,ol:OL,post,ownGrade,low:LOW,keys:()=>[...KEYS],
  dress(type,H,TH,TX){const t0=performance.now();
    /* b382: models rebuilt from scratch (H.own) keep the shared material pass but skip the per-type touch-ups written for their old shapes */
    if(H.own)type='~'+type;
    if(MODELS[type]&&(H.head||H.trunk||H.b)){MODELS[type](H,TH,TX,KIT(H,TH,TX));H.root.updateMatrixWorld(true)}
    TX0=TX;rimeOn(type,H);
    H.root.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material))if(m&&m.isMeshStandardMaterial&&!PATCHED.has(m))patch(m,kindOf(m,TX))});
    if(H.rig==='hum'&&H.head&&!(H.o&&H.o.seg==='rock'))H.head.scale.multiplyScalar(.9);
    anatomy(H,TH,TX);H.root.updateMatrixWorld(true);forms(H,TH,TX);contact(type,H,TH,TX);
    /* forms() may swap an ornament's geometry for a finer one: give it back its point-sized fit box */
    H.root.traverse(o=>{if(o.isMesh&&o.userData.mfxOrn&&o.geometry&&!o.geometry.userData.mfxPt){o.geometry=o.geometry.clone();o.geometry.userData.mfxPt=1;ptBox(o)}});window.__mfxMs=(window.__mfxMs||0)+(performance.now()-t0)}};
})();
