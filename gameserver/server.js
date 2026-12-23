/* 게임 서버 시험판을 진짜 서버 프로그램(WebSocket)으로 켠다. 실제 운영에 쓰지 않는다: 로그인 확인이 없다.
   node gameserver/server.js [포트=8790] [저장 파일]   (ws 패키지 필요) */
'use strict';
const {WebSocketServer}=require('ws'),core=require('./core.js'),stat=require('../functions/duelstat.js'),reg=require('./region.json');
const fs=require('fs'),H=require('./chars.js');
/* 시험용 캐릭터 저장: 한 줄에 한 번씩 덧붙이는 파일. 서버가 갑자기 죽으면 마지막 줄만 깨질 수 있고, 깨진 줄은 버린다. 실제 캐릭터 저장과 관계없다 */
const fileStore=f=>{const L=new Map();if(f&&fs.existsSync(f)){for(const l of fs.readFileSync(f,'utf8').split('\n')){if(!l)continue;try{const[u,c]=JSON.parse(l);L.set(u,c)}catch(e){}}fs.writeFileSync(f+'.new',[...L].map(e=>JSON.stringify(e)+'\n').join(''));fs.renameSync(f+'.new',f)}
  return{load:u=>{if(!L.has(u)){const c=H.make(u);if(!c)return null;L.set(u,c)}return L.get(u)},save:D=>{if(f)fs.appendFileSync(f,D.map(e=>JSON.stringify(e)+'\n').join(''))}}};
module.exports=(port,opt={})=>{const W=core.create(reg,stat,Object.assign({store:fileStore(opt.file)},opt)),wss=new WebSocketServer({port,host:'127.0.0.1',maxPayload:16384});
  wss.on('connection',ws=>{let c=null,n=0,t=Date.now();ws.on('error',()=>{});
    ws.on('message',b=>{const k=Date.now();if(k-t>1000){t=k;n=0}if(++n>120)return ws.close(1008,'too many');let o;try{o=JSON.parse(b)}catch(e){return}
      if(!c){if(o&&o.t=='join'&&/^[A-Za-z0-9_-]{1,128}$/.test(o.u))c=W.join(o.u,m=>{if(ws.readyState==1)ws.send(JSON.stringify(m))},o.me);if(!c)ws.close(1008,'no account');return}c.msg(o)});
    ws.on('close',()=>c&&c.leave())});
  let last=performance.now(),acc=0;const iv=setInterval(()=>{const p=performance.now();acc=Math.min(.5,acc+(p-last)/1000);last=p;while(acc>=W.TICK){acc-=W.TICK;W.tick()}},20);
  return{W,close(){clearInterval(iv);for(const c of wss.clients)c.terminate();wss.close()}}};
if(require.main===module){const p=+process.argv[2]||8790;module.exports(p,{file:process.argv[3]});console.log('시험 서버 127.0.0.1:'+p)}
