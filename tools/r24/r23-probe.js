/* R23 world/flow.js 를 고치지 않고 두드려 보는 검사. R23=폴더 node r23-probe.js  (몬스터의 몸이나 지형은 없다. 예약 규칙만 본다) */
const path=require('path'),{FlowTraffic}=require(path.join(process.env.R23||'/tmp/w23','world/flow.js'));
const W=2,B=.6,say=(n,o)=>console.log(JSON.stringify({검사:n,...o}));
/* 1. 한쪽에서 계속 올 때 반대쪽이 기다리는 시간. 0.8초마다 한 마리, 지나는 데 2초 */
for(const span of[30,60,120,300]){const f=new FlowTraffic({maxWaitSeconds:8});let i=0,got=null,A=[];for(let t=0;t<span+20;t+=.1){if(t<span&&t>=i*.8){const id='a'+i++,r=f.request({id,corridorId:'c',direction:1,corridorWidth:W,bodyWidth:B,now:t});A.push({id,t:r.token,e:t,in:0})}
  for(const a of A){if(!a.t){const p=f.poll({corridorId:'c',id:a.id,now:t});if(p.token){a.t=p.token;a.e=t}else continue}if(!a.in){f.enter({corridorId:'c',id:a.id,token:a.t,now:t});a.in=1}if(t-a.e>=2&&!a.out){f.release({corridorId:'c',id:a.id,token:a.t,now:t});a.out=1}}A=A.filter(a=>!a.out);
  if(t>=1){const r=f.request({id:'z',corridorId:'c',direction:-1,corridorWidth:W,bodyWidth:B,now:t});if(r.token&&got==null)got=t-1}}say('한쪽이 '+span+'초 동안 계속 올 때 반대쪽 첫 허가까지(초). 설정은 최대 8초',{기다림:got&&+got.toFixed(1)})}
/* 2. 안에서 죽거나 사라졌는데 아무도 알려 주지 않을 때 */
{const f=new FlowTraffic();const a=f.request({id:'a',corridorId:'c',direction:1,corridorWidth:W,bodyWidth:B,now:0});f.enter({corridorId:'c',id:'a',token:a.token,now:.1});const r=f.request({id:'b',corridorId:'c',direction:-1,corridorWidth:W,bodyWidth:B,now:600});say('통로 안에서 사라진 몬스터, releaseEntity 없음, 600초 뒤',{반대쪽:r.status,안:f.snapshot('c',600).occupants.length})}
{const f=new FlowTraffic();const a=f.request({id:'a',corridorId:'c',direction:1,corridorWidth:W,bodyWidth:B,now:0});f.enter({corridorId:'c',id:'a',token:a.token,now:.1});f.releaseEntity('a',.2);const r=f.request({id:'b',corridorId:'c',direction:-1,corridorWidth:W,bodyWidth:B,now:.3});say('같은 때 releaseEntity 를 부르면',{반대쪽:r.status})}
/* 3. 줄에 섰다가 사라진 몬스터가 나중에 허가를 받는가 */
{const f=new FlowTraffic();const a=f.request({id:'a',corridorId:'c',direction:1,corridorWidth:W,bodyWidth:B,now:0});f.request({id:'gone',corridorId:'c',direction:-1,corridorWidth:W,bodyWidth:B,now:.1});f.enter({corridorId:'c',id:'a',token:a.token,now:.2});f.release({corridorId:'c',id:'a',token:a.token,now:60});const s=f.snapshot('c',60),r=f.request({id:'b',corridorId:'c',direction:1,corridorWidth:W,bodyWidth:B,now:60.1});say('줄에서 사라진 몬스터가 60초 뒤 허가를 받음',{안:s.occupants.map(o=>o.id),다른쪽:r.status,풀리는때:'다시 3초 뒤'})}
/* 4. 아직 들어가지 않은 몬스터가 돌아설 때 */
{const f=new FlowTraffic();f.request({id:'a',corridorId:'c',direction:1,corridorWidth:W,bodyWidth:B,now:0});f.request({id:'b',corridorId:'c',direction:1,corridorWidth:W,bodyWidth:B,now:.1});const r=f.request({id:'b',corridorId:'c',direction:-1,corridorWidth:W,bodyWidth:B,now:.2});say('허가를 받고 들어가기 전에 돌아선 몬스터',{답:r.status,저장된방향:f.corridors.get('c').occupants.get('b')?.direction})}
/* 5. 한 번에 몇 마리까지 */
{const f=new FlowTraffic();for(let i=0;i<40;i++)f.request({id:i,corridorId:'c',direction:1,corridorWidth:W,bodyWidth:B,now:0});say('같은 방향 40마리가 한꺼번에 청함',{허가:f.snapshot('c',0).occupants.length})}
/* 6. 빈 통로로 돌아온 뒤 남는 것 */
{const f=new FlowTraffic();for(let i=0;i<500;i++){const r=f.request({id:i,corridorId:'c'+i,direction:1,corridorWidth:W,bodyWidth:B,now:i});f.releaseEntity(i,i)}say('500개 통로를 한 번씩 쓴 뒤 남은 빈 통로 기록',{개수:f.corridors.size})}
