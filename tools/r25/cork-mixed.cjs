/* R24 69f8db9 · 좁은 길 예외와 충돌 검사. Node.js 24
   node check-cork-mixed.cjs /path/to/sonmat-online/world 3
   신뢰하는 로컬 사본에서만 실행. 파일 쓰기·네트워크 없음.
   실제 소스의 일부 함수를 분리해 호출한다. 지형·시야·상대 위치는 시험 입력이다.
   브라우저 전체 사냥이나 실서버 기록이 아니다. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.argv[2]||'.',orca=Number(process.argv[3]??3);
const source=file=>fs.readFileSync(path.join(root,file),'utf8');
const game=source('../index.html').replaceAll('\r\n','\n');
const lines=game.split('\n');
const line=prefix=>{const s=lines.find(t=>t.startsWith(prefix));if(!s)throw Error('Missing '+prefix);return s};
const part=(from,to)=>{const a=game.indexOf(from),b=game.indexOf(to,a);if(a<0||b<=a)throw Error('Missing '+from);return game.slice(a,b)};
const init=[
  part('const MT={','/* a random free tile that passes the test'),
  line('const MAXLV='),line('const xpNeed='),line('for(const k in MT){const t=MT[k];if(t.spd)').split('MT.orcl.xp')[0],
  line('const WSC=3,HW='),line('const MELEE_STOP='),line('const BAL_RANGE='),line('const meleeF='),
  line('function mobSD('),line('let heroOn=true,HDIR='),line('const nightUD='),
  part('function move(e,dx,dy,r,mob){','function zoneOf(x,y){'),
  part('function mobChase(m,dt,dp){','/* monster blows after'),
  'MOBSIZE(MT);window.stats=MT;',
  'window.adapter={HW,HH,dir:a=>(mobSD(a)+HDIR)%8,stop:(x,y)=>MELEE_STOP*meleeF({x:0,y:0},{x,y}),arm:(x,y)=>BAL_RANGE.melee*meleeF({x:0,y:0},{x,y}),bodyR:MOBR};'
].join('\n');
function setup(xs,enabled,bend=false) {
  const env=vm.createContext({console,performance,location:{search:'?space=e12'+(enabled?'':'&folkcork=0')},CROWD:{on:false},ORCA_DEFAULT:orca});
  env.window=env;
  for(const name of ['../mobsize.js','spacemeta.js','orca.js','flow24.js','space.js','../tools/r21/rig.js'])
    vm.runInContext(source(name),env,{filename:name});
  const S=env.SPACE;
  const folks=xs.map(dx=>({dx,dy:10,v:{h:10}})),P={x:18,y:10};
  // 앞쪽에서 넓어지고 장애물을 돌아가는 길. 왼쪽 구간의 중심 이동 폭 1.3칸.
  const free=(x,y)=>(!bend||x<=13) ? Math.abs(y-10)<=.65 : Math.abs(y-10)<=2.5 && !(x>=15&&x<=16&&y<11.2);
  env.P=P;env.free=env.__fr=env.__so=free;
  vm.runInContext(init,env);
  const G={...env.adapter,P,free,los:()=>!bend,folk:()=>folks,speed:m=>m.t.spd,layer:()=>0,seen:()=>true,
    target:()=>null,height:m=>m.t.h,chase:env.mobChase,move:(m,x,y)=>env.move(m,x,y,.3,true)};
  S.init(G);
  const mob=(x,type='orc')=>{
    const t=env.stats[type];
    return {type,x,y:10,hx:x,hy:10,ph:0,t,hp:t.hp,st:'chase',cd:.5,ak:0,am:0,face:1,lay:0,dead:false};
  };
  return {S,G,folks,mob,M:env.METERX()};
}
const round=x=>+x.toFixed(6);
function approach(type,enabled,hz,control=false) {
  const dt=1/hz;
  const {S,G,folks,M,mob}=setup([12.7],enabled,true);
  const a=mob(10,type),b=mob(10);
  const shape=S.shape(a); const span=(.91*S.need(a,b)+shape.c)/Math.hypot(G.HW,G.HH*S.K.yk);
  b.x=b.hx=10+span;
  // 오크는 제자리에 둔다. 늑대 또는 전갈이 원본 배회 코드로 거리비 1.01에서 0.91까지 접근한다.
  a.st=b.st='idle';a._afa=0;const remote=folks.pop();
  const lead=.1*S.need(a,b)/Math.hypot(G.HW,G.HH*S.K.yk),steps=Math.ceil(lead/(dt*a.t.spd));
  a.x=a.hx=10-lead;
  for(let i=0;i<steps;i++){
    S.begin([a,b],dt);
    S.move(a,lead/steps,0,'roam');
    S.end(dt);
  }
  // 원격 캐릭터가 처음 관측되는 프레임에 늑대 또는 전갈이 추격을 시작한다고 가정한다.
  folks.push(remote);a.st='chase';const oldFlag=a._sp.fx;
  S.begin([a,b],dt);
  M([a,b],dt);
  const before=S.sep(a,b)/S.need(a,b),oldx=a.x,oldy=a.y,fx=a._sp.fx;
  if(Math.abs(before-.91)>1e-5)throw Error('Initial distance ratio changed');
  // Diagnostic control on the test object's flag only. Do not use in the game.
  if(control){
    if(S.stat.fix!==0||oldFlag)throw Error('Unexpected actual rescue');
    a._sp.fx=oldFlag;
  }
  let chased=false;
  const old=G.chase;
  G.chase=(m,dt)=>{chased=true;return old(m,dt)};
  S.go(a,dt);
  S.end(dt);
  M([a,b],dt);
  return {type,hz,enabled,control,spd:round(a.t.spd),h:a.t.h,hp:a.t.hp,bodyR:round(G.bodyR(a)),
    chased,fx,fixEvents:S.stat.fix,remoteStillSolid:!!folks[0]._sb._sp.in,before:round(before),
    after:round(S.sep(a,b)/S.need(a,b)),dx:round(a.x-oldx),dy:round(a.y-oldy),meter:M.Z};
}
const runs=[];
for(const type of ['gwolf','scorp'])for(const hz of [20,30,60,22,37,100])for(const [enabled,control] of [[false,false],[true,false],[true,true]])runs.push(approach(type,enabled,hz,control));
console.log(JSON.stringify({orca,runs},null,2));
