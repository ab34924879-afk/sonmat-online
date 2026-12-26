// Exact extracted helpers, with an isolated DOM/canvas scheduler fixture.
// No claim of full-game screenshot, GPU, or physical-device performance.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const get=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j).trim()};
const args=process.argv.slice(2);
let F;if(args[0]&&args[0].endsWith('.json'))F=JSON.parse(fs.readFileSync(args[0],'utf8'));
else{const b=fs.readFileSync(path.join(args[0]||'../r12','index.html'),'utf8'),s=fs.readFileSync(path.join(args[1]||'.','index.html'),'utf8');F={hud:{base:get(b,'const icU=','function useHot('),candidate:get(s,'const icU=','function useHot(')},graphics:{gFieldReady13:get(s,'function gFieldReady13(','\n/* painted field props'),gDone:get(s,'function gDone(','\n/* b620'),gStart:get(s,'function gStart(','\n/* one share'),width:get(s,'let pre13=0;const DW=','\n  const dia='),pave:get(s,'if(PV1){g.fillStyle=','\n  for(let j=BJ0;'),baseWidth:get(b,'const DW=BI1-BI0,DEP=','\n  const dia='),basePave:get(b,'if(PV1){g.fillStyle=','\n  for(let j=BJ0;'),warm:get(s,'function warmVeil(','\n/* character select'),baseWarm:get(b,'function warmVeil(','\n/* character select')}}}
let num=0;const eq=(a,b,label)=>{assert.deepEqual(a,b,label);num++};const ok=(a,label)=>{assert(a,label);num++};
function setup(code,on){let writes={html:0,text:0},els=new Map(),slots=[];
 class Node{
  constructor(cls=''){this._txt='';this._html='';this._class=cls;this._title='';this.hidden=false;this.dataset={};this.children=[];this.parentNode=null;this.style={display:'',setProperty:(k,v)=>{this.style[k]=v}};this.classList={toggle:(k,on)=>{const n=new Set(this._class.split(' ').filter(Boolean));on?n.add(k):n.delete(k);this._class=[...n].join(' ')},contains:k=>this._class.split(' ').includes(k)}}
  get className(){return this._class}set className(v){this._class=v}
  get title(){return this._title}set title(v){this._title=String(v)}
  appendChild(e){this.children.push(e);e.parentNode=this;return e}
  prepend(e){this.children.unshift(e);e.parentNode=this;return e}
  replaceWith(e){const p=this.parentNode,i=p.children.indexOf(this);p.children[i]=e;e.parentNode=p}
  get firstChild(){return this.children[0]||null}get lastChild(){return this.children.at(-1)||null}
  get firstElementChild(){return this.firstChild}
  get textContent(){return this._txt}set textContent(v){this._txt=v===null?'':String(v);writes.text++}
  get innerHTML(){return this._html}set innerHTML(v){this._html=String(v);writes.html++;this.children=[];if(v.includes('class="skw"')){const w=this.appendChild(new Node('skw'));w.appendChild(new Node('svg'));const el=w.appendChild(new Node('sks'));el.appendChild(new Node('skn'));el.appendChild(new Node('skm'))}else if(v.includes('<svg'))this.appendChild(new Node('svg'));else if(v)this.appendChild(new Node('txt'))}
  get outerHTML(){return '<svg></svg>'}
  querySelector(sel){const cls=sel[0]==='.'?sel.slice(1):sel;for(const e of this.children){if(e.classList.contains(cls))return e;const v=e.querySelector(sel);if(v)return v}return null}
 }
 const add=(id,cl=[])=>{const b=new Node();els.set(id,b);for(const k of cl)b.appendChild(new Node(k));return b};
 for(let i=0;i<40;i++){const b=add('hot'+i,['hi','hl','n']);b.dataset.hs=String(i);slots.push(b)}
 add('bSpin',['ti']);add('skN');add('spinCd');for(let i=1;i<4;i++)add('bTs'+i,['ti','tn','tc']);
 const P={cls:'mage',hot:Array(40).fill(null),tsk:['sk:main',null,null,null],pot:25,pot0:0,mp:30,skCd:0,cds:{},lv:15};P.hot[0]='sk:main';P.hot[1]='pot';P.hot[2]='sk:test';P.hot[20]='gear';P.tsk[1]='pot';P.tsk[2]='sk:test';P.hot[30]='sk:test';
 const svg=v=>'<svg id="'+v+'"><path/></svg>';
 const SKL={'sk:main':()=>({name:'화염구',short:'화염구',cost:'MP 4',ic:svg('main')}),'sk:test':()=>({name:'서리 화살',short:'서리',cost:'MP 7',ic:svg('test')})};
 const CONS={pot:1},INV={bag:['gear'],eq:{}};
 const c={location:{search:''},R13HUD:on,window:null,document:{createElement:()=>new Node(),querySelectorAll:()=>slots},$:id=>els.get(id),P,SKL,CONS,INV,hotItem:v=>v?SKL[v]?{ic:SKL[v]().ic,n:'',name:SKL[v]().short}:v==='pot'?{ic:svg('pot'),n:P.pot,name:'물약',full:'체력 물약'}:v==='gear'?{ic:svg('gear'),n:INV.bag.includes(v)?'':'0',name:'수련 장검',gear:true}:null:null,knows:()=>true,wsk:'gear',wKind:()=>P.cls==='mage'?'staff':'sword',pc4On:()=>false,HOTPC:{},started:true,WARMED:new Set()};c.window=c;vm.createContext(c);vm.runInContext(code+'\nwindow.renderHot=renderHot;window.renderTs=renderTs;window.skPaint=skPaint;window.slots13=()=>skSlots;',c);
 const view=()=>[...els].map(([id,e])=>{const icon=e.querySelector('.hi')||e.querySelector('.ti'),sk=e.querySelector('.sks'),w=sk&&sk.parentNode,cd=w&&w.classList.contains('cd2');
  return {id,cls:e.className,title:e.title,hidden:e.hidden,nl:e.dataset.nl==null?undefined:String(e.dataset.nl),txt:e.textContent,display:e.style.display,icon:icon&&icon.innerHTML,labels:(['hl','n','tn','tc']).map(k=>{const n=e.querySelector('.'+k);return n&&[n.textContent,n.hidden,n.className]}),sk:w&&w.className,cd:cd?[sk.firstChild.textContent,sk.style['--p']]:null}});
 return {c,P,INV,writes,view,slots,els};
}
const a=setup(F.hud.base,false),b=setup(F.hud.candidate,true),off=setup(F.hud.candidate,false);
function frame(change){for(const q of[a,b,off]){change(q);q.c.renderHot();q.c.skPaint()}eq(b.view(),a.view(),'same visible labels and cooldown');eq(off.view(),a.view(),'rollback visible labels and cooldown')}
frame(()=>{});const first=b.slots[0].querySelector('.sks'),before={a:a.writes.html,b:b.writes.html};
for(let i=0;i<25;i++)frame(q=>{q.P.pot--;q.P.cds['sk:test']=Math.max(0,5-i*.22);q.P.skCd=Math.max(0,3-i*.14);q.P.mp=i%3===0?2:30});
eq(b.writes.html-before.b,0,'consumable counts never rebuild stable SVG');ok(a.writes.html-before.a>=1000,'baseline replaces all shortcut SVGs');ok(b.slots[0].querySelector('.sks')===first,'live cooldown node retained');
frame(q=>{q.P.hot[0]='pot';q.P.hot[2]='sk:main';q.P.tsk[0]='sk:test';q.P.mp=2;q.P.cls='knight'});
ok(b.slots[0].querySelector('.sks')===null,'replaced icon has no stale cooldown');
frame(q=>{q.P.hot[0]='sk:main';q.P.hot[2]='sk:test';q.P.tsk[0]='sk:main';q.P.mp=70;q.P.skCd=0;q.P.cds['sk:test']=0;q.INV.bag=[]});
ok(b.slots[0].querySelector('.sks')!==first,'new skill gets fresh node');
for(const q of[a,b,off]){q.c.renderTs();q.c.skPaint()}eq(b.view(),a.view(),'standalone touch refresh same');
const canvas=()=>({width:100,height:100});let c={window:null,R13GFX:true,G13ARTREV:1,GCK:new Map(),GJOB:{c:canvas()},GPARK:{c:canvas()},GCH:1024,G12VIS:new Set(),GLIM:()=>9,R12GFX:true,GPRE:null};c.window=c;c.gUnpark=()=>{if(c.GPARK)c.GPARK.c.width=c.GPARK.c.height=0;c.GPARK=null};vm.createContext(c);vm.runInContext(F.graphics.gFieldReady13+'\n'+F.graphics.gDone,c);
const old={c:canvas(),rev13:1},aJob=c.GJOB,pJob=c.GPARK;c.GCK.set(0,old);c.gFieldReady13();eq(c.G13ARTREV,2,'art generation advances');ok(c.GCK.get(0)===old&&old.c.width===100,'ready asset does not clear completed visible canvas');eq(aJob.c.width,0,'old in-progress job released');eq(pJob.c.width,0,'old parked job released');
const j={k:0,c:canvas(),D:{cl:1},s:1.7,cx:0,cy:0,rev13:2,art:1};c.gDone(j);eq(c.GCK.get(0).rev13,2,'new generation recorded');eq(old.c.width,0,'old canvas released only after new complete');c.R13GFX=false;c.gFieldReady13();eq(c.GCK.size,0,'rollback clears old ground');
function paintPart(candidate,on){const code=candidate?F.graphics.width+'\n'+F.graphics.pave:F.graphics.baseWidth+'\n'+F.graphics.basePave;
 const ctx={window:{R8PERF:true,R13GFX:on},BI0:0,BI1:40,BJ0:0,BJ1:40,N:40,SLC:10,HW:32,HH:16,OX:1280,PV1:true,ops:[],rT:(i,j,k)=>ctx.ops.push(['rT',i,j,k]),isW:(i,j)=>i>=0&&j>=0&&i<40&&j<40&&(i+j)%4!==0,id:(i,j)=>j*40+i,pv:(i,j)=>((i+j)%5===0),g:{beginPath:()=>ctx.ops.push(['begin']),moveTo:(...v)=>ctx.ops.push(['m',...v]),lineTo:(...v)=>ctx.ops.push(['l',...v]),closePath:()=>ctx.ops.push(['close']),fill:v=>ctx.ops.push(['fill',v])}};
 vm.createContext(ctx);vm.runInContext('window.run=function*(){'+code+'\nreturn Array.from(dep)}',ctx);const it=ctx.window.run();let n=0,r;while(!(r=it.next()).done)n++;return{n,dep:r.value,ops:ctx.ops}}
