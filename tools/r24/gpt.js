/* R23(ChatGPT)의 FlowTraffic 을 그대로 쓰는 어댑터. 두 방향 모두. 규칙과 거리는 tools/r21/cmp/traffic.js 와 같다:
   길목 가운데 1.6칸 안이 통로, 4.5칸 앞에서 청하고, 허가가 없으면 가운데 (o.wait||2.8)칸 앞에서 선다 */
window.FLOW_GPT=({s:S,dir,x,y,w})=>{const F=new FlowTraffic({clearance:.1,leaseSeconds:3,maxWaitSeconds:8}),ID=new WeakMap(),ALL=new Map();let n=0,ms=0;const T=()=>SPACE.dbg.now(),WT=window.__wait||2.8;
 const hold=m=>{const D=dir(m);if(!D)return false;let q=ID.get(m);if(!q){ID.set(m,q={id:'m'+(++n),st:0,t:null});ALL.set(q.id,m)}if(q.st===3)return false;const s=S(m),now=T();
  if(s<-1.6||m.dead){if(q.t)F.release({corridorId:'c',id:q.id,token:q.t,now});else F.cancel({corridorId:'c',id:q.id});q.st=3;return false}if(s>4.5||s<0&&!q.t)return false;
  if(!q.t){const b=Math.min(RIG.shp(m).r*2/40,w-.15),r=F.request({id:q.id,corridorId:'c',direction:D,corridorWidth:w,bodyWidth:b,distanceToEntrance:Math.max(0,s-1.6),now});if(r.token)q.t=r.token}else if(q.st===0&&!F.renew({corridorId:'c',id:q.id,token:q.t,now}))q.t=null;
  if(q.t){if(q.st===0&&s<1.6){F.enter({corridorId:'c',id:q.id,token:q.t,now});q.st=1}return false}return s<WT};
 return{F,held:m=>{const q=ID.get(m),c=F.corridors.get('c');return!!(q&&c&&(c.occupants.has(q.id)||c.queue.has(q.id)))},hold:m=>{const t=performance.now(),r=hold(m);ms+=performance.now()-t;return r},ms:()=>ms,gone(m){const q=ID.get(m);if(q&&window.__gptlife===1)F.releaseEntity(q.id,T())},left(){const c=F.snapshot('c',T());return c?{안:c.occupants.length,줄:c.queue.length,방향:c.direction}:{안:0,줄:0}}}};
