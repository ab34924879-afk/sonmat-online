"use strict";
// 팔마리온 · 캐릭터 쓰러짐 R10. node fall_r10.cjs 새출력폴더
// 외부 음원·음성·발진기 없음. 매 타격의 난류, 감쇠된 판재, 옷감과 흙의 마찰을 겹친다.
function fall(k) {
 const F=44100, N=Math.round(F*[1.19,1.34,1.425][k]);
 const s=new Float64Array(N);
 let seed=0x31bca5+k*938491;
 function rand(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
 const between=(a,b)=>a+rand()*(b-a);
 const pos=ms=>Math.round(ms*F/1000);
 // 원시 잡음에 2차 대역 필터와 짧은 접촉 포락선을 적용한다.
 function band(at,f,q,attack,release,weight){
  const start=pos(at),n=Math.min(N-start,pos(attack+release*6));
  if(n<2)return;
  const w=2*Math.PI*f/F,a=Math.sin(w)/(2*q),b=a/(1+a),c=2*Math.cos(w)/(1+a),d=(a-1)/(1+a);
  let x1=0,x2=0,y1=0,y2=0,sum=0;
  const buf=new Float64Array(n);
  for(let i=-Math.ceil(F*1.5*q/f)-50;i<n;i++){
   const x=rand()+rand()+rand()-1.5,y=b*(x-x2)+c*y1+d*y2;
   x2=x1;x1=x;y2=y1;y1=y;
   if(i>=0){buf[i]=y;sum+=y*y}
  }
  const gain=weight/Math.sqrt(sum/n+1e-20);
  for(let i=0;i<n;i++){
   const t=i*1000/F,u=Math.min(1,t/attack);
   s[start+i]+=gain*buf[i]*u*u*(3-2*u)*Math.exp(-Math.max(0,t-attack)/release);
  }
 }
 function cloth(t,length,vol){
  band(t,535,.81,length*.36,length*.29,vol);
  band(t+8,1430,.72,length*.27,length*.24,vol*.42);
  for(let j=0;j<16;j++)
   band(t+rand()*length,between(650,3700),between(.65,1.7),between(.5,4),between(1.8,10),between(.035,.17)*vol);
 }
 function ground(t,force,pitch){
  band(t,165*pitch,.96,2,30,.82*force);
  band(t+3,82*pitch,1.37,6,59,1.08*force);
  band(t+1,362*pitch,.85,1.6,21,.50*force);
  band(t+5,675,.74,3.6,24,.29*force);
  band(t+17,134*pitch,.84,18,91,.26*force);
  for(let j=0;j<21;j++)band(t+between(0,53),between(520,2940),1.15,.35,between(.7,5),between(.02,.105)*force);
 }
 // 장비 접촉은 짧고 불규칙하게. 한 음높이가 지속되는 금속음은 피한다.
 function gear(t,v){
  const r=between(.89,1.11);
  band(t,725*r,1.8,.45,8,v);
  band(t+.5,1780*r,2.95,.25,9,.61*v);
  band(t+.2,3820*r,2.4,.18,4.8,.44*v);
  band(t+2.5,310*r,1.1,1.2,14,.55*v);
  for(let j=0;j<4;j++)band(t+between(1,7),between(1440,5100),2.3,.22,between(1,4),v*.17);
 }
 const main=[174,231,275][k];
 cloth(0,[127,165,206][k],.16);
 if(k===0){ // 옆으로 짧게 넘어져 어깨가 먼저 닿음
  ground(58,.28,1.32);gear(82,.14);cloth(93,104,.21);
  ground(main,1,1.07);gear(196,.28);gear(243,.14);ground(302,.22,1.16);
  cloth(253,192,.09);gear(395,.057);
 }else if(k===1){ // 무릎과 몸통, 뒤늦게 내려앉는 장비
  ground(69,.48,1.26);gear(75,.29);gear(91,.15);cloth(132,118,.19);
  ground(main,1.12,.93);gear(248,.43);gear(283,.22);ground(347,.26,1.05);
  gear(374,.17);gear(451,.08);cloth(315,171,.12);
 }else{ // 발을 끌다가 무겁게 주저앉아 흙 위로 미끄러짐
  ground(45,.22,1.16);cloth(62,182,.23);gear(143,.13);ground(161,.34,1.14);
  ground(main,1.14,.89);gear(306,.23);cloth(302,269,.181);ground(416,.25,.91);
  gear(477,.091);gear(549,.05);cloth(543,116,.054);
 }
 band(main+55,98,.84,32,173,.153);
 band(main+110,222,.67,37,140,.058);
 const dry=s.slice();
 for(let j=0;j<26;j++){
  const delay=pos(between(9,138)),g=between(-.053,.053)*Math.exp(-delay/(.09*F));
  for(let i=delay;i<N;i++)s[i]+=g*dry[i-delay];
 }
 // 직류와 극저역 제거. 처음과 끝은 영점.
 let x0=0,y0=0;
 for(let i=0;i<N;i++){
  const x=s[i],y=x-x0+.995*y0;x0=x;y0=y;
  s[i]=y*Math.min(1,i/100)*Math.min(1,(N-i-1)/4300)**2;
 }
 let max=0,e=0;
 for(let i=0;i<N;i++){e+=s[i]**2-(i>=4410?s[i-4410]**2:0);max=Math.max(max,e)}
 const gain=10**(-22.8/20)/Math.sqrt(max/4410);
 const out=new Uint8Array(N*2+44),v=new DataView(out.buffer);
 function str(i,t){for(let j=0;j<t.length;j++)out[i+j]=t.charCodeAt(j)}
 function u32(i,n){v.setUint32(i,n,true)}
 function u16(i,n){v.setUint16(i,n,true)}
 str(0,"RIFF");u32(4,N*2+36);str(8,"WAVEfmt ");u32(16,16);u16(20,1);u16(22,1);
 u32(24,F);u32(28,F*2);u16(32,2);u16(34,16);str(36,"data");u32(40,N*2);
 for(let i=0;i<N;i++)v.setInt16(44+i*2,Math.round(32767*.68*Math.tanh(s[i]*gain/.68)),true);
 return out
}
if(typeof require!=="undefined" && require.main===module){
 const fs=require("node:fs"),path=require("node:path"),dir=process.argv[2];
 if(!dir)throw Error("새 출력 폴더를 지정하세요");
 fs.mkdirSync(dir);
 for(let k=0;k<3;k++)fs.writeFileSync(path.join(dir,"fall_"+(k+1)+"_r10.wav"),fall(k),{flag:"wx"});
}
