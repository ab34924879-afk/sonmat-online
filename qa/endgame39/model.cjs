const fs=require('fs'),assert=require('node:assert/strict'),{regions,jobs,stages}=require('./rules.js')
const runs=fs.readdirSync(__dirname+'/data').sort().flatMap(f=>{
 const file=JSON.parse(fs.readFileSync(__dirname+'/data/'+f))
 assert.equal(file.sha,'a183d7d0361c9bb56fa7e9441211b66c5372ecfd')
 return file.runs.map(x=>({...x,focus:f.startsWith('focus-')}))
})
assert.equal(runs.length,144)
for(const x of runs){
 assert(x.lv===39&&x.enh===3&&x.result==='완료'&&x.gameSeconds>=600&&!x.deaths&&!x.interference)
 assert.equal(x.eq.w,jobs[x.class][2]+'+3')
 assert.equal(x.netGold,x.goldPicked-x.costs.reduce((a,b)=>a+b,0))
}
const sum=(a,k)=>a.reduce((v,r)=>v+r[k],0)
const rate=(c,m,b=false)=>{
 const rows=runs.filter(r=>r.mob===m&&r.class===c&&r.focus===b)
 assert.equal(rows.length,4);assert.equal(rows.filter(x=>x.nightAtStart).length,2)
 const h=sum(rows,'gameSeconds')/3600
 return {name:rows[0].mobName,kph:sum(rows,'kills')/h,gph:sum(rows,'netGold')/h,h}
}
const table={},lines=['직업,사냥감,지역,개당 재료,기본 처치/h,순금화/h,각인 가정 처치/h,변화율(%)']
for(const c of Object.keys(jobs)){
 table[c]=regions.map(([zone,,,,,...pair],i)=>pair.map(([m,w])=>{
  const a=rate(c,m),b=i>=2?rate(c,m,true):null
  lines.push([jobs[c][0],a.name,zone,w,a.kph.toFixed(2),a.gph.toFixed(0),b?.kph.toFixed(2)||'',b?((b.kph/a.kph-1)*100).toFixed(2):''].join(','))
  return {...a,w,m}
 }))
}
const dst=__dirname+'/'
fs.writeFileSync(dst+'rates.csv',lines.join('\n')+'\n')
fs.writeFileSync(dst+'rates.js','window.rates='+JSON.stringify(table,null,1)+';\n')
const output=['직업,활동률,첫 각인(h),두 각인(h),외형 완성(h),공통안(h),완성시 순금화 잔여 추정,제작비 비중(%)']
for(const [c,rows] of Object.entries(table))for(const f of [.6,.75,.9]){
 const project=n=>rows.reduce((a,pair)=>{
  const t=n/(f*pair.reduce((s,r)=>s+r.kph*r.w/2,0))
  return [a[0]+t,a[1]+t*f*pair.reduce((s,r)=>s+r.gph/2,0)]
 },[0,0])
 const [t,g]=project(6000+jobs[c][4])
 const costs=stages(c).reduce((s,v)=>s+v[2],0)
 output.push([jobs[c][0],f,...[project(1800)[0],project(6000)[0],t,project(13500)[0]].map(x=>x.toFixed(1)),Math.round(g-costs),(100*costs/g).toFixed(1)].join(','))
}
fs.writeFileSync(dst+'forecast.csv',output.join('\n')+'\n')
console.log(output.join('\n'))
for(const flag of [false,true]){
 const a=runs.filter(x=>x.focus===flag);console.log(flag,a.length,sum(a,'kills'),sum(a,'gameSeconds')/3600)
}
