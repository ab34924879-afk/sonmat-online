/* node tools/r26/width28.js 출력.json 빌드폴더 [점수=60000] : 실제 지형 전체에서 across28 의 폭 계산. 벽이 가까운 기사 자리에서 8방향. 0.01칸 간격으로 잰 폭을 참값으로 본다 */
const L=require('../r21/lib'),fs=require('fs');const[,,OUT,dir,N=60000]=process.argv;
(async()=>{const S=await L.serve(dir),O=await L.open(S.port,'cls=knight&g=m&lv=30&gfx=0&drsmin=1&space=e12&r26size=1',{seed:1});const r=await O.p.evaluate(N=>{window.requestAnimationFrame=()=>0;const q=x=>window.__qa(x);QA.crowd(1,'orc');for(let i=0;i<5;i++)q('update(1/30)');const D=SPACE.dbg,MN=q('N');let s=5;const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const cnt=(x,y,u,v)=>{let c=0;for(const k of[1,-1])for(let i=0;i<25;i++){const z=(2*i+1)/20;if(!D.free(x-v*k*z,y+u*k*z))break;c++}return c},fine=(x,y,u,v)=>{let w=0;for(const k of[1,-1]){let z=0;while(z<2.6&&D.free(x-v*k*z,y+u*k*z))z+=.01;w+=z}return w};
 const R={맵:MN,좁은자리:0,재기:0,'24칸표본':0,'24에서틀림':0,'32칸표본':0,'32에서틀림':0,참2_4이하인데넓다고:{A:0,정수:0},참2_4넘는데좁다고:{A:0,정수:0},최대넓은오판:0,보기:[],폭분포:{},대각:{직:[0,0],대각:[0,0]}};let tries=0;
 while(R.좁은자리<N&&tries<4e7){tries++;const x=1+rnd()*(MN-2),y=1+rnd()*(MN-2);if(!D.free(x,y))continue;let near=false;for(let i=0;i<8&&!near;i++)near=!D.free(x+Math.cos(i*.785)*1.3,y+Math.sin(i*.785)*1.3)&&!D.free(x-Math.cos(i*.785)*2,y-Math.sin(i*.785)*2);if(!near)continue;R.좁은자리++;
  for(let i=0;i<8;i++){const a=i*Math.PI/8,u=Math.cos(a),v=Math.sin(a),c=cnt(x,y,u,v);if(c>40)continue;const A=D.across28(x,y,u,v),t=fine(x,y,u,v);R.재기++;const k=c;if(c>=20&&c<=34)R.폭분포[k]=(R.폭분포[k]||0)+1;
   if(c===24){R['24칸표본']++;R.대각[i%4?'대각':'직'][0]++;if(A>2.4){R['24에서틀림']++;R.대각[i%4?'대각':'직'][1]++;if(R.보기.length<400)R.보기.push([+x.toFixed(3),+y.toFixed(3),i])}}
   if(c===32){R['32칸표본']++;if(A>3.2)R['32에서틀림']++}
   if(t<=2.4&&A>2.4)R.참2_4이하인데넓다고.A++;if(t<=2.4&&c>24)R.참2_4이하인데넓다고.정수++;if(t>2.4&&A<=2.4)R.참2_4넘는데좁다고.A++;if(t>2.4&&c<=24){R.참2_4넘는데좁다고.정수++;R.최대넓은오판=Math.max(R.최대넓은오판,+t.toFixed(2))}}}
 R.시도=tries;return R},+N);fs.writeFileSync(OUT,JSON.stringify(r));console.log(JSON.stringify({...r,보기:r.보기.slice(0,5)}),O.err.slice(0,2));process.exit(0)})().catch(e=>{console.log('ERR',e);process.exit(1)});
