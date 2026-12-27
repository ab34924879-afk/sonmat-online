/* R23(ChatGPT)의 통로 예약(FlowTraffic)을 R22 엔진에 이어 보는 시험용 어댑터. 환경 변수 R23 = R23 브랜치를 내려받은 폴더.
   길목 가운데에서 1.6칸 안이 통로, 4.5칸 앞에서 예약을 청하고, 허가가 없으면 통로 1.2칸 앞에서 선다. 뒤에 선 몬스터가 먼저 허가를 받으면 앞 몬스터에 막혀 서로 못 가므로, 길을 따라 가장 앞선 몬스터만 청한다. R23 파일은 고치지 않는다. */
window.TRAFFIC=({at,x,y,w})=>{const OLD=!FlowTraffic.prototype.flush;/* 614ba91 부터는 같은 방향이면 함께 들어가므로 맨 앞만 청할 까닭이 없다 */const F=new FlowTraffic({clearance:.1,leaseSeconds:3,maxWaitSeconds:8}),dc=at(x,y),hyp=Math.hypot,ID=new WeakMap();let n=0;const AP=new Map();const T=()=>SPACE.dbg.now();
 return{F,hold(m){let q=ID.get(m);if(!q)ID.set(m,q={id:'m'+(++n),st:0,t:null});const d=hyp(m.x-x,m.y-y),s=at(m.x,m.y)-dc,now=T();if(q.st===3)return false;AP.set(q,[s,now,m]);
  if(s<-1.6||m.dead){if(q.t)F.release({corridorId:'c',id:q.id,token:q.t,now});else F.cancel({corridorId:'c',id:q.id});q.st=3;AP.delete(q);return false}if(d>4.5||s<0&&!q.t)return false;
  if(!q.t){if(OLD)for(const[o,v]of AP)if(o!==q&&!o.t&&v[0]<s-.05&&v[0]>0&&now-v[1]<.5&&!v[2].dead)return d<2.8;const b=Math.min(RIG.shp(m).r*2/40,w-.15),r=F.request({id:q.id,corridorId:'c',direction:1,corridorWidth:w,bodyWidth:b,distanceToEntrance:Math.max(0,s-1.6),now});if(r.token)q.t=r.token}else if(q.st===0){if(!F.renew({corridorId:'c',id:q.id,token:q.t,now}))q.t=null}
  if(q.t){if(q.st===0&&d<1.6){F.enter({corridorId:'c',id:q.id,token:q.t,now});q.st=1}return false}return d<2.8}}};
