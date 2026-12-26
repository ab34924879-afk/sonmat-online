'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const mode=process.argv[3]||'hero';
function boot(){
 const c={CROWD:{on:false,width:()=>30,pick:()=>null},location:{search:'?space=e12'},performance,Math,Map,console};c.window=c;vm.createContext(c);
 for(const n of ['world/spacemeta.js','world/space.js'])vm.runInContext(fs.readFileSync(path.join(root,n),'utf8'),c,{filename:n});
 const P={x:100,y:100},walls=[],state={layer:0};let seq=0;
 const free=(x,y)=>!walls.some(b=>x>b[0]&&x<b[1]&&y>b[2]&&y<b[3]);
 const move=(m,dx,dy)=>{if(free(m.x+dx,m.y))m.x+=dx;if(free(m.x,m.y+dy))m.y+=dy};
 const g={P,HW:32,HH:16,free,move,los:(a,b,x,y)=>{for(let i=1;i<=20;i++)if(!free(a+(x-a)*i/20,b+(y-b)*i/20))return false;return true},hwalk:(x,y)=>move(P,x,y),iso:(x,y)=>[(x-y)*32,(x+y)*16],ZM:()=>1,layer:()=>state.layer,dir:a=>{const u=Math.cos(a),v=Math.sin(a);return(Math.round(Math.atan2((u+v)/2,u-v)/(Math.PI/4))+16)%8},speed:m=>m.t.spd,stop:(x,y)=>.5*(1+.9*Math.abs(Math.sin(2*Math.atan2(y,x)))),bodyR:()=>.2,swing:()=>1.1,height:()=>50,target:()=>null,chase:(m,dt)=>{const dx=P.x-m.x,dy=P.y-m.y,l=Math.hypot(dx,dy)||1;move(m,dx/l*m.t.spd*dt,dy/l*m.t.spd*dt)}};
 const S=c.SPACE;S.init(g);S.K.cpu=1e9;
 const mob=(type,x,y,t={})=>({type,x:P.x+x,y:P.y+y,hx:P.x+x,hy:P.y+y,ph:seq++,t:{spd:1.4,...t},st:'chase',cd:1,ak:0,face:1,lay:0});
 return {S,P,walls,g,mob,state};
}
function rng(s){return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}

const assert=require('node:assert/strict');
const e=boot(),{S,P,state}=e,random=rng(17),L=[];
for(let i=0;i<40;i++){const r=3+Math.floor(i/8)*1.25+random()*.2,a=(i%8-3.5)*.19+random()*.09,k=['orc','scorp','gwolf','ogre','orca'][i%5];L.push(e.mob(k,r*Math.cos(a),r*Math.sin(a),k==='orca'?{ranged:4}:{}))}
const dt=1/30;
let started=false,done=false,group=null;
for(let f=0;f<60*30;f++){
 if(f===52*30){const a=L.filter(m=>m._sp.h===1&&!m.dead);for(const m of a.slice(0,2))m.dead=true}
 S.begin(L,dt);
 if(!started&&S.stat.yieldStart){started=true;group=L.filter(m=>m._sp.assist);assert.equal(group.length,2,'exactly two consenting, waiting bodies');assert(group.every(m=>!m.ak&&!m.act&&!m.t.ranged));
  if(mode==='hero'){S.hero(-.05,0,0,dt);}
  else if(mode==='remove'){const o=group.find(m=>m._sp.assist.kind===2);L.splice(L.indexOf(o),1);}
  else if(mode==='floor'){state.layer=1;}
  else if(mode==='reset'){S.set(false);assert(group.every(m=>!m._sp),'reset discards assist state');console.log('PASS reset');process.exit(0);}
  else throw new Error('unknown mode');
  S.end(dt);S.begin(L,dt);assert(group.every(m=>!m._sp?.assist),'cancelled route leaves no stale assistant');assert(!S.stat.yieldFill,'no attack through stale route');done=true;S.end(dt);break;
 }
 for(const m of L){if(m.dead)continue;m.ak=Math.max(0,m.ak-dt*2);m.cd-=dt;const k=S.go(m,dt);if(k===0&&m.cd<=0){assert(S.can(m));m.cd=1.3;m.ak=1}}
 S.end(dt);
}
assert(started&&done,'real scenario must enter and cancel a yield job');console.log('PASS',mode);
