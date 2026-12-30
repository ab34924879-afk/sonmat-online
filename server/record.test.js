'use strict';
/* 시험 2 재검수에서 나온 기록 도구와 HP 표시. node record.test.js */
const fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm');let ok=0,bad=0;const T=(n,v,x)=>{v?ok++:bad++;console.log(v?'통과':'실패',n,v||x===undefined?'':JSON.stringify(x))};
const rd=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),sh=rd('../world/shared.js'),ix=rd('../index.html');
/* ---- 서버가 정한 피해가 화면에 그대로 ---- */
{const sig=/function hurt\(([^)]*)\)/.exec(ix)[1].split(',');T('화면의 hurt에서 다섯째 자리가 서버의 피해',sig.length===5&&/sv/.test(sig[4]),sig);
  const line=sh.split('\n').find(l=>/case'hurt':/.test(l)&&/G\.hurt/.test(l)),got=[],P={hp:50,dead:false},G={P,hurt:(...a)=>got.push(a)},f=vm.runInNewContext(`(function(e,m,X,G,P){switch(e.k){${line}}})`);
  const go=(e,X={own:1})=>f(Object.assign({k:'hurt'},e),null,X,G,P);go({h:7,d:5});T('맞기 전 HP는 서버의 것, 피해는 다섯째 자리',P.hp===12&&got.length===1&&got[0][4]===5&&!got[0][3],[P.hp,got]);
  P.dead=true;P.hp=0;go({h:3,d:4});T('쓰러진 뒤에 온 예전 타격은 HP를 되살리지 않음',P.hp===0&&got.length===1);P.dead=false;P.voy=true;go({h:3,d:4});T('부활하러 가는 동안에도',P.hp===0&&got.length===1)}
/* ---- 기록 ---- */
{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rec')),V={hp:20,mp:5,hurt(d){this.hp-=d;return d},heal(n){this.hp+=n;return n},use(){return''},cast(){return''}},h={uid:'a',conn:{},V,ch:{d:{nm:'가'},trade:()=>({})},P:{}},h2={uid:'b',conn:{},V:Object.assign({},V),ch:{d:{nm:'나'},trade:()=>({})},P:{}};
  const room={o:{store:{key:()=>Buffer.alloc(32)}},dt:1/30,tickN:0,live:new Set(),heroes:new Map([['a',h],['b',h2]]),stat:{},tick(){this.tickN++},log(){},metrics(){return{}}},R=require('./lan/record')(room,dir),now=()=>Date.now(),base=o=>Object.assign({s:2,f:120,now:now()},o);
  R.note('a','login',{ua:''});R.note('b','login',{ua:''});for(let i=0;i<30;i++)room.tick();
  room.log('die',{m:60001,l:0,type:'orc',u:'a'});const t=30*1000/30,ev=(k,id,T0,hp,r)=>[k,id,0,T0,hp,r,r+4,r+4];
  R.take('a',base({tr:[ev('hp',60001,30,0,t+50),ev('die',60001,30,0,t+50),ev('award',60001,30,43,t+52),ev('die',60002,31,0,t+80)],tg:[[60001,0,t+55]]}));R.take('b',base({tr:[ev('hp',60001,30,0,t+60),ev('die',60001,30,0,t+60),ev('award',60001,30,43,t+61),ev('die',60002,31,0,t+95)]}));
  let s=R.state(),g=s.gaps;T('경험치도 두 화면을 견줌',g['경험치']['견준 수']===1&&g['경험치']['그린 때 차이 최대(ms)']===9,g['경험치']);T('실제 처치와 단추가 치운 것을 나눔',g['처치한 몬스터의 죽음']['견준 수']===1&&g['단추가 치운 몬스터']['견준 수']===1,g);
  const k=s.kills[0];T('처치 한 줄: HP 0, 죽음, 경험치, 겨눔 풀림',s.kills.length===1&&k['가: HP0, 죽음, 경험치, 겨눔 풀림']==='54, 54, 56, 55'&&k['나: HP0, 죽음, 경험치, 겨눔 풀림']==='64, 64, 65, -',k);
  /* 쓰러짐 */room.tickN=100;V.hurt(12);V.hurt(8);h.dead=true;room.log('down',{u:'a'});const d=now();R.take('a',base({hc:[[d-300,8,0],[d+90,0,1]]}));let F=R.state().falls[0][1];T('쓰러짐: 서버의 차례와 화면이 맞음',F.맞음===true&&/피해 20→8 @100, 피해 8→0 @100/.test(F['서버 HP (까닭 앞→뒤 @틱)'])&&F['쓰러질 때 화면 HP']===0,F);
  R.take('a',base({hc:[[d+400,5,1]]}));F=R.state().falls[0][1];T('쓰러진 뒤 HP가 되살아 보이면 다름으로 적음',F.맞음===false&&F['쓰러진 뒤 HP가 바뀜']===1,F);
  /* 접속 전 멈춤과 마을 복귀 */const n=now();R.take('b',base({at:n-6000,up:n-3000,fr:[[n-5500,900],[n-2000,120]]}));R.note('b','do',{op:'town'});room.log('up',{u:'b'});const L=R.state().stalls.find(x=>x.n==='나').L,q=x=>L.find(o=>o.구간.startsWith(x));T('접속하기 전의 멈춤도 셈',q('화면 열기부터')['가장 긴 장면(ms)']===900&&q('첫 진입')['가장 긴 장면(ms)']===120,L);T('마을 복귀는 자동과 단추를 나눔',!!q('쓰러진 뒤 마을 복귀')&&!!q('단추로 마을 이동'));
  {const m=base({eid:'x1',end:1,hc:[[now(),3,0]]}),f=()=>R.report().휴대폰[1]['가장 길게 이어서(분)'],x=()=>fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(f=>f.startsWith('기록'))),'utf8');const h0=h2.V.hp;R.take('b',m);const a=f();R.take('b',m);T('새로고침 직전의 기록이 두 번 와도 한 번만 셈',f()===a)}
  {const t=now();h.V.hp=50;for(let i=0;i<80;i++)room.tick();const c=()=>{const p=R.state().phones[0];return[p['HP 다름'],p['HP가 멈춤 뒤 늦게 보임']]},x=c();R.take('a',base({now:t,v:[[t,9,5]],fr:[[t-900,800]]}));const y=c();R.take('a',base({now:t+5000,v:[[t+5000,9,5]]}));const z=c();T('화면이 멈췄다 풀린 때의 늦은 HP와 정말 다른 HP를 나눔',y[0]===x[0]&&y[1]===x[1]+1&&z[0]===x[0]+1&&z[1]===y[1],[x,y,z])}
  const pr=rd('lan/probe.js');T('닫기 직전에 남은 기록을 보냄',/pagehide/.test(pr)&&/sendBeacon/.test(pr))}
console.log(`${ok}/${ok+bad} 통과`);process.exit(bad?1:0);
