// Run in an isolated Node process with a trusted local checkout. UI, audio, network and timers stubbed. Stops after b651 obstacle relocation.
const fs=require('node:fs'),crypto=require('node:crypto'),root=process.argv[2]||'.';
const dummy=new Proxy(function(){return dummy},{get(t,k){if(k==='querySelectorAll')return ()=>[dummy,dummy];if(k===Symbol.toPrimitive)return ()=>0;if(k==='then')return undefined;if(k==='matches'||k==='contains')return ()=>false;if(k==='getItem')return ()=>null;return dummy},construct(){return dummy}});
Object.assign(globalThis,{window:globalThis,R8PERF:fs.existsSync(root+'/world/space.js'),R10T:true,R13T:true,R13HUD:true,R13GFX:true,R14DRAW:true,R15FX:true,document:dummy,Image:dummy,Audio:dummy,CanvasRenderingContext2D:class{},innerWidth:1200,innerHeight:800,localStorage:dummy,sessionStorage:{getItem:k=>k==='af-slot'?'0':k==='af-acct'?'offline':null},location:{search:'?space=s',href:'http://offline.local/'},matchMedia:()=>({matches:false}),addEventListener(){},requestAnimationFrame(){},setTimeout(){},setInterval(){},fetch:()=>Promise.resolve({ok:false}),ui3On:()=>false,MutationObserver:dummy,ResizeObserver:dummy,SAFE:dummy,CHATFILTER:dummy,BOOT:dummy});
const html=fs.readFileSync(root+'/index.html','utf8');
for(const path of ['shop/inworld.js','world/lanes.js','world/sbridge.js','world/newtown.js','world/solbig.js','world/homes.js','world/props.js','world/firenest.js','world/stairs.js','fieldfx/flora.js','world/huntboard.js','world/crowd.js','world/spacemeta.js','world/space.js','world/renderperf.js']){
const file=root+'/'+path;if(!globalThis.R8PERF&&['world/crowd.js','world/spacemeta.js','world/space.js','world/renderperf.js'].includes(path))continue;require('node:vm').runInThisContext(fs.readFileSync(file,'utf8'),{filename:file})}
let src=html.slice(html.indexOf('{\nconst $=id=>document.getElementById(id);\nconst cv='));src=src.slice(0,src.indexOf('</script>'));
src=src.replace(/NPC_BODIES=NPCS\.filter[^\n]+/,line=>line+`
const probes=[];
for(const layer of [0,1,2,3,4])inLay(layer,()=>{
  if(window.SPACE)tileScope13(true);
  try {
    for(const m of mobs)if((m.lay||0)===layer){
      const x=m.x-(m.pk?PKD:0),y=m.y;
      for(const [a,b] of [[0,0],[.27,-.18],[-1.7,.89],[3.3,2.1],[-4.49,-3.17]]){
        probes.push(+free(x+a,y+b,.3,true),+free(x+a,y+b,.31,false,x,y),+los(x,y,x+a,y+b));
      }
    }
  }finally{if(window.SPACE)tileScope13(false)}
});
window.probes=probes;
window.report=mobs.map(m=>[m.type,m.lay||0,m.pk||0,m.x,m.y,m.hx,m.hy]);
throw Error("DONE");`);
try{require('node:vm').runInThisContext(src,{filename:'game.js'})}catch(e){if(!global.report)throw e}
console.log(root,report.length,report.filter(x=>x[0]=='lslime').length,report.filter(x=>x[0]=='vguard').length,crypto.createHash('sha256').update(JSON.stringify(report)).digest('hex'));const assert=require('node:assert/strict');
assert.equal(report.length,8005);
assert.equal(report.filter(m=>m[0]==='lslime').length,94);
assert.equal(crypto.createHash('sha256').update(JSON.stringify(report)).digest('hex'),'4e4f024d2eb755a190e4b51e7018914239bc07f5fba57fcb891bb295afffb445');

console.log('probes',probes.length,crypto.createHash('sha256').update(JSON.stringify(probes)).digest('hex'));
assert.equal(probes.length,120075);
assert.equal(crypto.createHash('sha256').update(JSON.stringify(probes)).digest('hex'),'696747b22dc03723cf02bffa672926264354d8bec169bea690e9151ba89c5043');
