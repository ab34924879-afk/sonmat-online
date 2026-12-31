// Inject a second tab while the outgoing hero is serialized, including the
// storage warning wrapper. The game saves normally except for the hero fixture.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const part=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i,a);return html.slice(i,j)};
const saveLine=html.match(/^function save\(\)\{if\(SLOT[^\n]+/m)[0];
const a=saveLine.indexOf('({hot:P.hot'),b=saveLine.indexOf('}});',a);
assert(a>0&&b>a);
const save=saveLine.slice(0,a)+'fixture'+saveLine.slice(b+3);
const code=part('function readBox(raw)','/* b602')+part('function writeBox(b)','/* B-319: one character')+
  part('const TAB=(()=>{','/* cloud save:')+part('{const put=writeBox;',"$('codeX').onclick")+
  (html.includes('function writeHero(hero)')?part('function writeHero(hero)','function save(){if(SLOT'):'')+
  save+';({save,TAB})';
let passed=0;
for(let slot=0;slot<3;slot++)for(const op of ['delete','replace','other','takeover','normal','busy']){
  const key='box',other=(slot+1)%3,slots=[null,null,null];slots[slot]={lv:1,nm:'first',gold:100};
  const initial=JSON.stringify({v:2,slots}),d=new Map([[key,initial]]);
  const localStorage={getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)};
  let once=false,marks=0;
  function race(){
    if(once&&op!=='busy')return;once=true;
    const c=JSON.parse(d.get(key));
    if(op==='delete')c.slots[slot]=null;
    if(op==='replace')c.slots[slot]={lv:1,nm:'new',gold:777};
    if(op==='other'||op==='busy')c.slots[other]={lv:1,nm:'other',gold:1+(c.slots[other]?.gold||0)};
    if(op==='takeover')d.set('af-tab:qa:'+slot,'later');
    d.set(key,JSON.stringify(c));
  }
  const fixture={lv:1,nm:'first',gold:200,hot:{toJSON(){race();return []}}};
  const {save,TAB}=vm.runInNewContext(code,{ACCT:'qa',SKEY:key,SLOT:slot,window:{},fixture,localStorage,addEventListener(){},CLOUD:{mark(){marks++},storeBox(raw,can){if(can&&!can())return false;localStorage.setItem(key,raw);return true}},toast(){},log(){}});
  const saved=save(),now=JSON.parse(d.get(key)).slots,ok=['normal','other'].includes(op);
  const fine=once&&!!saved===ok&&marks===+ok&&now[slot]?.gold===(ok?200:op==='replace'?777:op==='delete'?undefined:100)&&
    (op!=='other'||now[other]?.gold===1)&&(op!=='busy'||now[other]?.gold>0)&&TAB.lost===['delete','replace','takeover'].includes(op);
  if(fine)passed++;else console.log('NG',slot,op,{saved,marks,now,lost:TAB.lost});
}
console.log(passed+'/18');process.exitCode=passed===18?0:1;
