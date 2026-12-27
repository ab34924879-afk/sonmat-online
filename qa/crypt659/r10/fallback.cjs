// Run from the B659 trial root with node qa/crypt659/r10/fallback.cjs.
// Exercise the actual painter on a diagonal with five consecutive turns.
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs')
const src=fs.readFileSync('art/crypt659r10/crypt.js','utf8')
function test(first, reverse, mode){
  let walls=0,rockDraws=0
  const requests=[]
  const paint=new Proxy({
    fillRect(x,y,w,h){if(this.fillStyle==='#161823' && h===31)walls++},
    drawImage(canvas,...p){if(canvas.width===477)rockDraws++;if(canvas.width===768&&((canvas.height===384&&p[3]===192)||(canvas.height===512&&p[1]>=256&&p[3]===128)))walls++}
  },{get:(t,k)=>k in t?t[k]:()=>paint})
  const ctx={window:{},URLSearchParams,location:{search:first?'?b1=1':''},
    document:{createElement:()=>({getContext:()=>paint})},DOMMatrix:class{},
    Image:class{set src(url){this.url=url;requests.push(this)}}}
  vm.runInNewContext(src,ctx)
  const api=ctx.window.Crypt659
  assert.equal(requests.length,3)
  assert.equal(api.first,first)
  if(reverse)requests.reverse()
  for(const item of requests){
    assert.equal(api.ready(),false)
    const rock=item.url.includes('rock.webp')
    const art=item.url.includes('masonry');const fail=art?mode==='noArt':rock?mode==='missing':mode==='noSlate'
    item.width=item.naturalWidth=fail?0:rock?(mode==='invalid'?476:477):768
    item.height=rock?80:art?512:768
    if(fail)item.onerror();else item.onload()
  }
  assert.equal(api.ready(),mode!=='noSlate')
  if(!api.ready())return
  const N=10,T=Array.from({length:N*N},(_,i)=>i%N>Math.floor(i/N)?1:0)
  const D={crypt:first?'b1':true,i0:2,i1:7,j0:2,j1:7,bx:0,by:0,c:{width:800,height:800}}
  const area=api.area({D,T,O:[],DUN:Array(N*N).fill(1),N,HW:48,HH:24,OX:400,CAVE:1,RUIN:2,start:first?10:0,GS:1})
  walls=rockDraws=0
  for(const step of area.pave(paint)){}
  if(mode==='ok'||mode==='noArt'){assert(rockDraws>0);assert(walls<5)}
  else {assert.equal(rockDraws,0);assert.equal(walls,5)}
  console.log(first?'B1':'B2',reverse?'rock-first':'slate-first',mode,{walls,rockDraws})
}
for(const first of [false])for(const reverse of [false,true])
  for(const mode of ['ok','missing','invalid','noSlate','noArt'])test(first,reverse,mode)
console.log('PASS 10 cases')
