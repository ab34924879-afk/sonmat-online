// Run from repository root. Exercise the game's sound dispatch with a mock audio graph.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const segment=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)};
const engine=segment('const MT={','/* monster HP:')+segment('const ABYSS=','const PKD=')+segment('const SND=(()=>','let gfxLock=');
const noop=()=>{};
for(const mobile of [false,true]){
 const c={location:{search:'',protocol:'file:'},window:null,matchMedia:()=>({matches:mobile}),URLSearchParams,localStorage:{getItem:()=>null},document:{addEventListener:noop},addEventListener:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,navigator:{},P:{x:0,y:0},mobs:[],DLAY:0,started:false,FEEL2:{s:1,rate:()=>1},console,performance};
 c.window=c;vm.createContext(c);
 for(const f of ['snd2','mobatk','wepsnd','nwsnd','pack1'])vm.runInContext(fs.readFileSync('fieldfx/'+f+'.js','utf8'),c);
 const audio={currentTime:2,state:'running'};
 const dummy=new Proxy(noop,{get:()=>dummy,apply:()=>dummy,set:()=>true});
 const graph=new Proxy(audio,{get:(a,k)=>a[k]??dummy});
 Object.assign(c,{graph,dummy,events:[]});
 vm.runInContext(engine.replace('return{leave,init','A=graph;sfxBus=verb=dummy;return{SB,VO,FX,leave,init').replace('s.buffer=b;s.playbackRate','events.push(n);s.buffer=b;s.playbackRate').replace('catch(e){}outBus','catch(e){throw e}outBus')+';window.test={SND,MT}',c);
 const {SND,MT}=c.test,{PACK1:pk,NWSND:n,events:e}=c;
 for(const bank of [c.MATK,c.WSND,n,pk])for(const name of bank.files()){
  assert(fs.existsSync('audio/'+name+'.wav'),name);SND.SB[name]={}
 }
 for(const f of fs.readdirSync('audio/sfx'))if(f.endsWith('.wav'))SND.SB[f.slice(0,-4)]={};
 assert.equal(pk.nine.mq,+mobile);assert.equal(pk.lim,2);
 assert.equal(pk.login,false);assert.equal(pk.nine.on,false);
 const music=new Set(Object.values(vm.runInContext('('+/BGM=(\{[^}]*\})/.exec(html)[1].replace(/\/\*.*?\*\//g,'')+')',vm.createContext({S2:c.SND2}))));
 for(const [k,z] of [['town','여명'],['town','솔빛'],['town','붉은모래'],['town','서리'],['plains',''],['dungeon',''],['harbor',''],['ember','']])assert.equal(pk.nine.pick(k,z,{P:c.P,mobs:[],lay:0,now:10}),null);
 assert.equal(music.size,16);for(const t of music)assert(fs.existsSync('audio/bgm/'+t+'.mp3'),t);
 for(const [type,t] of Object.entries(MT)){
  assert(SND.VO[type],type);audio.currentTime+=.5;
  const o={type,mob:{type,t,x:1,y:1},w:'sword',h:t.h,big:t.boss};
  e.length=0;SND.FX.mobA(o);assert(e.length,type);
  e.length=0;SND.FX.hit(o);assert(e.length,type);SND.FX.die(o)
 }
 for(const cls of ['knight','mage','elf','apprentice'])for(const fem of [true,false]){
  audio.currentTime+=1;e.length=0;const o={cls,fem,ko:true};
  SND.play('hurt',o);SND.play('dead',o);
  assert.equal(e.filter(x=>x.includes('_dead_b')).length,1);assert(!e.some(x=>x.startsWith('hero/')))
 }
 for(const [k,o,p] of [['coin',{got:1},'coin_R1'],['equip',{worn:1},'equip_c'],['potion',{use:1},'potion_c'],['spFireHit',{},'fire_hit_r4'],['buffOn',{ns:'star'},'buff_on_r2'],['boom',{ns:'bash'},'shield_hit'],['bow',{},'bow_attack_r3']]){
  audio.currentTime++;e.length=0;SND.play(k,o);assert(e.some(x=>x.includes(p)),k+e)
 }
 for(const ground of ['stone','snow','grass','sand']){
  n.ground=ground;audio.currentTime++;e.length=0;SND.play('step');assert(e[0].includes(ground))
 }
 for(const count of [5,10,20,40]){
  audio.currentTime++;e.length=0;for(let i=0;i<count;i++)SND.play('hit',{type:'orc',w:'sword'});
  assert.equal(e.filter(x=>x.startsWith('hit_flesh')).length,3);
  audio.currentTime++;e.length=0;for(let i=0;i<count;i++)SND.play('hurt',{by:'scorp'});
  assert(!e.some(x=>x.includes('scorpion_hit')))
 }
 console.log({mobile,monsters:Object.keys(MT).length,tracks:music.size,newSamples:n.files().length+pk.files().length});
 // Force each variant, including legacy spell routes when enhanced banks are not selected.
 const targets=JSON.parse(fs.readFileSync('tools/sfx51-targets.json'));
 const used=new Set();
 n.skillOn=0;n.monOn=0;c.WSND.on=false;
 for(const v of [.05,.48,.95]){
  vm.runInContext('Math.random=()=>'+v,c);
  e.length=0;
  for(const type of Object.keys(MT)){
   audio.currentTime+=1;
   SND.FX.hit({type,crit:true,w:'sword',h:MT[type].h});
   SND.FX.die({type,h:MT[type].h});
  }
  for(const k of ['spFireCast','spFireHit','spFarrow','spCharge','spThunder','spHeal'])SND.FX[k]({});
  for(const key of e)if(key in targets)used.add(key);
 }
 assert.equal(used.size,51,JSON.stringify(Object.keys(targets).filter(k=>!used.has(k))));
 console.log('SFX51',used.size);
}
