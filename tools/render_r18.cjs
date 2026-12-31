// Palmarion R18. Direct synthesis. No external media. node render_r18.cjs NEW_DIRECTORY
const F=44100, spec=[['forge',.72,-22,'강화 성공 파일 미준비 / 모루의 맑은 잔향과 풀리는 기류'],['dull',.43,-22,'강화 실패 파일 미준비 / 무딘 타격과 짧은 마찰'],['shard',.84,-22,'장비 증발 파일 미준비 / 균열과 쏟아지는 파편']]
function render(k,take,version=process.argv[3]==="test"?0:1){
let [name,d,target,desc]=spec[k],seed=188731+k*7577+take*317,R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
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
// One impact, with different materials and decay for each result.
burst(0,116,650,2,.64,1,-.34)
burst(0,233,214,2.4,.55,4,-.24)
const q=version?7:42
if(k===0){
 burst(0,141,2200,1.5,.45,2,-.23)
 for(const [r,v] of [[1,.56],[1.59,.35],[2.28,.21],[3.91,.11]])burst(5+R()*4,540/Math.sqrt(r),780*r,q,v,3,-.01)
 burst(14,630,462,1.45,.4,143,1.42)
 spray(61,140,16,2450,.12)
}else if(k===1){
 burst(2,224,329,q,.68,3,-.45)
 burst(30,309,184,version?1:2.5,version?.23:.47,19,-.42)
 spray(44,149,22,version?1110:693,.27)
}else{
 burst(4,159,1550,q,.7,1,-.16)
 burst(35,395,165,2,.62,18,-.44)
 for(let i=0;i<28;i++){const u=R();burst(58+510*u*u,50+129*R(),925+2350*R(),q,.38*(1-u*.65),1,-.16)}
 burst(60,725,1300,1.28,.38,81,-.71)
}
let a=0,b=0,c=0,prev=0
for(let i=0;i<n;i++){let u=x[i]+(i>761?.086*x[i-761]:0)+(i>1333?.045*x[i-1333]:0);a+=.39*(u-a);b+=.39*(a-b);c+=.012*(b-c);x[i]=(b-c)*Math.min(1,i/20,(n-1-i)/650)}
function rms(x){let s=0,m=0;for(let i=0;i<n;i++){s+=x[i]**2-(i>=4410?x[i-4410]**2:0);m=Math.max(m,s)}return Math.sqrt(m/4410)}
{const pad=2.85*rms(x);for(let i=0;i<n;i++)x[i]=pad*Math.tanh(x[i]/pad)}
let gain=10**(target/20)/rms(x),peak=0,early=n
for(let i=0;i<n;i++){x[i]=Math.round(32768*gain*x[i])/32768;peak=Math.max(peak,Math.abs(x[i]));if(Math.abs(x[i])>.001)early=Math.min(i,early)}
return {x,name:name+(version?'':'_test')+'_'+take+'_r18.wav',desc,d,db:20*Math.log10(rms(x)),pk:20*Math.log10(peak),ms:early/44.1}
}
const fs=require('fs'),path=require('path'),crypto=require('crypto'),dir=process.argv[2]
fs.mkdirSync(dir);fs.copyFileSync(__filename,path.join(dir,'render_r18.cjs'),fs.constants.COPYFILE_EXCL)
let rows=[]
for(let k=0;k<spec.length;k++)for(let j=1;j<=1;j++){
let {x,name,desc,d,db,pk,ms}=render(k,j)
if(ms>5||pk>-6||x[0]||x[x.length-1]||Math.abs(db-spec[k][2])>.02)throw Error(name)
let b=Buffer.alloc(44+2*x.length);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(F,24);b.writeUInt32LE(2*F,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40)
x.forEach((v,i)=>b.writeInt16LE(Math.round(v*32768),44+i*2))
let file=path.join(dir,name);fs.writeFileSync(file,b,{flag:'wx'});if(!b.equals(fs.readFileSync(file)))throw Error(name)
let hash=crypto.createHash('sha256').update(b).digest('hex')
rows.push([path.basename(dir)+'/'+name,desc,'합성','해당 없음','팔마리온 사운드 GPT','직접 합성 / 외부 재료 없음','2026-12-31','해당 없음','결과/'+path.basename(dir)+'/render_r18.cjs','고정 시드 난류·감쇠 공명 / 외부 녹음·AI 음원 없음 / '+d+'초 / 최대 100ms RMS '+db.toFixed(2)+' dBFS / 표본 피크 '+pk.toFixed(2)+' dBFS / 게임 미연결 / SHA-256 '+hash].join(','))
}
console.log(rows.join('\r\n'))
