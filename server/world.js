'use strict';
/* 모두가 함께 쓰는 땅과 표. 게임에서 그대로 옮긴 server/gen/world.json.gz 를 읽는다 (만들기: tools/build_server_world.js).
   벽, 시야, 마을은 1/16칸까지 게임의 함수에 물어 적은 것이라 게임과 같다 */
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const D=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'gen/world.json.gz'))));
const N=D.N,id=(x,y)=>y*N+x;
const read=o=>{const g=new Uint16Array(N*N);let k=0;for(let i=0;i<o.g.length;i+=2){g.fill(o.g[i],k,k+o.g[i+1]);k+=o.g[i+1]}if(k!==N*N)throw new Error('땅 자료가 깨짐');
  const b=new Uint16Array(o.b.length*16);o.b.forEach((s,i)=>{for(let q=0;q<16;q++)b[i*16+q]=parseInt(s.substr(q*4,4),16)});return{g,b}};
const LAY=D.lays.map(l=>{const m=D.maps[l];return{solid:read(m.solid),sight:read(m.sight),hero:read(m.hero),mob:read(m.mob),cave:m.cave?read(m.cave).g:null,town:m.town?read(m.town):null,land:m.land?read(m.land).g:null}});
const at=(M,x,y,out)=>{const i=Math.floor(x),j=Math.floor(y);if(!(i>=0&&j>=0&&i<N&&j<N))return out;const v=M.g[j*N+i];return v<2?v===1:(M.b[(v-2)*16+Math.floor((y-j)*16)]>>Math.floor((x-i)*16)&1)===1};
const MT=D.MT,MSK=D.MSK,RG=D.RG,WIND=D.wind,BR=D.br;
for(const k in MT)Object.freeze(MT[k].gold);
const isle1=(x,y)=>{const r=D.isle[Math.floor(y)];return!!r&&r[Math.floor(x)]==='1'};
/* 한 층의 땅. 게임의 solid, town, sightBlock, free, los, tPass 와 같은 뜻 */
const floor=l=>{const L=LAY[l],solid=(x,y)=>at(L.solid,x,y,true),town=L.town?(x,y)=>at(L.town,x,y,false):()=>false,sightBlock=(x,y)=>at(L.sight,x,y,true),heroSolid=(x,y)=>at(L.hero,x,y,true);
  /* 유저(반지름 .26)와 몬스터(.3)의 몸이 설 수 있는 자리를 게임의 free()에 그대로 물어 적은 것 (둥근 나무, 난간, 상인의 몸까지).
     r이 .26보다 작은 유저(순간이동과 층 옮기기의 .2)는 그만큼 비켜선 자리 가운데 하나라도 되면 된다 */
  const free=(x,y,r,mob)=>{if(mob)return!at(L.mob,x,y,true);if(!heroSolid(x,y))return true;const d=.26-r;if(d<.02)return false;return!heroSolid(x-d,y)||!heroSolid(x+d,y)||!heroSolid(x,y-d)||!heroSolid(x,y+d)};
  const cave=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);return i<0||j<0||i>=N||j>=N||L.cave[j*N+i]===1},dk1Edge=L.cave?(x,y)=>cave(x-.5,y-.5)||cave(x+.5,y-.5)||cave(x-.5,y+.5)||cave(x+.5,y+.5):()=>false;
  const los=(ax,ay,bx,by)=>{const n=Math.ceil(Math.hypot(bx-ax,by-ay)/.18);for(let k=1;k<n;k++){const u=k/n;if(sightBlock(ax+(bx-ax)*u,ay+(by-ay)*u))return false}return true};
  const tPass=(i,j)=>i>0&&j>0&&i<N-1&&j<N-1&&!solid(i+.5,j+.5)&&!town(i+.5,j+.5);
  /* 랜덤이동주문서: 지금 있는 땅(던전은 그 층) 안의 아무 곳. 조건은 게임의 useTeleport와 같다 */
  const scroll=(x0,y0,R=Math.random)=>{const g=L.land,k0=g&&g[id(Math.floor(x0),Math.floor(y0))];if(!k0)return null;for(let k=0;k<20000;k++){const x=2+Math.floor(R()*(N-4))+.5,y=2+Math.floor(R()*(N-4))+.5;if(g[id(x|0,y|0)]!==k0||Math.hypot(x-x0,y-y0)<6||!free(x,y,.3,true))continue;
      if(l){if(!D.doors.some(d=>d.l===l&&Math.hypot(d.x-x,d.y-y)<2.5))return[x,y]}else{let o=0;for(const[a,b]of[[.8,0],[-.8,0],[0,.8],[0,-.8]])if(free(x+a,y+b,.3,true))o++;if(o>=3)return[x,y]}}return null};
  return{N,scroll,id,RG,MT,MSK,solid,town,sightBlock,heroSolid,free,los,tPass,dk1Edge,MOBR:m=>BR[m.type]||0,MARTH:D.MARTH,M3MUL:D.M3MUL,FX2W:(k,t)=>(WIND[k]||[]).includes(t)?1:0,isle1}};
module.exports={N,MT,MSK,RG,mobs:D.mobs,PROCW:D.PROCW,speed:D.speed,start:D.start,doors:D.doors,docks:D.docks,home:(x,y)=>D.isleE[Math.floor(y)]?.[Math.floor(x)]==='1',npcs:D.npcs||[],types:Object.keys(MT),floors:D.lays.map(floor)};
