// Deterministic operation counts on actual engine functions; timing is not
// interpreted here. Only transient source instrumentation is used.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const fixture=fs.readFileSync(path.join(__dirname,'space_vacancy_test.js'),'utf8');
const a=fixture.indexOf('function boot(){'),b=fixture.indexOf(' const P={',a),d=fixture.indexOf('function rng(',b),end=fixture.indexOf('const cases=',d);
assert(a>=0&&b>a&&d>b&&end>d);
const script='function boot(){\n'+fixture.slice(b,d).replace('const S=c.SPACE;','const S=window.SPACE;')+fixture.slice(d,end)+'\nwindow.runScenario=scenario;';
function instrument(s){
 const replace=(source,old,value)=>{assert.equal(source.split(old).length,2,'unexpected source marker '+old);return source.replace(old,value)};
 s=replace(s,'const S=window.SPACE={on:!!Q0,mode:nm(Q0),far:FAR};','const S=window.SPACE={on:!!Q0,mode:nm(Q0),far:FAR};const qa=S.qa={rasterSep:0,roomSegment:0,floodGround:0,floodNearHero:0,floodBarred:0};');
 const room='sd2(a,e,px,py,SP[i],SQ[i])';s=replace(s,room,'(qa.roomSegment++,'+room+')');
 const f=s.indexOf('function raster(c)'),g=s.indexOf('/* who waits stands',f);assert(f>=0&&g>f);
 let r=s.slice(f,g);const call='sep((i+X+.5)*CS,(j+Y+.5)*CS,0,0,o.x,o.y,q.px,q.py)';
 r=replace(r,call,'(qa.rasterSep++,'+call+')');s=s.slice(0,f)+r+s.slice(g);
 const u=s.indexOf('function flood(m)'),v=s.indexOf('const wet=',u);assert(u>=0&&v>u);
 let flood=s.slice(u,v);
 for(const [old,key] of [['ground','floodGround'],['nearhero','floodNearHero'],['barred','floodBarred']]){
   assert(flood.includes(old+'('));flood=flood.replaceAll(old+'(','qa_'+old+'(');
   flood='const qa_'+old+'=(...args)=>{qa.'+key+'++;return '+old+'(...args)};\n'+flood;
 }
 return s.slice(0,u)+flood+s.slice(v)
}
for(const args of[['mix',40,'side',17,30,60],['mix',40,'ring',18,30,60]]){
 const c={CROWD:{on:false,width:()=>30,pick:()=>null},location:{search:'?space=e12'},performance,console,args};c.window=c;vm.createContext(c);
 for(const n of ['world/spacemeta.js','world/space.js']){let s=fs.readFileSync(path.join(root,n),'utf8');if(n.endsWith('/space.js'))s=instrument(s);vm.runInContext(s,c,{filename:n})}
 vm.runInContext(script,c);const r=vm.runInContext('runScenario(...args)',c);
 console.log(JSON.stringify({...r,ops:c.SPACE.qa}))
}
