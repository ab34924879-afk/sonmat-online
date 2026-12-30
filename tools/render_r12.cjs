// Palmarion R12. Direct synthesis. No external media. node render_r12.cjs NEW_DIRECTORY
const F=44100, spec=[
['gel',.184,-34.9,'슬라임 피격 보조 / 젖은 막이 눌리고 작은 기포가 터짐'],
['veil',1.46,-27.8,'유령 소멸 / 기류가 모였다 풀리며 멀어짐'],
['cinder',1.39,-26.9,'불정령 소멸 / 공기가 빨려 들어간 뒤 잔불이 흩어짐']]
function render(k,take,version=1){
let [name,d,target,desc]=spec[k],seed=113497+k*7577+take*317,R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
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
function spray(t,span,num,f,v){for(let i=0;i<num;i++){let u=R();burst(t+span*u,12+R()*54,f*(.6+.9*R()),2+R()*3,v*(.28+.72*R())*(1-u*.65),1+3*R(),-.23)}}
const Q=version?1:3.5
switch(k){
case 0:
burst(0,116,430,3.2*Q,.84,3,-.48);burst(3,65,880,2.4*Q,.48,5,-.35)
burst(31*w,110,260,2.6*Q,.62,9,.27);spray(6,61,9,1330,.45)
burst(63*w,63,705,4*Q,.22,1,.43);break
case 1:
burst(0,540,738,1.3*Q,.38,212,1.2)
burst(0,420,1660,1.7,.092,20,-.53)
burst(178*w,990,442,1.8*Q,.55,167,-.56)
burst(273*w,830,226,2*Q,.52,62,-.26)
burst(305*w,1040,1170,1.36*Q,.25,121,-.64)
burst(446*w,958,644,1.55*Q,.18,156,-.47)
spray(254*w,360,16,1620,.082);break
case 2:
burst(0,392,493,1.55*Q,.46,206,1.6);burst(0,210,860,1.35,.094,15,.4)
burst(236*w,834,274,1.55*Q,.89,22,-.58);burst(240*w,689,620,1.42*Q,.73,21,-.64)
burst(258*w,470,177,2.3*Q,.46,31,-.27);burst(274*w,1060,1930,1.06,.21,85,-.46)
spray(255*w,268,23,2260,.43);spray(535*w,638,14,1370,.2)
burst(538*w,799,408,1.42,.17,84,-.31);break
}
let a=0,b=0,c=0,prev=0
for(let i=0;i<n;i++){let u=x[i]+(i>761?.086*x[i-761]:0)+(i>1333?.045*x[i-1333]:0);a+=.39*(u-a);b+=.39*(a-b);c+=.012*(b-c);x[i]=(b-c)*Math.min(1,i/20,(n-1-i)/650)}
function rms(x){let s=0,m=0;for(let i=0;i<n;i++){s+=x[i]**2-(i>=4410?x[i-4410]**2:0);m=Math.max(m,s)}return Math.sqrt(m/4410)}
let gain=10**(target/20)/rms(x),peak=0,early=n
for(let i=0;i<n;i++){x[i]=Math.round(32768*gain*x[i])/32768;peak=Math.max(peak,Math.abs(x[i]));if(Math.abs(x[i])>.001)early=Math.min(i,early)}
return {x,name:name+'_'+take+'_r12.wav',desc,d,db:20*Math.log10(rms(x)),pk:20*Math.log10(peak),ms:early/44.1}
}
const fs=require('fs'),path=require('path'),crypto=require('crypto'),dir=process.argv[2]
fs.mkdirSync(dir);fs.copyFileSync(__filename,path.join(dir,'render_r12.cjs'),fs.constants.COPYFILE_EXCL)
let rows=[]
for(let k=0;k<spec.length;k++)for(let j=1;j<=3;j++){
let {x,name,desc,d,db,pk,ms}=render(k,j)
if(ms>5||pk>-6||x[0]||x[x.length-1]||Math.abs(db-spec[k][2])>.02)throw Error(name)
let b=Buffer.alloc(44+2*x.length);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(F,24);b.writeUInt32LE(2*F,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40)
x.forEach((v,i)=>b.writeInt16LE(Math.round(v*32768),44+i*2))
let file=path.join(dir,name);fs.writeFileSync(file,b,{flag:'wx'});if(!b.equals(fs.readFileSync(file)))throw Error(name)
let hash=crypto.createHash('sha256').update(b).digest('hex')
rows.push([path.basename(dir)+'/'+name,desc,'합성','해당 없음','팔마리온 사운드 GPT','직접 합성 / 외부 재료 없음','2026-12-31','해당 없음','결과/'+path.basename(dir)+'/render_r12.cjs','고정 시드 난류·감쇠 공명 / 외부 녹음·AI 음원 없음 / '+d+'초 / 최대 100ms RMS '+db.toFixed(2)+' dBFS / 표본 피크 '+pk.toFixed(2)+' dBFS / 게임 미연결 / SHA-256 '+hash].join(','))
}
console.log(rows.join('\r\n'))