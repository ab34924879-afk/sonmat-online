// 화면 없이 서버 조건만: 같은 기록을 본 기기 여러 대가 한꺼번에 다른 직업으로 보냄
const L=require('./lib'),fs=require('fs');const H=JSON.parse(fs.readFileSync(__dirname+'/hero.json'));(async()=>{const a=await L.account(H);const box=c=>JSON.stringify(Object.assign({},{...H,cls:c},{v:2,slots:[{...H,cls:c},null,null]}));let bad=0,multi=0;const N=200;
for(let i=0;i<N;i++){await a.put(box('squire'));const s=await a.get(),cs=['knight','elf','mage','elf'];const r=await Promise.all(cs.map(c=>a.put(box(c),'?currentDocument.updateTime='+encodeURIComponent(s.ut))));const ok=r.filter(x=>x.st===200).length;if(ok!==1)multi++;const g=await a.get();if(ok===1&&g.s.cls!==cs[r.findIndex(x=>x.st===200)])bad++}
console.log('한꺼번에 4대 x',N,'/ 1대만 통과하지 않은 판',multi,'/ 서버 기록이 통과한 직업과 다른 판',bad);
// 고친 게임: 전직한 뒤 옛 견습 기록이나 다른 직업을 정상 조건으로 다시 보냄
await a.put(box('knight'));for(const c of['squire','mage']){const g=await a.get(),r=await a.put(box(c),'?currentDocument.updateTime='+encodeURIComponent(g.ut));console.log('조작: 기사 뒤',c,'저장 →',r.st,(await a.get()).s.cls)}})()
