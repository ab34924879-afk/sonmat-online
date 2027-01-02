// Palmarion R16. Direct synthesis. No external media. node render_r16.cjs NEW_DIRECTORY
const F=44100, spec=[['rise',.68,-22.0,'레벨 상승 기본 음원 미준비 전용 / 옷자락을 타고 올라오는 바람과 무뎌지는 금속 울림']]
function render(k,take,version=1){
let [name,d,target,desc]=spec[k],seed=574301+k*7577+take*317,R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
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
// One sweep and a restrained buckle response. No pitched oscillator.
burst(0,238,586,1.35,.37,8,.56)
burst(0,452,238,1.57,.64,57,.86)
burst(28,501,655,1.35,.68,114,1.14)
spray(42,106,12,1690,.14)
burst(86,374,1360,1.58,.33,59,.51)
for(let [m,a] of [[1,.54],[1.49,.39],[2.29,.23],[3.68,.11]])burst(152+R()*6,192/(m**.45),713*m,version?4:26,a,3,-.1)
burst(165,421,350,1.63,.45,21,-.17)
burst(195,455,1027,1.19,.29,41,-.4)
spray(208,128,10,2080,.085)
let a=0,b=0,c=0,prev=0
for(let i=0;i<n;i++){let u=x[i]+(i>761?.086*x[i-761]:0)+(i>1333?.045*x[i-1333]:0);a+=.39*(u-a);b+=.39*(a-b);c+=.012*(b-c);x[i]=(b-c)*Math.min(1,i/20,(n-1-i)/650)}
function rms(x){let s=0,m=0;for(let i=0;i<n;i++){s+=x[i]**2-(i>=4410?x[i-4410]**2:0);m=Math.max(m,s)}return Math.sqrt(m/4410)}
if(k===0){const pad=2.85*rms(x);for(let i=0;i<n;i++)x[i]=pad*Math.tanh(x[i]/pad)}
let gain=10**(target/20)/rms(x),peak=0,early=n
for(let i=0;i<n;i++){x[i]=Math.round(32768*gain*x[i])/32768;peak=Math.max(peak,Math.abs(x[i]));if(Math.abs(x[i])>.001)early=Math.min(i,early)}
return {x,name:name+'_'+take+'_r16.wav',desc,d,db:20*Math.log10(rms(x)),pk:20*Math.log10(peak),ms:early/44.1}
}
const fs=require('fs'),path=require('path'),crypto=require('crypto'),dir=process.argv[2]
fs.mkdirSync(dir);fs.copyFileSync(__filename,path.join(dir,'render_r16.cjs'),fs.constants.COPYFILE_EXCL)
let rows=[]
for(let k=0;k<spec.length;k++)for(let j=1;j<=1;j++){
let {x,name,desc,d,db,pk,ms}=render(k,j)
if(ms>5||pk>-6||x[0]||x[x.length-1]||Math.abs(db-spec[k][2])>.02)throw Error(name)
let b=Buffer.alloc(44+2*x.length);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(F,24);b.writeUInt32LE(2*F,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40)
x.forEach((v,i)=>b.writeInt16LE(Math.round(v*32768),44+i*2))
let file=path.join(dir,name);fs.writeFileSync(file,b,{flag:'wx'});if(!b.equals(fs.readFileSync(file)))throw Error(name)
let hash=crypto.createHash('sha256').update(b).digest('hex')
rows.push([path.basename(dir)+'/'+name,desc,'합성','해당 없음','팔마리온 사운드 GPT','직접 합성 / 외부 재료 없음','2026-12-31','해당 없음','결과/'+path.basename(dir)+'/render_r16.cjs','고정 시드 난류·감쇠 공명 / 외부 녹음·AI 음원 없음 / '+d+'초 / 최대 100ms RMS '+db.toFixed(2)+' dBFS / 표본 피크 '+pk.toFixed(2)+' dBFS / 게임 미연결 / SHA-256 '+hash].join(','))
}
console.log(rows.join('\r\n'))
