/* 게임을 실제로 켜서 사냥터 한 곳(오크 벌판)의 지형과 몬스터 표를 region.json으로 뽑는다. 게임의 몬스터 수치나 지형이 바뀌면 다시 실행한다.
   node gameserver/build_region.js */
'use strict';
const fs=require('fs'),path=require('path'),{open}=require('./testgame.js');
(async()=>{const g=await open({});const r=await g.ev(()=>{setLayer(0);const B=mobs.find(m=>!m.pk&&m.type=='orcl'),w=128,h=128,x0=Math.floor(B.hx)-64,y0=Math.floor(B.hy)-64;let grid='';
  for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){const o=O[id(x,y)],tree=o==1||o==20||o==23||o==35;grid+=((tree?8:solid(x+.5,y+.5)?1:0)|(sightBlock(x+.5,y+.5)?2:0)|(town(x+.5,y+.5)?4:0)).toString(16)}
  const cx=B.hx-6,cy=B.hy-8,L=[],types={};const T=k=>{if(types[k])return;const t=MT[k];if(t.boss)OPTDROP.boss(t);
      types[k]={name:t.name,lv:t.lv,hp:t.hp,atk:t.atk,def:t.def||0,xp:t.xp,gold:t.gold,spd:t.spd,cd:t.cd,pot:t.pot,resp:t.resp*(t.boss?1:RESPF),ranged:t.ranged||0,boss:!!t.boss,bolt:!!t.bolt,fire:!!t.fire,mr:mobMR(t),r:window.MOBR?+MOBR({t,type:k}).toFixed(4):0,
        sk:mobNoSk({t})?[]:MSK[k]||[],minion:t.boss?MINION[k]:undefined,loot:t.loot?t.loot.filter(([k])=>OPTDROP.ok(t,k)):undefined};if(types[k].minion)T(types[k].minion)};
  mobs.forEach((m,i)=>{if(m.pk||m.t.guard||Math.hypot(m.hx-cx,m.hy-cy)>32)return;T(m.type);L.push([i,m.type,m.hx,m.hy])});
  const IS=ITEMS;let st=null;for(let rr=4;rr<9&&!st;rr++)for(let a=0;a<24&&!st;a++){const x=436+Math.cos(a)*rr,y=272+Math.sin(a)*rr;if(free(x,y,.6,true))st=[+x.toFixed(2),+y.toFixed(2)]}
  return{start:st,maxLv:MAXLV,xpn:XPN,cons:Object.keys(CONS),ver:'',box:{x0,y0,w,h},cx,cy,HW,HH,FMAX:MELEE_FMAX,grid,types,mobs:L}});
  r.ver='b'+fs.readFileSync(path.join(__dirname,'../version.txt'),'utf8').trim();
  fs.writeFileSync(path.join(__dirname,'region.json'),JSON.stringify(r));console.log(r.ver,'몬스터',r.mobs.length,Object.keys(r.types).join(),JSON.stringify(r.types.orcl).slice(0,900));await g.close();process.exit(0)})();
