/* 공간 점유 엔진 단위 시험. 실행: node tools/space_test.js   (브라우저 없이 world/spacemeta.js, world/space.js 만 읽는다) */
const fs=require('fs'),path=require('path'),vm=require('vm'),R=path.join(__dirname,'..');
function boot(q){const w={CROWD:{on:false,width:()=>30,pick:()=>null}};w.window=w;const c=vm.createContext(Object.assign(w,{location:{search:q},performance,Math,Map,console}));
  for(const f of['world/spacemeta.js','world/space.js'])vm.runInContext(fs.readFileSync(path.join(R,f),'utf8'),c,{filename:f});
  const P={x:100,y:100},wall=[],st={slow:1,layer:0,target:null};const S=c.SPACE;
  const free=(x,y)=>!wall.some(b=>x>b[0]&&x<b[1]&&y>b[2]&&y<b[3]);
  const g={P,HW:32,HH:16,free,los:(a,b,x,y)=>{for(let i=1;i<20;i++)if(!free(a+(x-a)*i/20,b+(y-b)*i/20))return false;return true},move:(m,dx,dy)=>{if(free(m.x+dx,m.y))m.x+=dx;if(free(m.x,m.y+dy))m.y+=dy},iso:(x,y)=>[(x-y)*32,(x+y)*16],ZM:()=>1,layer:()=>st.layer,
    dir:a=>{const u=Math.cos(a),v=Math.sin(a);return(Math.round(Math.atan2((u+v)/2,u-v)/(Math.PI/4))+16)%8},speed:m=>m.t.spd*st.slow,stop:(x,y)=>.5*(1+.9*Math.abs(Math.sin(2*Math.atan2(y,x)))),bodyR:()=>.2,swing:()=>1.1,height:()=>50,target:()=>st.target,
    chase:(m,dt)=>{const u=P.x-m.x,v=P.y-m.y,l=Math.hypot(u,v)||1,s=g.speed(m)*dt;g.move(m,u/l*s,v/l*s)}};S.init(g);S.K.cpu=1e9;
  let n=0;const mob=(type,x,y,t)=>({type,x:P.x+x,y:P.y+y,hx:P.x+x,hy:P.y+y,ph:n++,t:Object.assign({spd:1.4},t),st:'chase',cd:1,ak:0,face:1});
  const run=(L,sec,o={})=>{const dt=1/(o.fps||60);for(let f=0;f<sec/dt;f++){if(o.hero)o.hero(f*dt,dt);S.begin(L,dt);for(const m of L){if(m.dead||m.act||m.st!=='chase')continue;m.ak=Math.max(0,m.ak-dt*2);m.cd-=dt;const x=m.x,y=m.y,k=S.go(m,dt);m.went=Math.hypot(m.x-x,m.y-y);if(k===0&&m.cd<=0){m.cd=1.3;m.ak=1;m.hits=(m.hits||0)+1;if(!S.can(m))m.bad=(m.bad||0)+1}if(o.each)o.each(m,f*dt)}S.end(dt)}};
  return{S,P,wall,st,g,mob,run}}
