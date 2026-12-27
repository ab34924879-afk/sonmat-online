const {chromium}=require('playwright');const fs=require('fs');
/* 로딩 화면 그림(portrait/ld/*-w2.webp 가로, *-p2.webp 세로)을 지금 게임 화면에서 다시 찍습니다. 마을 그림이 바뀌면 다시 돌리세요.
   1) 저장소 폴더에서 python3 -m http.server 8123   2) node tools/shot_loading.js <저장할 폴더> [solbit|dawn|harbor|desert|frost|ember]
   PNG가 나옵니다. WebP(품질 80)로 바꿔 portrait/ld/ 에 넣습니다. 가짜 서버(qa/play.html)만 쓰고, 게임 파일은 고치지 않습니다.
   cx, cy 화면 가운데 칸, px, py 주인공을 비켜 세울 칸, z 배율, fp 배(H 바람항, I 화염의 섬), ap 비행선 정박 */
const OUT=process.argv[2]||'.',ONLY=process.argv[3];
const shots=[
 {"n":"w_solbit","cx":139.12,"cy":138.81,"px":152.25,"py":151.94,"w":1280,"h":720,"dpr":1.5,"z":1.0},
 {"n":"p_solbit","cx":143.33,"cy":138.48,"px":163.33,"py":158.48,"w":540,"h":1170,"dpr":2,"z":1.05},
 {"n":"w_dawn","cx":305.44,"cy":306.06,"px":318.56,"py":319.19,"w":1280,"h":720,"dpr":1.5,"z":1.15},
 {"n":"p_dawn","cx":306.28,"cy":313.53,"px":326.28,"py":333.53,"w":540,"h":1170,"dpr":2,"z":1.05},
 {"n":"w_harbor","cx":540.69,"cy":265.75,"px":553.81,"py":278.88,"w":1280,"h":720,"dpr":1.5,"z":1.0,"fp":"H"},
 {"n":"p_harbor","cx":545.52,"cy":265.42,"px":565.52,"py":285.42,"w":540,"h":1170,"dpr":2,"z":1.05,"fp":"H"},
 {"n":"w_desert","cx":437.09,"cy":476.16,"px":450.22,"py":489.28,"w":1280,"h":720,"dpr":1.5,"z":1.1},
 {"n":"p_desert","cx":445.17,"cy":478.45,"px":465.17,"py":498.45,"w":540,"h":1170,"dpr":2,"z":1.05},
 {"n":"w_frost","cx":470.5,"cy":156.88,"px":483.62,"py":170.0,"w":1280,"h":720,"dpr":1.5,"z":1.15,"ap":1},
 {"n":"p_frost","cx":472.62,"cy":161.88,"px":492.62,"py":181.88,"w":540,"h":1170,"dpr":2,"z":1.05,"ap":1},
 {"n":"w_ember","cx":614.55,"cy":273.95,"px":627.67,"py":287.08,"w":1280,"h":720,"dpr":1.5,"z":1.1,"fp":"I"},
 {"n":"p_ember","cx":615.78,"cy":274.72,"px":635.78,"py":294.72,"w":540,"h":1170,"dpr":2,"z":1.05,"fp":"I"}
].filter(s=>!ONLY||s.n.endsWith(ONLY));
(async()=>{const b=await chromium.launch();
 const grp={};for(const s of shots){const k=[s.w,s.h,s.dpr].join();(grp[k]=grp[k]||[]).push(s)}
 for(const k in grp){const[w,h,d]=k.split(',').map(Number);const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:d});const p=await c.newPage();
 p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
 await p.route(/\/index\.html\?qa=/,async r=>{let s=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
  const R=(a,b)=>{if(s.split(a).length!=2)throw Error('patch '+s.split(a).length+' '+a);s=s.replace(a,()=>b)};
  R('list.push({d:playerDepth,k:3});','if(!window.__CAM)list.push({d:playerDepth,k:3});');
  R('camX=camFX;camY=camFY;CLP=','camX=camFX;camY=camFY;if(window.__CAM){camX=(__CAM[0]-__CAM[1])*HW-W/2;camY=(__CAM[0]+__CAM[1])*HH-H/2}CLP=');
  R('playerDepth,frameDt,DLAY,!P.dead);','playerDepth,frameDt,DLAY,!P.dead&&!window.__CAM);');
  R('  drawDropLabels();\n','  if(window.__CAM)return;drawDropLabels();\n');
  R('ZM=auto*(pc?UZ:MZ)}','ZM=window.__Z||auto*(pc?UZ:MZ)}');
  R('const fphase=()=>','const fphase=()=>window.__FP=="H"?25:window.__FP=="I"?FDK+FSAIL+15:');R('const aphase=()=>','const aphase=()=>window.__AP?ADK+AFLY+40:');
  s=s.replace(/ctx\.fillText\(now\?'출항 '/g,m=>'if(!window.__CAM)'+m);
  await r.fulfill({body:s,contentType:'text/html; charset=utf-8'})});
 await p.goto('http://localhost:8123/qa/play.html?cls=knight&lv=30&tod=day&gfx=0',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__qa&&__qa('started'),null,{timeout:60000});
 await p.evaluate(()=>{for(const m of['fillText','strokeText']){const f=CanvasRenderingContext2D.prototype[m];CanvasRenderingContext2D.prototype[m]=function(t,...a){if(window.__CAM&&!/가는 배/.test(t))return;return f.call(this,t,...a)}}});
 for(const s of grp[k]){await p.evaluate(s=>{window.__CAM=[s.cx,s.cy];window.__FP=s.fp;window.__AP=s.ap;__qa(`P.x=${s.px??s.cx};P.y=${s.py??s.cy};['dbld1','dbld2','sbld','tbld1','tbld2','sbig'].forEach(k=>FIELDART.want(k));P.hp=maxHp();P.mv=null;gJump=1;DAYNIGHT.set&&DAYNIGHT.set(${s.t??1500})`);window.__Z=s.z||0},s);
  await p.waitForTimeout(8000);
  /* 바닥 조각이 모두 마지막 그림으로 다시 칠해질 때까지 기다림(최대 80초). 안 그러면 조각 사이에 색 차이가 남음 */
  let ok=0;for(let k=0;k<80&&ok<4;k++){await p.waitForTimeout(1000);ok=await p.evaluate(()=>__qa('(()=>{const A=GART(),x0=Math.floor((camX+OX)/GCH),x1=Math.floor((camX+OX+innerWidth/ZM)/GCH),y0=Math.floor(camY/GCH),y1=Math.floor((camY+innerHeight/ZM)/GCH);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const t=GCK.get(gKey(x,y));if(!t||t.art<A)return false}return true})()'))?ok+1:0}
  if(ok<4)console.log('바닥이 다 안 칠해짐: '+s.n);await p.waitForTimeout(3000);
  const i=await p.evaluate(s=>{const cv=document.getElementById('cv');return[__qa('ZM'),cv.width,cv.height,cv.toDataURL('image/png')]},s);
  fs.writeFileSync(OUT+'/'+s.n+'.png',Buffer.from(i[3].split(',')[1],'base64'));console.log(s.n,i[0],i[1],i[2])}
 await c.close()}
 await b.close()})().catch(e=>{console.log(e);process.exit(1)});
