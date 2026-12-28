'use strict';
/* 성장 시험값 (2026-12-25 세계지도 4차 검수에서 시험만 승인. 기본 꺼짐, node server.js --grow5 로 켠다).
   숫자는 world/growth5.js 한 곳에만 있다: 필요 경험치, 몬스터 경험치, 쓰러졌을 때 잃는 비율. 끄면 게임의 지금 숫자 그대로다.
   프로세스 전체에 한 번에 적용된다. 지금 숫자로 키우던 캐릭터가 있는 저장소에는 쓰지 않는다 (필요 경험치가 달라진다) */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),T=require('./gen/char');
const N0=T.XPN.slice();let G=null;
const X=module.exports={on:false,
  turn(v){if(v&&!G){const w={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../world/growth5.js'),'utf8'),{window:w});G=w.GROW5}X.on=!!v;for(let i=0;i<N0.length;i++)T.XPN[i]=N0[i];if(v)G.apply(T.XPN)},
  /* 레벨 lv인 유저가 혼자 잡았을 때의 경험치. 파티에서는 받는 사람 각자의 레벨로 이 값을 구하고 자기 몫만큼만 받는다: 합은 파티원 가운데 혼자 잡아 가장 많이 받을 유저보다 커지지 않는다 */
  xp:(t,lv)=>X.on?G.xp(t,lv):T.GROW.xp(t,lv),
  loss:lv=>X.on?G.loss(lv):T.GROW.loss(lv),
  /* 화면에 알려 줄 표 */
  view:()=>X.on?{need:T.XPN,loss:T.XPN.map((_,l)=>G.loss(l))}:undefined};
