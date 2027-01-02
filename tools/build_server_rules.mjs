/* 몬스터 공유 서버(server/)가 쓸 게임 규칙을 index.html에서 글자 그대로 옮겨 server/gen/game.js를 만든다.
   몬스터의 배회, 추격, 공격, 특수 공격, 명중, 피해, 처치, 드롭 식이 게임과 하나가 되도록 손으로 다시 쓰지 않는다.
   node tools/build_server_rules.mjs          만들기
   node tools/build_server_rules.mjs --check  게임과 같은지만 확인 (server의 npm test가 씀) */
import {readFileSync,writeFileSync} from 'node:fs';
const R=new URL('../',import.meta.url),t=readFileSync(new URL('index.html',R),'utf8'),OUT=new URL('server/gen/game.js',R);
const one=a=>{const i=t.indexOf(a);if(i<0||t.indexOf(a,i+1)>=0)throw new Error((i<0?'게임에서 찾지 못함: ':'여러 개 있음: ')+a);return i};
const cut=(a,b,inc)=>{const i=one(a),j=t.indexOf(b,i+a.length);if(j<0)throw new Error('끝을 찾지 못함: '+a);return t.slice(i,inc?j+b.length:j)};
const line=a=>cut('\n'+a,'\n').slice(1).trimEnd();
const swap=(s,a,b)=>{if(s.split(a).length!==2)throw new Error('바꿀 곳이 하나가 아님: '+a);return s.replace(a,()=>b)};
/* 처치: 보상 판정까지만 쓴다. 레벨 올리기와 저장은 유저의 기기가 상을 받을 때 한다 */
let kill=cut('const RESPF=.5;function kill(m){','  const lvB=P.lv;lvCheck();')+'}';
kill=swap(kill,'const gx=GROW.xp(m.t,P.lv),px0=P.xp;P.xp=xpGain(gx);const pxg=P.lv<LVCAP?gx:P.xp-px0;if(window.SK40)SK40.kill(m);','E.xp(m);const pxg=0;');
let hit=cut('function hit(m,mult,sp,dk){','weaponProc(m,dmg);\n  if(m.hp<=0)kill(m)\n}',true);
/* 게임이 서버의 결과를 받는 자리들(SV)은 서버에는 없다 */
hit=swap(hit,"/* 몬스터 공유 서버 (world/shared.js): 결과는 서버가 정하고 SV로 돌아온다 */const SV=m.net?SHARED.ask(m,mult,sp,dk):null;if(m.net&&!SV)return;",'');hit=swap(hit,'if(SV?SV.w:!(sp','if(!(sp');hit=swap(hit,'if(window.KN5&&!sp&&!SV)','if(window.KN5&&!sp)');hit=swap(hit,'if(SV){dmg=0;crit=SV.c}','');hit=swap(hit,'if(SV)return;weaponProc','weaponProc');/* 무기 특성 (server/trait.js, 기본 꺼짐): 서버에만 있는 자리 */hit=swap(hit,'if(nightUD(m))dmg=Math.round(dmg*UDN.def);dmg=Math.max(1,dmg);','if(nightUD(m))dmg=Math.round(dmg*UDN.def);dmg=Math.max(1,dmg);if(P.traitHit)dmg=P.traitHit(dmg,m.t);');
const loop=cut('  const PLAY=DLAY,CW=window.SPACE&&SPACE.on','  // drops\n');
/* 화면 쪽 hurt()의 앞부분과 같은 식인지 확인만 한다 */
one("let dmg=mobBlow(m,k,mag);if(mag)dmg=Math.max(1,Math.round(dmg*(1-MOBMISS.mcut(mrP()))));");one('&&!sure&&k===1&&!mag&&MOBMISS.roll(m)');one("get('acmiss')||'b'");one("get('mrk')||40");
/* 우두머리 전용 장비 (world/bossmark.js): 어느 것이 몇 %로. 증표는 나누는 규칙이 정해지면 */
const bm=readFileSync(new URL('world/bossmark.js',R),'utf8'),BM=Function('const '+bm.slice(bm.indexOf('T={orcl:'),bm.indexOf(';',bm.indexOf('RATE=.')))+';return{T,RATE}')();one('if(window.BOSSMARK)BOSSMARK.kill(m);');
const boss=`/* 자동으로 만든 파일. 고치지 마세요: node tools/build_server_rules.mjs (게임의 보스 시간표 그대로) */
'use strict';
module.exports=MT=>{
${line('function hash(i,j){')}
${t.slice(one('function hash(i,j){')).split('\n')[0].endsWith('}')?'':t.slice(one('function hash(i,j){')).split('\n')[1]}
const B8=8*3600e3,BRND=B8/5,BIDLE=30*60e3,bNow=()=>Date.now()+9*3600e3,bWin=t=>Math.floor(t/B8);
${line('const BTY=')}
${line('const bMix=')}
${cut('let bPlR=null,bPl=null;','/* the latest appearance')}${line('const bLast=')}
return{bNow,bWin,bLast,BIDLE}};
`;
/* 새 캐릭터가 처음 가진 것: P와 INV의 첫 값, 저장본이 없을 때의 금화 */
one("else P.gold=30}catch(e){P.gold=30}");const p0=line('const P={nm:'),n0=k=>+(p0.match(new RegExp('[,{]'+k+':(\\d+)'))||[0,NaN])[1],born={gold:30,cons:{hp0:n0('pot0'),mp:n0('mpot'),tp:n0('tp'),ret:n0('ret')},eq:Object.fromEntries([...line('const INV={bag:[]').matchAll(/(\w+):'(\w+)'/g)].map(m=>[m[1],m[2]]))};if(Object.values(born.cons).some(v=>!(v>=0))||!born.eq.w)throw new Error('BORN');
/* 상점과 강화: 값과 파는 목록. 식이 바뀌면 여기서 멈춘다 */
/* 여객선 뱃삯과 솔빛 섬 졸업 선물 */const FARE=+t.slice(one('const fare='),one('const fare=')+20).match(/=(\d+)/)[1],gr=t.slice(one('function gradArrive()'),one('function gradArrive()')+1600).match(/P\.pot\+=(\d+);P\.ret=\(P\.ret\|\|0\)\+(\d+);P\.gold\+=(\d+)/),GRAD={cons:{hp:+gr[1],ret:+gr[2]},gold:+gr[3]};
const cprice={};{const b=t.slice(one('const CONS={hp0:'),t.indexOf("SV.aticket=",one('const CONS={hp0:')));for(const m of b.matchAll(/(?:^|\n)\s*(?:const CONS=\{)?(\w+):\{name:'[^']*',price:(\d+)/g))cprice[m[1]]=+m[2];if(Object.keys(cprice).length!==22)throw new Error('CONS '+Object.keys(cprice).length)}
const noshop=[...t.slice(one("if(cat=='cons'){for(const[k,c]of Object.entries(CONS))if("),t.indexOf(')h+=',one("if(cat=='cons'){for(const[k,c]of Object.entries(CONS))if("))).matchAll(/k!='(\w+)'/g)].map(m=>m[1]).concat([...line('const CONS_HOLD=').matchAll(/'(\w+)'/g)].map(m=>m[1]));const storeMax=+t.slice(one('const STORE_MAX='),one('const STORE_MAX=')+30).match(/=(\d+)/)[1];
one("const sellPrice=k=>{const it=IT(k);return Math.max(5,Math.floor((it.price||0)*.4))+enhK(k)*25};");one("maxE=k=>(opChar()?ENH_CAP_OP:ENH_CAP)[enhType(k)]??0,");one("function shopCanBuy(k,kind){const it=ITEMS[k];return !!(it&&it.price>0&&!SHOP_HOLD.has(k)&&(!(shopStarter&&(kind=='armor'||kind=='weapon'))||STARTER.has(k))&&(SHOPCAT[kind]||[]).some(([cat])=>cat!='cons'&&shopMatch(it,cat)))}");one("const steps=bl?1+Math.floor(R()*3):1;");
const chr=`/* 자동으로 만든 파일. 고치지 마세요: node tools/build_server_rules.mjs (게임의 경험치 표, 전직, 자동 스킬, 스킬북 표 그대로) */
'use strict';
${line('const MAXLV=49')}
${cut('const XP_SAVE=XPN.slice(),GROW={',':.1};',true)}
${line('const LVCAP=39').match(/^const LVCAP=\d+/)[0]};
${line('for(const L in GROW.NEED)')}
const BOSSGEAR=${JSON.stringify(Object.fromEntries(Object.entries(BM.T).map(([k,v])=>[k,v.own])))},BOSSGEAR_RATE=${BM.RATE},MARK_NEED=${JSON.stringify(Object.fromEntries(Object.entries(BM.T).map(([k,v])=>[k,v.need])))};
${line('const BAG_MAX=')}
${cut('const AUTO={',']]};',true)}
${cut('const BOOK={','}};',true)}
${line('const STARTER=new Set(')}
${line('const ENH_RATE=')}
${line('const ENH_CAP=').match(/^const ENH_CAP=\{[^}]*\}/)[0]};
${line('const WEPCAT=[')}
${line('const SHOPCAT={')}
/* 상점에 놓이는 물건인가. 게임 renderShop의 조건 그대로 */
${cut('const SHOP_HOLD=new Set([','\n]);',true)}
${line('const shopMatch=')}
const stocked=(k,it,cat,few)=>it.price>0&&!SHOP_HOLD.has(k)&&(!few||STARTER.has(k))&&shopMatch(it,cat);
const FARE=${FARE},GRAD=${JSON.stringify(GRAD)};
const CPRICE=${JSON.stringify(cprice)},NOSHOP=${JSON.stringify(noshop)},STORE_MAX=${storeMax};
const START_W={knight:null,elf:'bw_hunt',mage:'st_oak'};
/* 새 캐릭터: 처음 가진 것과 이름 규칙 */
const BORN=${JSON.stringify(born)};
${line('function cleanName(v){')}
${line('const BADW=')}
${line('const badName=').replace("||!!(window.CHATF&&CHATF.has(v))",'')}
module.exports={GROW,LVCAP,ENH_CAP,BOSSGEAR,BOSSGEAR_RATE,MARK_NEED,FARE,GRAD,BORN,cleanName,badName,MAXLV,XPN,BAG_MAX,AUTO,BOOK,START_W,STARTER,ENH_RATE,SHOPCAT,CPRICE,NOSHOP,STORE_MAX,stocked};
`;
one("elf:{w:'bw_hunt',txt:");one("mage:{w:'st_oak',txt:");one("const xpNeed=L=>XPN[Math.min(MAXLV,L)]");
one('B8=8*3600e3,BRND=B8/5,BIDLE=30*60e3;');one('const bNow=()=>Date.now()+9*3600e3,bWin=t=>Math.floor(t/B8)');
const js=`/* 자동으로 만든 파일. 고치지 마세요: node tools/build_server_rules.mjs (게임 index.html의 전투 규칙 그대로) */
'use strict';
/* W: 모두가 함께 쓰는 땅과 표 (server/world.js), E: 이 유저 한 명의 것 (server/room.js) */
module.exports=function(W,E){
const {N,id,RG,MT,MSK,solid,town,sightBlock,free,los,tPass,MOBR,MARTH,M3MUL,FX2W,isle1,dk1Edge}=W,{P,INV,R,stat}=E;
const {maxHp,defP,atkBonus,spellBonus,wDice,wKind,atkCdP,CL,mrP,hitChance,enhK,procKind,procChance,ITEMS,PROCW}=stat;
const Math=E.Math,Date=E.Date;
const HW=32,HH=16,HDIR=0,started=true,LQ=9,HUSH={push(){},splice(){},length:0};
const parts=HUSH,TELE=E.tele,eproj=E.eproj,skfx=HUSH,hitFx=HUSH,GUSTS=E.gusts,FIRES=E.fires,drops=E.drops;
const window={MOBR,FX2:{wind:FX2W,splash(){}/* 그림 */},SK40:{slow:m=>m.slowU>time?.7:1},DAYNIGHT:E.day},SK40=window.SK40,FX2=window.FX2,DAYNIGHT=E.day;
const SND=E.snd,CONS={},fmtN=v=>v,IT=k=>ITEMS[k],float=()=>{},ring=()=>{},toast=()=>{},gearFell=()=>{},log=()=>{},wallPuff=()=>{},blockedMsg=()=>{E.blocked()},guardAI=()=>{},mobH=()=>0,bossKilled=E.bossKilled,addBuff=E.addBuff,iso=()=>[0,0],knBash=()=>false,backSpot=()=>null;
let DLAY=0,time=0,mobs=[],shake=0,target=null,safe=false,SPACE=null;const setTarget=m=>{target=m};
const hurt=E.hurt,whiff=E.whiff,KN5=window.KN5=E.kn5,kn5E=E.kn5E,BOSSMARK=window.BOSSMARK={kill:m=>E.bossGear(m,it=>drops.push({x:m.x+(R()-.5)*1.4,y:m.y+(R()-.5)*1.4,k:'item',it,n:1,t:0}))};
${line('const CONS_HOLD=')}
/* 유저 몸은 엔진(SPACE.hero)을 거쳐야만 움직인다. 몬스터 걸음은 게임과 같다 */
const move=(e,dx,dy,r,mob)=>{if(!mob){if(SPACE.raw)E.hwalk(dx,dy);else SPACE.hero(dx,dy,r,SPACE.own||0);return}if(free(e.x+dx,e.y,r,true))e.x+=dx;if(free(e.x,e.y+dy,r,true))e.y+=dy};
${line('const MELEE_STOP=')}
${line('const BAL_RANGE=')}
${line('const meleeF=')}
${line('const dist=')}
${line('const calm=')}
${line('function mobSD(')}
${line('const BAL_MR=')}
${line('const mrCut=')}
${line('const MHX=')}
/* 몬스터 기본 공격의 빗나감과 마법 피해 줄이기: 게임의 MOBMISS에서 식만 */
const MOBMISS=(()=>{const ${cut('T={a:[.02,','};',true)}const q='b',M={mrk:40,${cut('mcut(v){return M.mrk?','mrCut(v)}',true)},
${line('  pct(lv,boss){const[b,k,cap]')}
roll(m){return!!(m&&m.t)&&!m.t.guard&&R()<M.pct(Math.max(1,m.t.lv|0),m.t.boss)},show(){E.missed()}};return M})();
${line('const UNDEAD=')}
${line('const nightUD=')}
${cut('function mobBlow(m,k,mag){','return Math.max(1,Math.round(raw-cut))}',true)}
${cut('function mobMR(t){',':0}',true)}
${cut('const MSK_LV=20,mobNoSk=','const TELE=')}
${line('function skRange(')}
${line('function knock(')}
${cut('function mobSkill(m,dp,dt){','function drawTele(){')}
${cut('function gridPath(','/* a monster moved by something other')}
${line('const mobMv=')}
${cut('function unstick(m){','const MHX=').replace(/\/\* monster blows after[\s\S]*$/,'')}
${line('function stepEProj(dt){')}
${t.slice(one('function stepEProj(dt){')).split('\n')[1]}
${cut('const OPTDROP=(()=>{','})();',true)}
${cut('const ISLEDROP={gold','/* b365: ordinary monsters')}
${kill}
let procLock=false;
${cut('function weaponProc(m,dmg){','procLock=false}',true)}
${hit}
function loop(dt){
${loop}}
const stop=(o=>(x,y)=>{o[1].x=x;o[1].y=y;return MELEE_STOP*meleeF(o[0],o[1])})([{x:0,y:0},{x:0,y:0}]),arm=(o=>(x,y)=>{o[1].x=x;o[1].y=y;return BAL_RANGE.melee*meleeF(o[0],o[1])})([{x:0,y:0},{x:0,y:0}]);
return{MOBMISS,loop,stepEProj,hit,kill,mobBlow,mobMR,mobMv,move,dist,calm,meleeF,mrCut,mrResist,
  set:(o)=>{if(o.lay!=null)DLAY=o.lay;if(o.time!=null)time=o.time;if(o.mobs)mobs=o.mobs;if(o.safe!=null)safe=o.safe},get mobs(){return mobs},
  use(S,x){SPACE=window.SPACE=S;S.init(Object.assign({P,chase:mobChase,target:()=>null,HW,HH,arm,stop,free:(x,y)=>free(x,y,.3,true),los,move:(m,dx,dy)=>move(m,dx,dy,.3,true),iso,ZM:()=>1,layer:()=>DLAY,dir:a=>(mobSD(a)+HDIR)%8,speed:m=>m.t.spd*(m.enr?1.3:1)*(nightUD(m)?UDN.spd:1)*SK40.slow(m),bodyR:MOBR,height:m=>MARTH[m.type]||m.t.h*.8*1.12*(M3MUL[m.type]||1),hwalk:(dx,dy,r)=>{S.raw=1;try{move(P,dx,dy,r,false)}finally{S.raw=0}}},x))}}};
`;
/* 능력치 식 그대로. 자연 회복에 쓰는 gearSum 하나만 더 내보낸다 */
const st0=readFileSync(new URL('functions/duelstat.js',R),'utf8');if(st0.split('return{maxHp,maxMp,').length!==2)throw new Error('duelstat');const stat='/* 자동으로 만든 파일. 고치지 마세요: node tools/build_server_rules.mjs (functions/duelstat.js 그대로) */\n'+st0.replace('return{maxHp,maxMp,','return{gearSum,maxHp,maxMp,');
const FILES=[[OUT,js],[new URL('server/gen/stat.js',R),stat],[new URL('server/gen/boss.js',R),boss],[new URL('server/gen/char.js',R),chr]];
if(process.argv.includes('--check')){for(const[f,v]of FILES){let o='';try{o=readFileSync(f,'utf8')}catch(e){}if(o!==v){console.error('FAIL',f.pathname.split('/').pop(),'이(가) 게임과 다름: node tools/build_server_rules.mjs 를 실행하세요');process.exit(1)}}console.log('ok   서버의 전투 규칙, 보스 시간표, 성장 표가 게임과 같음')}
else for(const[f,v]of FILES){writeFileSync(f,v);console.log(f.pathname.split('/').pop(),v.length)}
