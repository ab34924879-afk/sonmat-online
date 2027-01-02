// Palmarion R17. Direct synthesis. No external media. node render_r17.cjs NEW_DIRECTORY
const F=44100, spec=[['crest',.78,-21.5,'스킬 자동 습득 및 구매 / 가죽과 나무 접촉 뒤 번지는 청동 울림'],['leaf',.88,-21.5,'책 학습 / 책장과 표지 타격 뒤 번지는 낮은 울림']]
function render(k,take,version=process.argv[3]==="test"?0:1){
let [name,d,target,desc]=spec[k],seed=174602+k*7577+take*317,R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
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
// Soft leather contact, wood and bronze excited together. No oscillator or tune.
if(k===1){spray(0,128,27,2140,.21);burst(0,189,960,1,.44,6,-.37)}
const t=k===1?124:42
burst(0,330,363,1.3,.44,12,.82)
burst(t,180,219,2.6,.88,3,-.28)
burst(t+6,215,441,3.8,.56,4,-.14)
spray(t,35,9,1560,.19)
burst(t+8,521,530,1.15,.49,117,1.42)
burst(t+47,485,1440,1.3,.27,138,.28)
const base=k?472:536
for(const [m,v] of [[1,.62],[1.51,.40],[2.19,.24],[3.51,.12],[4.67,.07]]){
 const start=t+24+R()*13
 burst(start,615/(m**.36),base*m,version?14:58,v,8,-.024)
 burst(start+8,497/(m**.34),base*m*1.026,version?9:42,v*.39,15,.012)
}
burst(t+148,512,326,1.2,.35,52,-.23)
let a=0,b=0,c=0,prev=0
for(let i=0;i<n;i++){let u=x[i]+(i>761?.086*x[i-761]:0)+(i>1333?.045*x[i-1333]:0);a+=.39*(u-a);b+=.39*(a-b);c+=.012*(b-c);x[i]=(b-c)*Math.min(1,i/20,(n-1-i)/650)}
function rms(x){let s=0,m=0;for(let i=0;i<n;i++){s+=x[i]**2-(i>=4410?x[i-4410]**2:0);m=Math.max(m,s)}return Math.sqrt(m/4410)}
{const pad=2.85*rms(x);for(let i=0;i<n;i++)x[i]=pad*Math.tanh(x[i]/pad)}
let gain=10**(target/20)/rms(x),peak=0,early=n
for(let i=0;i<n;i++){x[i]=Math.round(32768*gain*x[i])/32768;peak=Math.max(peak,Math.abs(x[i]));if(Math.abs(x[i])>.001)early=Math.min(i,early)}
return {x,name:name+(version?'':'_test')+'_'+take+'_r17.wav',desc,d,db:20*Math.log10(rms(x)),pk:20*Math.log10(peak),ms:early/44.1}
}
const fs=require('fs'),path=require('path'),crypto=require('crypto'),dir=process.argv[2]
fs.mkdirSync(dir);fs.copyFileSync(__filename,path.join(dir,'render_r17.cjs'),fs.constants.COPYFILE_EXCL)
let rows=[]
for(let k=0;k<spec.length;k++)for(let j=1;j<=1;j++){
let {x,name,desc,d,db,pk,ms}=render(k,j)
if(ms>5||pk>-6||x[0]||x[x.length-1]||Math.abs(db-spec[k][2])>.02)throw Error(name)
let b=Buffer.alloc(44+2*x.length);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(F,24);b.writeUInt32LE(2*F,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40)
x.forEach((v,i)=>b.writeInt16LE(Math.round(v*32768),44+i*2))
let file=path.join(dir,name);fs.writeFileSync(file,b,{flag:'wx'});if(!b.equals(fs.readFileSync(file)))throw Error(name)
let hash=crypto.createHash('sha256').update(b).digest('hex')
rows.push([path.basename(dir)+'/'+name,desc,'합성','해당 없음','팔마리온 사운드 GPT','직접 합성 / 외부 재료 없음','2026-12-31','해당 없음','결과/'+path.basename(dir)+'/render_r17.cjs','고정 시드 난류·감쇠 공명 / 외부 녹음·AI 음원 없음 / '+d+'초 / 최대 100ms RMS '+db.toFixed(2)+' dBFS / 표본 피크 '+pk.toFixed(2)+' dBFS / 게임 미연결 / SHA-256 '+hash].join(','))
}
console.log(rows.join('\r\n'))

