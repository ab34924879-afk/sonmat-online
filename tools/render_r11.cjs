// Palmarion R11. Direct synthesis. No external media. node render_r11.cjs NEW_DIRECTORY
const F=44100, spec=[
['renew',.62,-26.55,'치유 도착 / 얕은 물결과 잎이 펴지는 기류'],
['mantle',.84,-20.65,'일반 강화 / 천이 펼쳐지고 가죽이 당겨짐'],
['oath',.63,-20.65,'끌어당김 / 방패를 짚고 안으로 감기는 돌풍'],
['edge',.146,-35.65,'세검 첫 타격 보조 / 짧은 날 마찰'],
['bind',.17,-33.65,'단축칸 등록 / 가죽 홈에 나무 조각 고정'],
['insight',.93,-20.65,'기술 습득 / 두루마리 풀림과 목재 도장'],
['folio',1.04,-22.5,'책 학습 / 낱장 넘김과 가죽 표지 닫힘']]
function render(k,take,version=1){
let [name,d,target,desc]=spec[k],seed=87113+k*7577+take*317,R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
let n=Math.round(F*d),x=new Float64Array(n),p=.92+.15*R(),w=.91+R()*.17
// Damped resonators driven by independent turbulence. attack and decay in ms.
function burst(at,len,hz,q,vol,rise=1,bend=0){
 let z=0,y=0,i0=Math.round(at*44.1),m=Math.round(len*44.1),r=Math.exp(-Math.PI*hz*p/(F*q)),norm=Math.sqrt(1-r*r)*Math.sin(2*Math.PI*hz*p/F),b
 for(let i=0;i<m&&i+i0<n;i++){
 let u=i/m;if(!(i%16))b=2*r*Math.cos(2*Math.PI*hz*p*(1+bend*u)/F)
 let h=(R()+R()+R()-1.5)*norm+b*y-r*r*z;z=y;y=h
 let a=rise*44.1,e=i<a?i/a:Math.exp(-4.8*(i-a)/Math.max(1,m-a))
 x[i+i0]+=h*vol*e*Math.min(1,(m-i)/180)
 }}
function tap(t,f,v){burst(t,128,f,3,v,2,-.27);burst(t+1,55,2.21*f,4,.53*v);burst(t,21,1880,1.8,.33*v)}
function grit(t,span,num,f,v){for(let i=0;i<num;i++){let u=R();burst(t+span*u,12+R()*44,f*(.62+.8*R()),2+R()*3,v*(.28+.72*R())*(1-u*.65),1+3*R(),-.23)}}
function cloth(t,l,v){burst(t,l,540,1.25,v,l*.23,.54);burst(t,l*.81,1670,1.4,v*.45,l*.28,-.48);grit(t+l*.12,l*.5,17,2070,v*.21)}
switch(k){
 case 0:burst(0,570,390,1.7,.85,26,.42);burst(4,510,1260,1.3,.47,89,-.52);grit(10,196,18,880,.62);burst(114*w,441,650,2,.39,58,.55);break
 case 1:cloth(0,490,.56);burst(0,650,285,1.6,.73,152,.46);tap(154*w,316,.71);cloth(217*w,542,.58);grit(210,96,7,1460,.29);break
 case 2:tap(0,212,1);burst(4,295,643,5,.32,4,-.2);grit(6,60,6,1860,.34);burst(18,552,775,1.1,.86,167,-.82);burst(26,570,278,2,1,189,-.37);tap(227*w,176,.53);break
 case 3:burst(0,111,1710,version?3:12,.73,2,-.52);burst(2,88,2940,version?4:16,.42,4,-.33);burst(0,95,727,2,.46,1);grit(0,36,6,2010,.45);break
 case 4:burst(0,91,642,1.5,.41,8,.4);tap(10*w,484,.87);tap(42*w,335,.51);grit(6,25,4,1230,.2);break
 case 5:cloth(0,332,.61);grit(24,218,19,2500,.29);burst(94*w,420,765,2,.63,130,-.65);tap(267*w,290,1);tap(303*w,478,.34);burst(281*w,536,427,2,.55,16,-.28);break
 case 6:for(let j of [0,61,157,302]){cloth(j*w,210+60*R(),.43);grit(j*w,100,9,2340,.24)}tap(478*w,197,1.14);cloth(481*w,470,.66);tap(506*w,385,.53);break
}
let a=0,b=0,c=0,prev=0
for(let i=0;i<n;i++){let u=x[i]+(i>761?.086*x[i-761]:0)+(i>1333?.045*x[i-1333]:0);a+=.39*(u-a);b+=.39*(a-b);c+=.012*(b-c);x[i]=(b-c)*Math.min(1,i/20,(n-1-i)/650)}
function rms(x){let s=0,m=0;for(let i=0;i<n;i++){s+=x[i]**2-(i>=4410?x[i-4410]**2:0);m=Math.max(m,s)}return Math.sqrt(m/4410)}
let gain=10**(target/20)/rms(x),peak=0,early=n
for(let i=0;i<n;i++){x[i]=Math.round(32768*gain*x[i])/32768;peak=Math.max(peak,Math.abs(x[i]));if(Math.abs(x[i])>.001)early=Math.min(i,early)}
return {x,name:name+'_'+take+'_r11.wav',desc,d,db:20*Math.log10(rms(x)),pk:20*Math.log10(peak),ms:early/44.1}
}
const fs=require('fs'),path=require('path'),crypto=require('crypto'),dir=process.argv[2]
fs.mkdirSync(dir);fs.copyFileSync(__filename,path.join(dir,'render_r11.cjs'),fs.constants.COPYFILE_EXCL)
let rows=[]
for(let k=0;k<spec.length;k++)for(let j=1;j<=3;j++){
let {x,name,desc,d,db,pk,ms}=render(k,j)
if(ms>5||pk>-6||x[0]||x[x.length-1]||Math.abs(db-spec[k][2])>.02)throw Error(name)
let b=Buffer.alloc(44+2*x.length);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(F,24);b.writeUInt32LE(2*F,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40)
x.forEach((v,i)=>b.writeInt16LE(Math.round(v*32768),44+i*2))
let file=path.join(dir,name);fs.writeFileSync(file,b,{flag:'wx'});if(!b.equals(fs.readFileSync(file)))throw Error(name)
let hash=crypto.createHash('sha256').update(b).digest('hex')
rows.push([path.basename(dir)+'/'+name,desc,'합성','해당 없음','팔마리온 사운드 GPT','직접 합성 / 외부 재료 없음','2026-12-31','해당 없음','결과/'+path.basename(dir)+'/render_r11.cjs','고정 시드 난류·감쇠 공명 / 외부 녹음·AI 음원 없음 / '+d+'초 / 최대 100ms RMS '+db.toFixed(2)+' dBFS / 표본 피크 '+pk.toFixed(2)+' dBFS / 게임 미연결 / SHA-256 '+hash].join(','))
}
console.log(rows.join('\r\n'))