/* node tools/r26/narrow35.js [끄는 주소]  : 좁은 통로(폭 1.3, 1.9, 2.4칸)에 궁수 둘이 일렬. 뒤 궁수의 시작 위치 60곳마다 40초 동안 쏜 수 (GPT의 R34 재검수 조건) */
const fs=require('fs'),path=require('path'),vm=require('vm'),R=path.join(__dirname,'../..');
function boot(q){const w={CROWD:{on:false,width:()=>30,pick:()=>null}};w.window=w;const c=vm.createContext(Object.assign(w,{location:{search:q+(process.env.SPACE_FLAGS||'')},performance,Math,Map,console}));
  if(process.env.SPACE_ORCA)w.ORCA_DEFAULT=+process.env.SPACE_ORCA;/* R22: SPACE_ORCA=3 이면 ORCA 결합으로 같은 시험을 돌린다 */
  for(const f of['world/spacemeta.js',...(process.env.SPACE_ORCA?['world/orca.js']:[]),'world/space.js'])vm.runInContext(fs.readFileSync(path.join(R,f),'utf8'),c,{filename:f});
  const P={x:100,y:100},wall=[],st={slow:1,layer:0,target:null};const S=c.SPACE;
  const free=(x,y)=>!wall.some(b=>x>b[0]&&x<b[1]&&y>b[2]&&y<b[3]);
  const g={reachStable:true,hwalk:(dx,dy)=>{if(free(P.x+dx,P.y))P.x+=dx;if(free(P.x,P.y+dy))P.y+=dy},P,HW:32,HH:16,free,los:(a,b,x,y)=>{for(let i=1;i<20;i++)if(!free(a+(x-a)*i/20,b+(y-b)*i/20))return false;return true},move:(m,dx,dy)=>{if(free(m.x+dx,m.y))m.x+=dx;if(free(m.x,m.y+dy))m.y+=dy},iso:(x,y)=>[(x-y)*32,(x+y)*16],ZM:()=>1,layer:()=>st.layer,
    dir:a=>{const u=Math.cos(a),v=Math.sin(a);return(Math.round(Math.atan2((u+v)/2,u-v)/(Math.PI/4))+16)%8},speed:m=>m.t.spd*st.slow,stop:(x,y)=>.5*(1+.9*Math.abs(Math.sin(2*Math.atan2(y,x)))),bodyR:()=>.2,swing:()=>1.1,height:()=>50,target:()=>st.target,
    chase:(m,dt)=>{const u=P.x-m.x,v=P.y-m.y,l=Math.hypot(u,v)||1,s=g.speed(m)*dt;g.move(m,u/l*s,v/l*s)}};S.init(g);S.K.cpu=1e9;
  let n=0;const mob=(type,x,y,t)=>({type,x:P.x+x,y:P.y+y,hx:P.x+x,hy:P.y+y,ph:n++,t:Object.assign({spd:1.4},t),st:'chase',cd:1,ak:0,face:1});
  const run=(L,sec,o={})=>{const dt=1/(o.fps||60);for(let f=0;f<sec/dt;f++){if(o.hero)o.hero(f*dt,dt);S.begin(L,dt);for(const m of L){if(m.dead||m.act||m.st!=='chase')continue;m.ak=Math.max(0,m.ak-dt*2);m.cd-=dt;const x=m.x,y=m.y,k=S.go(m,dt);m.went=Math.hypot(m.x-x,m.y-y);if(k===0&&m.cd<=0){m.cd=1.3;m.ak=1;m.hits=(m.hits||0)+1;if(!S.can(m))m.bad=(m.bad||0)+1}if(o.each)o.each(m,f*dt)}S.end(dt)}};
  return{S,P,wall,st,g,mob,run}}
const Q='?space=e12&r26size=1&r31flow=1&palmfollow=1&palmfill=1'+(process.argv[2]||'');let zero=0,all=0;
for(const w of[.65,.95,1.2])for(const type of['wwarch'])for(const x of[...Array.from({length:60},(_,i)=>+(6+i*.02).toFixed(2))]){try{
const e=boot(Q);e.wall.push([0,300,0,100-w],[0,300,100+w,300]);
const a=e.mob(type,5.19,0,{ranged:5.5,spd:2}),b=e.mob(type,x,0,{ranged:5.5,spd:2});a.cd=0;b.cd=0;
e.run([a,b],40,{fps:30});const h=b.hits||0,s=b._sp.h,d=Math.hypot(b.x-100,b.y-100);a.dead=true;const h0=b.hits||0;e.run([a,b],1.5,{fps:30});
all++;if(!h){zero++;console.log('폭',(w*2).toFixed(1),x,'앞',a.hits||0,'뒤 0 상태',s,'거리',d.toFixed(2),'앞 제거 뒤',(b.hits||0)-h0)}}catch(er){console.log(type,x,er.message)}}
console.log('못 쏜 조건',zero,'/',all);
