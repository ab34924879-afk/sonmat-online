// Inject a second writer at storage boundaries of the actual expiry callback.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const part=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>0&&j>i);return html.slice(i,j)};
const code=part('function readBox(raw)','/* b602')+html.match(/function writeBox\(b\)[^\n]+/)[0]+'\n'+part('const delKey=k','/* another tab set')+
`const k=1,DK2=delKey(k);let next=0;writeBox({slots:[{lv:1,nm:'left'},{lv:1,nm:'right'},null]});
localStorage.setItem(DK2,'1.abc|'+delSig(readBox().slots[1]));const R=delOf(k);`+
part("const tick=()=>{if($('slotOv').hidden", 'paint();timers.push')+';tick();readBox().slots';
let fails=0;
for(const mode of ['normal','cancel','renew','replace','other','afterCheck']){
 const db=new Map();let reads=0;
 const store={getItem(k){
   const v=db.get(k)??null;
   if(k==='box'&&++reads===3&&mode==='afterCheck')change(1);
   return v
 },setItem(k,v){db.set(k,v);if(k!=='box:deleted1')return;
   if(mode==='cancel')db.delete('box:delAt1');
   if(mode==='renew')db.set('box:delAt1','9999999999999.new|'+db.get('box:delAt1').split('|')[1]);
   if(mode==='other')change(0);if(mode==='replace')change(1)
 },removeItem:k=>db.delete(k)};
 function change(k){const o=JSON.parse(db.get('box'));o.slots[k]={lv:2,nm:'updated'};db.set('box',JSON.stringify(o))}
 const out=vm.runInNewContext(code,{localStorage:store,SKEY:'box',ACCT:false,$:()=>({hidden:false}),showSlots(){},toast(){},st:{},d:{}});
 const ok=mode==='normal'?!out[1]:mode==='other'?out[0]?.nm==='updated':mode==='replace'||mode==='afterCheck'?out[1]?.nm==='updated':out[1]?.nm==='right'&&(mode!=='renew'||db.get('box:delAt1')?.startsWith('999'));
 console.log(mode,ok?'PASS':'FAIL',out.map(x=>x?.nm));if(!ok)fails++;
}
assert.equal(fails,0);
