/* 세계지도 시험판: 지역 정보 한 표 (게임과 서버가 같이 읽음). 기본 꺼짐, 승인 전 시험용.
   map: 지도 번호. 저장에는 지도 번호와 좌표를 함께 적고, 번호가 없는 예전 저장은 world 로 읽음
   open: 열 수 있는 최고 레벨 상한 단계(39 출시, 50 업데이트)에서 열리는지 */
(function(root,f){if(typeof module=='object'&&module.exports)module.exports=f();else root.REGIONS=f()})(typeof self!='undefined'?self:this,function(){'use strict';
const MAPS={world:{lay:0,n:660},sol_dungeon:{lay:3,exit:'sol_island'},dark_dungeon:{lay:1,exit:'spider_south'},brave_tower:{lay:2,exit:'brave_plain'},frost_dungeon:{lay:4,exit:'frost_kingdom'}};
const TOWNS={sol:{n:'솔빛 마을',region:'sol_island'},dawn:{n:'여명의 마을',region:'dawn_field'},baram:{n:'바람항',region:'orc_field'},redsand:{n:'붉은모래 마을',region:'desert'},ember:{n:'잿불 마을',region:'fire_island'},frost:{n:'서리성 마을',region:'frost_kingdom'}};
/* back: 귀환과 부활이 함께 쓰는 마을. 'near' 는 본토 세 마을 가운데 가장 가까운 곳 */
const REG={sol_island:{n:'솔빛 섬',map:'world',lv:[1,10],from:39,back:'sol'},dawn_field:{n:'여명의 들',map:'world',lv:[6,11],from:39,back:'near'},wolf_highland:{n:'늑대 고원',map:'world',lv:[7,11],from:39,back:'near'},
  spider_forest:{n:'거미 숲',map:'world',lv:[9,15],from:39,back:'near'},spider_south:{n:'거미 숲 남쪽',map:'world',lv:[7,10],from:39,back:'near'},orc_field:{n:'오크 벌판',map:'world',lv:[8,14],from:39,back:'near'},
  rough:{n:'거친 땅',map:'world',lv:[19,26],from:39,back:'near'},desert:{n:'불모의 사막',map:'world',lv:[21,25],from:39,back:'near'},brave_plain:{n:'용기의 평원',map:'world',lv:[8,39],from:39,back:'near'},
  fire_island:{n:'화염의 섬',map:'world',lv:[19,27],from:39,back:'ember'},frost_kingdom:{n:'서리 왕국',map:'world',lv:[40,47],from:50,back:'frost'}};
const PORTALS={sol_ship:{a:'sol_island',b:'dawn_field',fare:30},fire_ferry:{a:'orc_field',b:'fire_island',fare:300},frost_air:{a:'dawn_field',b:'frost_kingdom',fare:700}};
const mapOf=lay=>Object.keys(MAPS).find(k=>MAPS[k].lay==lay)||'world';
const isOpen=(region,cap)=>!!REG[region]&&cap>=REG[region].from;
/* 저장된 자리 읽기: 모르는 지도 번호나 잘못된 좌표는 null (부르는 쪽이 안전한 마을로 보냄) */
function readPos(p){if(!p||!isFinite(p.x)||!isFinite(p.y))return null;const map=p.map==null?'world':p.map;return MAPS[map]?{map,x:+p.x,y:+p.y}:null}
/* 서버와 게임이 함께 쓰는 입장 검사: 닫힌 지역이면 가까운 열린 마을을 돌려줌 */
function admit(region,cap){if(isOpen(region,cap))return{ok:true};return{ok:false,to:'dawn'}}
return{MAPS,TOWNS,REG,PORTALS,mapOf,isOpen,readPos,admit}});
