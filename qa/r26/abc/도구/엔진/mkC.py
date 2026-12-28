B=open('/tmp/t/r30/src/B.js',encoding='utf8').read();A=open('/tmp/t/r30/src/A.js',encoding='utf8').read()
i=B.index('function strips28(');j=B.index('const go18=');ia=A.index('function strips28(');ja=A.index('const go18=');s=B[:i]+A[ia:ja]+B[j:]
def sub(x,y):
  global s
  assert s.count(x)==1,(s.count(x),x[:60]);s=s.replace(x,y)
sub("const lm=a=>lim(m,P.x+cos(a),P.y+sin(a),1)*.9995,f=","""let wall=false;for(let i=0;i<32&&!wall;i++){const a=i*Math.PI/16,d=lim(m,P.x+cos(a),P.y+sin(a),1);wall=!G.free(P.x+cos(a)*d,P.y+sin(a)*d)}
  /* a wall on the reach line: the search runs along the farthest open ground in sight on this side of it instead. One pass, nothing more to do where no wall is near, and each direction is looked along once (RAY) */\n  if(wall)RAY.fill(-1);
  const ray=a=>{const u=cos(a),v=sin(a),e=lim(m,P.x+u,P.y+v,1)*.9995;if(!wall)return e;const k=Math.round(a*RAYN/6.283185307)&RAYN-1;let r=RAY[k];if(r<0){const x=cos(k*6.283185307/RAYN),y=sin(k*6.283185307/RAYN);r=0;for(let q=e;q>=.6;q-=.08)if(G.free(P.x+x*q,P.y+y*q)&&G.los(P.x+x*q,P.y+y*q,P.x,P.y)){r=q===e?99:q;break}RAY[k]=r}return Math.min(e,r)},lm=ray,f=""")
sub('function strips28(m)','const RAYN=512,RAY=new Float32Array(RAYN);function strips28(m)')
sub("const x=P.x+cos(a)*d,y=P.y+sin(a)*d;if(!clear(m,x,y,1))return 0;vec","if(!d)return 0;const x=P.x+cos(a)*d,y=P.y+sin(a)*d;if(!clear(m,x,y,1))return 0;vec")
sub('bud-=UN;S.stat.work=(S.stat.work||0)+UN;if(!best)return;const[m,x,y,B]=best;','S.stat.work=(S.stat.work||0)+UN;/* a look round that finds nothing does not take the turn of the others: their places are theirs to look for as if there were no order */if(!best)return;bud-=UN;const[m,x,y,B]=best;')
i=s.index('const strait28=()=>{');j=s.index('\n',i)
s=s[:i]+"""/* the narrowest way through where the hero stands: sixteen directions, 11.25 degrees apart (four, as before, read a way of 3.1 at 67.5 degrees as 3.4), the wall found to a hundredth. Asked only when an order is due, twice a second, not every frame */
const strait28=()=>{const P=G.P;for(let i=0;i<16;i++){const a=i*Math.PI/16,u=cos(a),v=sin(a);let w=0;for(const k of ONE){let q=.1;while(q<3.3&&G.free(P.x-v*k*q,P.y+u*k*q))q+=.1;if(q<3.3){let lo=q-.1,hi=q;for(let z=0;z<4;z++){const c=(lo+hi)/2;if(G.free(P.x-v*k*c,P.y+u*k*c))lo=c;else hi=c}q=lo}w+=q;if(w>3.23)break}if(w<=3.23)return true}return false};"""+s[j:]
sub("||!calm28()||strait28()||P.dead","||!calm28()||P.dead")
sub("  if(now<odT)return;odT=now+.5;let big=false;","  if(now<odT)return;odT=now+.5;if(strait28())return;let big=false;")
open('/tmp/t/r30/src/C.js','w',encoding='utf8').write(s)