const ring=(e,type,n,r)=>Array.from({length:n},(_,i)=>e.mob(type,Math.cos(i*2.4)*(r+i*.12),Math.sin(i*2.4)*(r+i*.12)));
const deep=(S,L)=>{let w=9;for(let i=0;i<L.length;i++)for(let j=0;j<i;j++)w=Math.min(w,S.sep(L[i],L[j])/S.need(L[i],L[j]));return w};
const vmMeta=()=>{const w={};w.window=w;vm.runInNewContext(fs.readFileSync(path.join(R,'world/spacemeta.js'),'utf8'),w);return w.SPACEMETA};
let bad=0,cnt=0;const T=(name,f)=>{cnt++;try{const r=f();if(r===true)console.log('통과  '+name);else{bad++;console.log('실패  '+name+' -> '+r)}}catch(e){bad++;console.log('오류  '+name+' '+e.stack.split('\n').slice(0,2))}};
T('주소에 표시가 없으면 꺼져 있다',()=>!boot('').S.on&&!boot('?crowd=1').S.on);
T('점유 폭은 그림에서 잰 몸 폭을 그대로 쓴다 (오크 30px)',()=>{const e=boot('?space=s');return e.S.foot(e.mob('orc',0,0))===30||e.S.foot(e.mob('orc',0,0))});
T('전갈, 늑대는 보는 방향으로 길다',()=>{const e=boot('?space=s'),a=e.S.shape(e.mob('scorp',0,0)),b=e.S.shape(e.mob('gwolf',0,0)),c=e.S.shape(e.mob('orc',0,0));return a.c>0&&b.c>a.c&&c.c===0});
T('S: 몸 반지름은 한 번만 뺀다. 모든 종류와 방향에서 지금 게임과 같은 거리',()=>{const e=boot('?space=s'),{S,P,g}=e;for(const k in vmMeta())for(let i=0;i<32;i++){const a=i*Math.PI/16,R=g.stop(Math.cos(a),Math.sin(a));for(const d of[-.004,.004]){const m=e.mob(k,Math.cos(a)*(R+.2+d),Math.sin(a)*(R+.2+d)),old=Math.hypot(m.x-P.x,m.y-P.y)-.2<=g.stop(m.x-P.x,m.y-P.y);if(S.can(m)!==old)return k+' '+i}}return true});
T('E: 중심 거리 1.4칸을 넘지 않는다 (지금 거리가 더 길면 지금 거리)',()=>{const e=boot('?space=e');for(const k in vmMeta())for(let i=0;i<32;i++){const a=i*Math.PI/16,m=e.mob(k,Math.cos(a),Math.sin(a)),r=e.S.reach(m),b=e.g.stop(m.x-e.P.x,m.y-e.P.y)+.2;if(r>Math.max(1.4,b)+1e-9||r<b-1e-9)return k+' '+r}return true});
T('E: 원거리 몬스터의 거리는 그대로',()=>{const s=boot('?space=s'),e=boot('?space=e');return Math.abs(s.S.reach(s.mob('orca',3,0,{ranged:5}))-e.S.reach(e.mob('orca',3,0,{ranged:5})))<1e-9});
for(const q of['s','e'])for(const[k,n]of[['orc',20],['scorp',30],['gwolf',10],['ogre',5]])T(`${q.toUpperCase()} ${k} ${n}마리: 다 멈춘 뒤 서로의 몸 안에 없다, 거리 밖 공격 없다`,()=>{const e=boot('?space='+q),L=ring(e,k,n,4);e.run(L,14);const d=deep(e.S,L.filter(m=>!m.went));return L.some(m=>m.bad)?'거리 밖 공격':!L.some(m=>m.hits)?'아무도 못 때림':d>=.895||d.toFixed(3)});
T('걷는 동안에도 남의 몸 안으로 더 들어가지 않는다',()=>{const e=boot('?space=e'),L=ring(e,'orc',20,4);let w=9;e.run(L,8,{each:()=>{},hero:()=>{}});for(let i=0;i<200;i++){e.run(L,1/60,{hero:()=>{e.P.x+=.04}});w=Math.min(w,deep(e.S,L))}return w>=.89||w.toFixed(3)});
T('자리에 도착해도 휘두르는 흔적이 남지 않는다 (ak를 만지지 않음)',()=>{const e=boot('?space=e'),L=ring(e,'orc',8,4);let p=0;e.run(L,6,{each:m=>{if(m.ak>0&&!m.hits)p++}});return p===0||p});
T('느려지면 걷는 속도도 그만큼 느리다',()=>{const f=k=>{const e=boot('?space=s'),m=e.mob('orc',8,0);e.st.slow=k;e.run([m],1.5);return 8-(m.x-e.P.x)};const a=f(1),b=f(.5);return Math.abs(b/a-.5)<.06||`${a} ${b}`});
T('한 자리를 둘이 맡지 않는다',()=>{const e=boot('?space=e'),L=ring(e,'orc',24,4);let w=9;e.run(L,8,{each:()=>{const R=L.filter(m=>m._sp&&m._sp.g&&!m._sp.h);for(let i=0;i<R.length;i++)for(let j=0;j<i;j++){const a=R[i]._sp.g,b=R[j]._sp.g;w=Math.min(w,e.S.gap(a[0],a[1],b[0],b[1])/30)}}});return w>=.999||w.toFixed(3)});
T('앞이 둘 쓰러지면 1초 안에 뒤가 그 자리를 맡고 5초 안에 걸어서 채운다',()=>{const e=boot('?space=e'),L=ring(e,'orc',16,3.5);e.run(L,12);const f=L.filter(m=>m._sp.h===1),h=f.length;for(const m of f.slice(0,2))m.dead=true;let a=null,b=null;for(let k=1;k<70;k++){e.run(L,.1);if(a==null&&L.some(m=>!m.dead&&!m._sp.h&&m._sp.g&&m._sp.k===1))a=k*.1;if(L.filter(m=>!m.dead&&m._sp.h===1).length>=h-1){b=k*.1;break}}console.log('      맡기까지',a,'초, 채우기까지',b,'초');return a!=null&&a<=1&&b!=null&&b<=5});
T('죽거나 층을 옮기면 맡은 자리를 돌려준다',()=>{const e=boot('?space=e'),L=ring(e,'orc',10,5);e.run(L,1);const m=L.find(m=>m._sp.g);m.dead=true;e.run(L,.1);if(m._sp.g||m._sp.h)return'죽음';e.st.layer=1;const n=L.find(m=>m._sp.g&&!m.dead);if(!n)return'맡은 이 없음';const g=n._sp.g;e.run(L,.2);return n._sp.lay===1||n._sp.g!==g||'층'});
T('다시 태어나면 목숨 번호가 오른다',()=>{const e=boot('?space=s'),m=e.mob('orc',2,0);e.run([m],1);const a=m._sp.life;m.dead=true;e.run([m],.1);m.dead=false;m.x+=5;e.S.put(m,'spawn');e.run([m],.1);return m._sp.life>a});
T('때리는 동안 발을 떼지 않는다',()=>{const e=boot('?space=e'),L=ring(e,'orc',12,3);let s=0;e.run(L,8,{each:m=>{if(m.ak>.3&&m.went>1e-9)s++},hero:t=>{if(t>4&&t<5)e.P.x+=.03}});return s===0||s});
T('돌진과 밀쳐짐은 남의 몸을 통과하지 않는다',()=>{const e=boot('?space=s'),a=e.mob('orc',4,0),b=e.mob('orc',2.6,0);b.st='idle';a.st='idle';e.run([a,b],.05);for(let i=0;i<20;i++)e.S.move(a,-.16,0,'charge');return a.x>b.x&&e.S.sep(a,b)>=e.S.need(a,b)*.89||(a.x-b.x)});
T('캐릭터 걸음은 막지 않고, 지나간 뒤 몬스터가 스스로 비킨다',()=>{const e=boot('?space=e'),L=ring(e,'orc',12,3);e.run(L,8);const x=e.P.x;e.run(L,.8,{hero:(t,dt)=>{e.P.x+=4*dt}});if(Math.abs(e.P.x-x-3.2)>.1)return'막힘';e.run(L,4);const n=L.filter(m=>e.S.gap(m.x,m.y,e.P.x,e.P.y)<18).length;return n===0||n+'마리가 캐릭터 안'});
T('벽을 넘지 않는다',()=>{const e=boot('?space=e');e.wall.push([99,101.5,98,98.5]);const L=ring(e,'orc',14,4);e.run(L,10);return L.every(m=>e.g.free(m.x,m.y))});
T('30, 60, 120프레임에서 때린 횟수가 비슷하다 (12% 안)',()=>{const f=fps=>{let n=0;for(const[k,c]of[['orc',10],['scorp',16],['orc',20]]){const e=boot('?space=e'),L=ring(e,k,c,4);e.run(L,20,{fps});n+=L.reduce((a,m)=>a+(m.hits||0),0)}return n};const a=f(30),b=f(60),c=f(120);console.log('      때린 횟수 30/60/120:',a,b,c);return Math.abs(a/b-1)<.12&&Math.abs(c/b-1)<.12});
T('끄면 흔적이 남지 않는다',()=>{const e=boot('?space=e'),L=ring(e,'orc',5,3);e.run(L,1);e.S.set('');return!e.S.on&&L.every(m=>!m._sp)});
console.log(`${cnt-bad}/${cnt} 통과`);process.exit(bad?1:0);
