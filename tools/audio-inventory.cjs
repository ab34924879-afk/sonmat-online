// Enumerate default SFX preloads and representative music routes. No network or playback.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const segment=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)};
const engine=segment('const MT={','/* monster HP:')+segment('const ABYSS=','const PKD=')+segment('const SND=(()=>','let gfxLock=');
const noop=()=>{};
for(const mobile of [false,true]){
 const c={fetch:async()=>({ok:false}),location:{search:process.env.SOUND_TEST_QUERY||'',protocol:'https:'},window:null,matchMedia:()=>({matches:mobile}),URLSearchParams,localStorage:{getItem:()=>null},document:{addEventListener:noop},addEventListener:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,navigator:{},P:{x:0,y:0},mobs:[],DLAY:0,started:false,FEEL2:{s:1,rate:()=>1},console,performance};
 c.window=c;vm.createContext(c);
 for(const f of ['snd2','mobatk','wepsnd','nwsnd','pack1'])vm.runInContext(fs.readFileSync('fieldfx/'+f+'.js','utf8'),c);
 const source=engine.replace('return{leave,init',`return{inventory(){
 ${segment("const names=['hit_crit']",'/* b355:')}
 ${segment('const jobs=new Map();\n      for(const n of names)','const queue=jobs.entries();')}
 return {ext,playURL,urls:[...jobs.values()],sfx:[...jobs.values()].map(x=>x.split('?')[0]),BGM};
 },leave,init`);
 vm.runInContext(source+';window.out=SND.inventory()',c);
 const replaced=Object.keys(JSON.parse(fs.readFileSync('tools/sfx83.json','utf8'))).sort();
 const loaded=Array.from(c.out.urls).filter(x=>x.endsWith('?v=sfx83-r1')).map(x=>x.split('?')[0]).sort();
 assert.deepStrictEqual(loaded,replaced);
 assert.equal(loaded.length,83);
 const plan=Object.keys(JSON.parse(fs.readFileSync('tools/targets32.json','utf8'))).sort();
 const voiceFiles=Array.from(c.out.urls).filter(x=>x.endsWith('?v=voice659-r2')).map(x=>x.split('?')[0]).sort();
 assert.deepStrictEqual(voiceFiles,plan.filter(x=>x.endsWith('.wav')));
 const archived=JSON.parse(fs.readFileSync('rights/fallback32.json','utf8'));
 assert.equal(Object.keys(archived).length,30);
 for(const [src,dest] of Object.entries(archived)){
  for(const query of ['','?v=1','?v=2'])assert.equal(c.out.playURL(src+query),dest+'?v=verified32-r1');
  assert(fs.existsSync(dest));assert(!archived[dest]);
 }
 const pk=c.PACK1;
 // Pending approval of generated music, the game plays the songs of the live build.
 assert.equal(pk.login,false);assert.equal(pk.nine.on,false);
 const music=new Set(Object.values(c.out.BGM));
 for(const [k,z] of [['town','여명'],['town','솔빛'],['town','붉은모래'],['town','서리'],['plains',''],['dungeon',''],['harbor',''],['ember','']])music.add(pk.nine.pick(k,z,{P:c.P,mobs:[],lay:0,now:10})||c.out.BGM[k]);
 for(const k of ['town','sea','volcano','desert','orc'])music.add(pk.nine.pick(k,'',{P:c.P,mobs:[],lay:0,now:10})||c.out.BGM[k]);
 const scoreFiles=[...music].filter(t=>c.out.ext(t)==='.mp3?v=score32-r1').map(t=>'audio/bgm/'+t+'.mp3').sort();
 assert.deepStrictEqual(scoreFiles,plan.filter(x=>x.endsWith('.mp3')));
 const paths=[...new Set([...c.out.sfx,...[...music].map(t=>'audio/bgm/'+t+'.mp3')])].sort();
 for(const p of paths)assert(fs.existsSync(p),p);
 console.log(JSON.stringify({mobile,paths}));
}
