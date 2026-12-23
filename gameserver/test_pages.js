/* 진짜 게임 화면 두 개(PC 1366x768, 휴대폰 915x412)를 진짜 WebSocket 서버에 붙여 함께 사냥시킨다.
   node gameserver/test_pages.js [영상 폴더] */
'use strict';
const {open,end}=require('./testgame.js'),serve=require('./server.js'),fs=require('fs'),dir=process.argv[2];
const W8=ms=>new Promise(r=>setTimeout(r,ms));let bad=0;const t=(n,c,x)=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n+(x!=null?'  '+x:''))};
(async()=>{const T0=Date.now(),S=serve(8791,{bossResp:25}),W=S.W;const [A,B]=await Promise.all([open({acc:'t-knight-1',ws:8791,dir}),open({acc:'t-elf-2',ws:8791,phone:true,dir})]);
 const pA=()=>W.pl.get('t-knight-1'),pB=()=>W.pl.get('t-elf-2');await W8(3000);
 const st=X=>X.ev(()=>({on:MMO.on,x:P.x,y:P.y,hp:P.hp,xp:P.xp,lv:P.lv,gold:P.gold,mobs:mobs.length,net:NET.list().map(r=>[r.v.n,r.v.l,r.dx,r.dy]),err:__ERR,blk:__BLK,rej:MMO.rej,drops:drops.length}));
 let a=await st(A),b=await st(B);t('두 화면이 서버에 접속하고 서로 보임',a.on&&b.on&&a.net.length==1&&b.net.length==1,JSON.stringify([a.net,b.net]));
 /* 사람이 누르듯이: 목표를 고르고 걸어가서 때린다. 게임의 원래 조작 경로(P.pend, doAttack)를 그대로 쓴다 */
 const drive=(X,i)=>X.ev(i=>{window.__T=i;if(window.__D)return;window.__D=setInterval(()=>{const m=MMO.by.get(__T);if(!m||m.dead||P.dead){return}target=m;const d=dist(P,m),rg=rangeP(m);if(d<=rg&&los(P.x,P.y,m.x,m.y)){P.mv=null;P.pend=null;if(P.atkCd<=0)doAttack()}else if(d<14)P.pend=m,P.mv={x:m.x,y:m.y}},120)},i);
 const place=(x,y)=>{for(const p of[pA(),pB()]){let k=0;for(let r=0;r<4&&!k;r+=.4)for(let q=0;q<8&&!k;q++){const X=x+Math.cos(q*.8+(p===pB()?1:0))*(r+1.4),Y=y+Math.sin(q*.8+(p===pB()?1:0))*(r+1.4);if(W._.free(X,Y,.3)&&W._.los(X,Y,x,y)){p.x=X;p.y=Y;p.bud=5;p.send({t:'back',x:X,y:Y});k=1}}p.hp=p.S.maxHp()}};
 const both=async id=>{const f=i=>{const m=MMO.by.get(i),r=t=>{const b=m.nb;let k=0;while(k<b.length-1&&b[k+1].t<=t)k++;const A=b[k],B=b[k+1]||A,u=B===A?1:Math.max(0,Math.min(1,(t-A.t)/(B.t-A.t)));return[A.x+(B.x-A.x)*u,A.y+(B.y-A.y)*u]};return{hp:m.hp,x:m.x,y:m.y,dead:m.dead,st:m.st,sv:performance.now()/1000-MMO.off}};return Promise.all([A.ev(f,id),B.ev(f,id)])};
 const hunt=async(m,name,max)=>{place(m.x,m.y);await W8(500);if(dir){console.log('영상 시각',name,((Date.now()-T0)/1000).toFixed(1));setTimeout(()=>A.p.screenshot({path:`${dir}/${name}.png`}).catch(()=>{}),7000)}await drive(A,m.id);await drive(B,m.id);let n=0,dhp=0,dp=[],hpb=0;const t0=Date.now();while(!m.dead&&Date.now()-t0<max){const[p,q]=await both(m.id);if(!p.dead&&!q.dead){dp.push(Math.hypot(p.x-q.x,p.y-q.y));n++;if(p.hp!==q.hp)hpb++}for(const p of[pA(),pB()]){if(p.hp<60&&!p.dead)p.hp=p.S.maxHp()}await W8(120)}
  await W8(600);const[p,q]=await both(m.id);dp.sort((a,b)=>a-b);t(name+': 두 화면에서 함께 죽음',m.dead&&p.dead&&q.dead,((Date.now()-t0)/1000).toFixed(1)+'초');t(name+': 두 화면의 위치 차이가 작음',dp[dp.length*.95|0]<.35,`가운데 ${(dp[dp.length>>1]||0).toFixed(3)}칸, 95% ${(dp[dp.length*.95|0]||0).toFixed(3)}칸, ${n}번 비교 중 HP가 다른 순간 ${hpb}번`)};
 for(const ty of['orcw','orcs'])await hunt(W.mobs.filter(m=>m.type==ty&&!m.dead)[1],W.region.types[ty].name,60000);
 await W8(800);a=await st(A);b=await st(B);t('두 화면이 경험치를 나눠 받고 서버 값과 같음',a.xp==pA().ch.xp&&b.xp==pB().ch.xp&&a.xp+b.xp>0,`${a.xp} / ${b.xp}`);
 /* 드롭 줍기 */await W8(500);const d=[...W.drops.values()].find(d=>d.k=='gold');if(d){const own=d.ou=='t-knight-1'?[A,pA()]:[B,pB()];const g0=own[1].ch.gold;own[1].x=d.x;own[1].y=d.y;own[1].send({t:'back',x:d.x,y:d.y});await W8(1500);const s=await st(own[0]);t('금화를 주우면 화면과 서버가 같음',own[1].ch.gold>g0&&s.gold==own[1].ch.gold,s.gold)}
 const boss=W.mobs.find(m=>m.type=='orcl');await hunt(boss,'보스 오크 대장군',120000);if(dir)console.log('영상 끝',((Date.now()-T0)/1000).toFixed(1));await W8(500);a=await st(A);b=await st(B);t('보스 뒤에도 레벨과 경험치가 서버와 같음',a.xp==pA().ch.xp&&a.lv==pA().ch.lv&&b.xp==pB().ch.xp&&b.lv==pB().ch.lv,`Lv${a.lv}/Lv${b.lv}`);
 /* 끊김과 재접속 */const n0=pB().n;await B.ev(()=>{__IO.cut=true;__IO.drop()});await W8(1500);t('끊긴 동안 다른 화면에서 사라짐',(await st(A)).net.length==0);await B.ev(()=>{__IO.cut=false});await W8(3000);b=await st(B);t('3초 안에 스스로 다시 접속',b.on&&b.net.length==1&&b.gold==pB().ch.gold&&b.lv==pB().ch.lv);
 const pf=await Promise.all([A,B].map(X=>X.ev(()=>__PERF())));console.log('PC   ',JSON.stringify(pf[0]),'\n폰   ',JSON.stringify(pf[1]),'\n거절 ',JSON.stringify(a.rej),JSON.stringify(b.rej),'서버',JSON.stringify(W.stats));
 a=await st(A);b=await st(B);t('화면 오류 0개, 바깥 서버 접속 시도는 모두 막힘',!a.err.length&&!b.err.length,JSON.stringify([a.err,b.err,a.blk.slice(0,3)]));
 await A.close();await B.close();await end();S.close();console.log(bad?bad+'개 실패':'모두 통과');process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e);process.exit(1)});
