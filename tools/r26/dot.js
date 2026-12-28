/* node tools/r26/dot.js 빌드폴더 [덧붙일주소] : 독 피해 순서. 30·60단계로, 게임의 독침(eproj 'sting')과 물어뜯기(mobSkill 'poison')를 그대로 써서 독이 준 피해의 합을 잰다.
   기대값은 ChatGPT 2차 검수의 표. 'sec' 초 뒤의 두 번째 독, 막거나 피한 독은 아무것도 바꾸지 않아야 한다 */
const L=require('../r21/lib');const[,,dir,extra='']=process.argv;
(async()=>{const S=await L.serve(dir);let bad=0;const O=await L.open(S.port,`cls=elf&g=m&lv=30&enh=3&gfx=0&drsmin=1&space=e12${extra}`,{seed:1});
const R=await O.p.evaluate(()=>{window.requestAnimationFrame=()=>0;const G=QA.G,P=G.P,q=x=>window.__qa(x),out=[];QA.crowd(1,'orc');const X=[P.x,P.y];
 const run=(dt,ev,sec=9)=>{window.__dt=dt;QA.clear();q('mobs.length=0;eproj.length=0;TELE.length=0');P.dead=false;P.dot=null;P.psnF=0;G.place(...X);P.hp=G.maxHp();q('update(window.__dt)');let dot=0,n=0;const N=Math.round(1/dt);
  for(let f=0;f<sec*N;f++){for(const e of ev)if(f===Math.round(e.t*N)){const m=G.mk('scorp',P.x+(e.k==='bite'?.6:4),P.y);m.st='idle';m.aggro=false;m.cd=99;m.skCd=99;m.t=Object.assign({},m.t,{atk:e.d/.08});m.lab=1;window.__m=m;window.__e=e;q("poison(window.__m,"+(e.miss?'false':'true')+")")}
   const b=P.hp;P.hp=G.maxHp()-50;const h0=P.hp;P.psnF=0;const d=P.dot?P.dot.dps:0;q('update(window.__dt)');if(P.psnF>.9){n++;dot+=d;window.LT=f}}return[dot,n]};
 for(const hz of[30,60]){const dt=1/hz;const T=[['13 하나',[{t:0,d:13}],52],['8, 1.1초 뒤 13',[{t:0,d:8},{t:1.1,d:13}],60],['8, 1.1초 뒤 8',[{t:0,d:8},{t:1.1,d:8}],40],['13, 1.1초 뒤 8',[{t:0,d:13},{t:1.1,d:8}],52],['8, 1.1초 뒤 막은 13',[{t:0,d:8},{t:1.1,d:13,miss:1}],32]];
  for(const[k,ev,w]of T){const[r,n]=run(dt,ev);out.push([hz,k,r,w,n])}
  /* 마지막 틱이 나갈 바로 그 단계에 겹친 독 *//* 마지막 틱의 단계를 먼저 재서 찾는다 */let last=0;{window.LT=0;run(dt,[{t:0,d:13}]);last=window.LT*dt+dt}for(const[k,e,w]of[['13의 마지막 틱과 같은 단계에 8',{d:8},52+32],['거기에 물어뜯기 2까지',{d:8,b:2},52+32],['막은 8',{d:8,miss:1},52]]){const ev=[{t:0,d:13},{t:last-dt,...e}];if(e.b)ev.push({t:last-dt,d:e.b,k:'bite'});const[r,n]=run(dt,ev,10);out.push([hz,k,r,w,n])}
  for(const g of[.5,.97,2]){const ev=[];for(let t=0;t<20;t+=g)ev.push({t,d:8});const[r,n]=run(dt,ev,26);out.push([hz,'8을 '+g+'초마다 20초',r,null,n])}}return out});
for(const r of R){const ok=r[3]==null||r[2]===r[3];if(!ok)bad++;console.log(ok?'  ':'NG',r[0]+'Hz',r[1],'합',r[2],'기대',r[3],'틱',r[4])}console.log('오류',O.err.length,'실패',bad);await O.b.close();S.close()})().catch(e=>{console.log(e);process.exit(1)});
