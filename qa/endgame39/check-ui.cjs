const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const el={};function getElementById(k){return el[k]??={value:'both'}}
const ctx={document:{getElementById}};ctx.window=ctx;vm.createContext(ctx)
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8')
for(const f of ['rules.js','rates.js'])vm.runInContext(read(f),ctx)
getElementById('job').value='knight';getElementById('uptime').value='75';getElementById('recipe').value='custom'
vm.runInContext(read('preview.html').split('<script>')[1].split('</script>')[0],ctx)
for(const [job,h] of [['knight','98.6'],['elf','99.8'],['mage','112.2']]){
 el.job.value=job;el.job.onchange();assert(el.steps.innerHTML.includes(h+'시간'))
}
el.recipe.value='common';el.recipe.onchange();assert(el.steps.innerHTML.includes('151.4시간'))
el.m0.value='1';el.lands.onchange();assert(!el.steps.innerHTML.includes('NaN'))
console.log('forecast UI calculations ok')
