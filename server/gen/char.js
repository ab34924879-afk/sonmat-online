/* 자동으로 만든 파일. 고치지 마세요: node tools/build_server_rules.mjs (게임의 경험치 표, 전직, 자동 스킬, 스킬북 표 그대로) */
'use strict';
const MAXLV=49,XPTOP=50,XPN=[0];for(let L=1;L<=XPTOP;L++){if(L<5)XPN[L]=20*L*L+20*L;else XPN[L]=XPN[L-1]*(L==5?2:L<=10?2:L<=15?3:1.5)}XPN[5]=800;for(let L=6;L<=XPTOP;L++)XPN[L]=Math.round(XPN[L-1]*(L<=10?2:L<=15?3:1.5));
const BAG_MAX=30;
const AUTO={
  knight:[[10,'sk:guard'],[10,'sk:dawn'],[15,'sk:bash']],
  elf:[[10,'sk:aim'],[10,'sk:gale'],[15,'sk:evade'],[15,'sk:sight'],[20,'sk:edge']],
  mage:[[10,'sk:farrow'],[10,'sk:heal'],[15,'sk:frost'],[20,'sk:star'],[20,'sk:heal2']]};
const BOOK={
  'sk:whirl':{cls:'knight',lv:25,ml:23,p:1e-4,per:300,need:40},
  'sk:rain':{cls:'elf',lv:25,ml:23,p:1e-4,per:300,need:40},
  'sk:brain':{cls:'mage',lv:25,ml:23,p:1e-4,per:300,need:40},
  'sk:pull':{cls:'knight',lv:30,ml:28,p:1.2e-4,per:285,need:35},
  'sk:back':{cls:'elf',lv:30,ml:28,p:1.2e-4,per:285,need:35},
  'sk:thunder':{cls:'mage',lv:30,ml:28,p:1.2e-4,per:285,need:35},
  'sk:blink':{cls:'mage',lv:30,ml:28,p:1.2e-4,per:285,need:35},
  'up:whirl':{cls:'knight',lv:35,ml:33,p:1e-4,per:275,need:40,base:'sk:whirl',name:'여명 회전베기 확장',desc:'회전베기가 닿는 거리가 2칸에서 2.4칸으로 넓어져요.'},
  'up:rain':{cls:'elf',lv:35,ml:33,p:1e-4,per:275,need:40,base:'sk:rain',name:'화살비 확장',desc:'화살비가 떨어지는 반지름이 2.3칸에서 2.7칸으로 넓어져요.'},
  'up:brain':{cls:'mage',lv:35,ml:33,p:1e-4,per:275,need:40,base:'sk:brain',name:'벼락비 확장',desc:'벼락비가 떨어지는 반지름이 3.4칸에서 4칸으로 넓어져요.'}};
const START_W={knight:null,elf:'bw_hunt',mage:'st_oak'};
module.exports={MAXLV,XPN,BAG_MAX,AUTO,BOOK,START_W};