const base=paintPart(false,false),newp=paintPart(true,true),rb=paintPart(true,false);eq(Array.from(newp.dep),Array.from(base.dep),'water depth unchanged');eq(newp.ops,base.ops,'same seeded iteration and paving commands');eq(rb.n,0,'rollback no new yields');ok(newp.n>=40,'additional prepass yields');eq(rb.ops,base.ops,'rollback command sequence');
function warmQA(code,on){let callbacks=[],clock=0,work=[],counts=[],WARMED=new Set();const ov={hidden:true,classList:{remove(){},add(){}},querySelector:()=>({style:{}})};const c={window:null,R13GFX:on,started:true,WARMED,warmOK:()=>true,warmRun:null,typesNear:()=>Array.from({length:5},(_,i)=>['m'+i,30]),$:()=>ov,performance:{now:()=>clock},warmOne:it=>{if(!WARMED.has(it[0])){WARMED.add(it[0]);work.push(it[0]);clock+=8}return true},requestAnimationFrame:f=>callbacks.push(f),setTimeout:()=>{}};c.window=c;vm.createContext(c);vm.runInContext(code,c);c.warmVeil(0,0);while(callbacks.length){let x=work.length;callbacks.shift()();counts.push(work.length-x);clock+=16}return {work,counts}}
const w0=warmQA(F.graphics.baseWarm,false),w1=warmQA(F.graphics.warm,true),w2=warmQA(F.graphics.warm,false);eq(w1.work,w0.work,'same 3D still art and order');ok(w1.counts.every(x=>x<=1),'one newly baked still per callback while playing');eq(w2,w0,'old warm behavior on rollback');
console.log(JSON.stringify({status:'PASS',assertions:num,oldIconRebuilds:a.writes.html-before.a,newIconRebuilds:b.writes.html-before.b,stableCountUpdateRebuilds:0,prepassYields:newp.n}));
