/* 시험 도구: 시험용 사본을 파일 없이 바로 띄운다. raw면 서버 연결을 끼우지 않은 지금 게임 (비교용) */
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'..'),{chromium}=require('playwright');
const MT={html:'text/html;charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',jpg:'image/jpeg',json:'application/json',wav:'audio/wav',mp3:'audio/mpeg',woff2:'font/woff2',svg:'image/svg+xml'};
const A="addEventListener('pagehide',()=>{try{if(started)sessionStorage.setItem('af-ldz'";
const HEAD='<head><script src="gameserver/chars.js"></script><script src="gameserver/mock.js"></script>';
const raw=()=>fs.readFileSync(ROOT+'/index.html','utf8').replace(A,()=>'window.__ev=s=>eval(s);'+A).replace('<head>',HEAD).replaceAll('location.search','(window.__Q||"")').replace('if("serviceWorker" in navigator','if(false&&"serviceWorker" in navigator');
let S=null,B=null;
async function serve(){if(S)return S;const game=require('./mk.js')().replace('<script src="mock.js"></script>',HEAD.slice(6)),R=raw();
  S=http.createServer((q,r)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname);const t=p=='/game.html'?game:p=='/raw.html'?R:null;if(t){r.writeHead(200,{'content-type':MT.html});return r.end(t)}
    fs.readFile(path.join(ROOT,path.normalize(p)),(e,b)=>{r.writeHead(e?404:200,{'content-type':MT[p.split('.').pop()]||'application/octet-stream'});r.end(b)})});
  await new Promise(k=>S.listen(0,'127.0.0.1',k));return S}
async function open({acc='t-knight',ws,phone,isRaw,dir}={}){const s=await serve();B=B||await chromium.launch();
  const c=await B.newContext(Object.assign(phone?{viewport:{width:915,height:412},deviceScaleFactor:2,hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'}:{viewport:{width:1366,height:768}},dir?{recordVideo:{dir,size:phone?{width:915,height:412}:{width:1366,height:768}}}:{}));
  const p=await c.newPage();await p.goto(`http://127.0.0.1:${s.address().port}/${ws?'game':'raw'}.html#${acc}${ws?'/ws:'+ws:''}`,{waitUntil:'load',timeout:90000});
  await p.waitForFunction(w=>window.__ev&&__ev('started')&&(!w||window.__READY),!!ws,{timeout:90000,polling:300});
  return{p,c,ev:(f,a)=>p.evaluate(([f,a])=>__ev('('+f+')')(a),[f.toString(),a]),close:()=>c.close()}}
module.exports={open,async end(){if(B)await B.close();if(S)S.close()}};
