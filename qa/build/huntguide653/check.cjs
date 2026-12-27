const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync(__dirname+'/world/huntboard.js','utf8')
const G={P:{x:630,y:636,cls:'elf',lv:31},started:true,DLAY:2,zoneOf:()=> '용기의 탑 2층 · 골렘 공방'}
function setup(local){
 let tick,btn={},handlers={}
 const c={location:{search:''},document:{getElementById:id=>id==='zRow'?{after:b=>btn=b}:null,createElement:()=>({style:{},addEventListener:(k,f)=>handlers[k]=f,setAttribute(){}})},setInterval:f=>tick=f,QA:{G},QA_BUILD:{id:'huntguide653'},QA_SRV:local?'local':'test',SONMAT_TEST:true}
 c.window=c;vm.runInNewContext(src,c);return {tick,btn,click:()=>handlers.click({stopPropagation(){}})}
}
assert.equal(setup(false).tick,undefined)
let {tick,btn,click}=setup(true)
tick();assert.equal(btn.hidden,false);click();assert.match(btn.textContent,/돌 골렘.*↗/)
G.P.x=622.5;G.P.y=606.5;tick();assert.match(btn.textContent,/도착/)
click();assert.match(btn.textContent,/강철 골렘/);click();assert.equal(btn.textContent,'사냥터 방향 보기')
for(let cls of ['elf','mage','knight'])for(let lv of [30,31,39,40])for(let layer of [0,1,2]){
 G.P.cls=cls;G.P.lv=lv;G.DLAY=layer;tick()
 assert.equal(btn.hidden,!(cls!=='knight'&&lv>=31&&lv<=39&&layer===2))
}
G.P.cls='mage';G.P.lv=35;G.zoneOf=()=> '용기의 탑 1층';tick();assert(btn.hidden)
console.log('QA guide checks passed')
