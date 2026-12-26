'use strict';
// Run in Chromium Canvas2D (or RENDER_NATIVE=1 native Canvas), with synthetic sprites (no live game claims).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const file=fs.readFileSync(path.join(__dirname,'../world/figclear.js'),'utf8');
const src=file.trimEnd().replace(/\}\)\(\);$/,'window.qa14={sil,crisp};})();');
assert(src.includes('window.qa14'));
(async()=>{const native=process.env.RENDER_NATIVE==='1';const browser=native?null:await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const page=browser?await browser.newPage():null;if(page)await page.setContent('<title>Shadow pixel comparison</title>');
 const test=src=>{
   const load=on=>{const w={};new Function('window','location','document','matchMedia','performance',src)(w,{search:on?'':'?r14fig=0'},document,matchMedia,{now:()=>clock+=.03});return w};
   let clock=0;const a=load(false),b=load(true),mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
   const eq=(x,y,label)=>{if(x.length!==y.length)throw Error(label+' length');for(let i=0;i<x.length;i++)if(x[i]!==y[i])throw Error(label+' at '+i+' '+x[i]+' != '+y[i]);checks++};
   const data=(c,x=0,y=0,w=c.width,h=c.height)=>c.getContext('2d').getImageData(x,y,w,h).data;
   let checks=0,rows=[],oldCells=0,firstCells=0;
   for(let i=0;i<40;i++){
    const w=[222,95,71,54,32][i%5],h=[222,131,87,56,32][i%5],n=[8,6,5,2][i%4],sheet=mk(w*n,h*2),g=sheet.getContext('2d');
    if(i%3===0)sheet.box={s:222,ox:12,oy:13};
    // Include semitransparent antialiased edges and pixels touching cell boundaries.
    for(let j=0;j<n*2;j++){const x=j%n*w,y=Math.floor(j/n)*h;g.fillStyle='rgba(190,115,240,.34)';g.fillRect(x,y,w,h);g.fillStyle='rgba(120,50,20,.82)';g.beginPath();g.ellipse(x+w*.45,y+h*.5,w*.40,h*.49,.17,0,Math.PI*2);g.fill();g.fillStyle='rgba(22,166,80,.52)';g.fillRect(x+w-2,y+3,2,h-6)}
    const sy=i%2*h,col=i%n,rgb=['26,18,14','58,80,116','78,50,28','14,12,26'][i%4],A=a.qa14.sil(sheet,col*w,sy,w,h,rgb),B=b.qa14.sil(sheet,col*w,sy,w,h,rgb);
    const cell=(A,c)=>data(A.c,c*A.W,0,A.W,A.H);
    eq(cell(A,col),cell(B,col),'first '+i);oldCells+=n;firstCells+=B.ok.filter(Boolean).length;rows.push({A,B,sheet,w,h,n,sy,rgb});
    // Test actual scaled/skewed projection, including source-cell border filtering.
    const paint=(S,c)=>{const C=mk(240,200),G=C.getContext('2d');G.setTransform(1,0,-.52,-.21,18,150);G.globalAlpha=.245;G.imageSmoothingQuality='low';G.drawImage(S.c,c*S.W,0,S.W,S.H,0,0,w*.83,h*.8);return data(C)};
    eq(paint(A,col),paint(B,col),'visible first '+i);
   }
   const cold=b.FIGS.info().shadowCold;for(let i=0;i<200;i++)b.FIGS.tick(3);
   for(const {A,B,sheet,w,h,n,sy,rgb} of rows){for(let c=0;c<n;c++){const S=b.qa14.sil(sheet,c*w,sy,w,h,rgb);eq(data(A.c,c*A.W,0,A.W,A.H),data(S.c,c*B.W,0,B.W,B.H),'completed cell');}}
   for(let i=0;i<25;i++){const W=13+i*3,H=9+i;const x=new Uint8ClampedArray(W*H*4);for(let j=0;j<x.length;j++)x[j]=j%4===3?(j%i?255:230):(j*17+i*23)%256;const y=x.slice();a.qa14.crisp(x,W,H,i%2);b.qa14.crisp(y,W,H,i%2);eq(x,y,'clarity '+i)}
   return {checks,rows:rows.length,oldCells,firstCells,cold,after:b.FIGS.info()};
 };const out=page?await page.evaluate(test,src):new Function('document','matchMedia','src','return ('+test.toString()+')(src)')({createElement:()=>require('@napi-rs/canvas').createCanvas(1,1)},()=>({matches:false}),src);out.runtime=page?'chromium':'native-canvas';assert(out.firstCells<out.oldCells);assert.equal(out.cold,out.firstCells);assert(out.after.shadowWarm>0);console.log(JSON.stringify(out));
 }finally{if(browser)await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
