// Execute the real QA client with the same offline shell as the hunt benchmark.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const bench=fs.readFileSync('qa/build/huntpaths4/bench.cjs','utf8').split("let test=scripts.find")[0]
process.argv[2]='r4'
const env=bench.replace("'qa/build/huntpaths'+ver[1]+'/game.txt'","'qa/build/huntlaunch39/game.txt'").replace("'huntpaths'+ver[1]","'huntlaunch39'").replace("'qa/build/huntpaths'+ver[1]+'/'","'qa/build/huntlaunch39/'")
Function('require',env)(require)
const results=global.__qa(`(()=>{
 const caps=[MAXLV,maxE('bw_elven'),maxE('st_star'),maxE('a_robe'),maxE('r_spring')];
 const rolls=[];
 for(const [slot,id,sk] of [['w','bw_elven','benh'],['w','st_star','benh'],['a','a_robe','baenh']]){
   CONS[sk].add(4);INV.eq[slot]=id+'+2';EN.ref={eq:slot};EN.scroll=true;EN.safe=false;
   enhance(true);const once=INV.eq[slot],before=CONS[sk].get();enhance(true);
   rolls.push([once,INV.eq[slot],CONS[sk].get()===before])
 }
 P.cls='elf';P.lv=38;P.xp=xpNext()-1;
 const hit=()=>kill(QA.G.mk('sgolem',P.x+1,P.y));
 hit();const first=[P.lv,P.xp,xpNext()===Infinity];hit();
 return {caps,rolls,first,second:[P.lv,P.xp],xp38:xpNeed(38),xp40:xpNeed(40),drops:drops.length}
})()`)
assert.deepEqual(results.caps,[39,3,3,3,0]);assert.deepEqual(results.first,[39,0,true]);assert.deepEqual(results.second,[39,0])
assert(results.rolls.every(([x,y,z])=>x===y&&z&&x.endsWith('+3')))
assert(results.xp40>results.xp38&&results.drops>0)
console.log(JSON.stringify(results,null,2))
