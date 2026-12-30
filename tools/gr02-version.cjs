// node tools/gr02-version.cjs [index.html] — local in-memory storage only.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const a=html.indexOf('const CLOUD=(()=>{'),b=html.indexOf('if(CLOUD.S&&CLOUD.S.id!==ACCT)',a);
assert(a>=0&&b>a);
function make(){
  const cache=new Map([['af-cbase:u','v1'],['box:u','new local'],['af-cdirty:u','1']]);
  const ls={getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,String(v)),removeItem:k=>cache.delete(k)};
  const plan=[],writes=[];
  const mock=async(url,opt)=>{
    assert.match(url,/documents\/saves\/uid/);
    if(opt.method==='PATCH')writes.push(opt.body);
    assert(plan.length,'unexpected request');
    return plan.shift();
  };
  const api=vm.runInNewContext(html.slice(a,b).replace('return{on,grab','return{hashForQA:hash,on,grab')+';({CLOUD})',{
    localStorage:ls,sessionStorage:{getItem:()=>JSON.stringify({id:'u',uid:'uid',tok:'fake',exp:1e15})},
    SKEY0:'box',SLOT:0,FB:{apiKey:'fake',projectId:'mock'},fetch:mock,AbortSignal,
    setInterval(){},clearTimeout(){},addEventListener(){}
  });
  return {cache,plan,writes,C:api.CLOUD};
}
const doc=v=>({ok:true,json:async()=>({updateTime:v,fields:{data:{stringValue:'old'}}})});
const denied={ok:false,status:412,json:async()=>({error:{status:'FAILED_PRECONDITION'}})};
(async()=>{
  for(const mode of ['check','sync','push'])for(const legacy of [false,true]){
    const {cache,C,plan,writes}=make();
    const h=C.hashForQA('old');
    cache.set('af-ctry:u'+(legacy?'':':0'),JSON.stringify([h+(legacy?'':'|v1')]));
    if(mode==='push')plan.push(denied);plan.push(doc('v2'));if(mode!=='check')plan.push({ok:false,status:503,json:async()=>({})});
    if(mode==='check')assert.equal(await C.check(),null);
    if(mode==='sync')assert.equal(await C.sync('u'),'pending'); // the upload returned HTTP 503
    if(mode==='push')assert.equal(await C.push(false,true),false);
    const before=writes.length;assert.equal(before,{check:0,sync:1,push:2}[mode]);assert.equal(cache.get('af-cbase:u'),'v2');
    plan.push(doc('v3'));
    const remote=await C.check();
    console.log({mode,legacy,conflict:remote?.ut,base:cache.get('af-cbase:u')});
    assert.equal(remote?.ut,'v3');assert.equal(cache.get('af-cbase:u'),'v2');
    assert.equal(await C.push(false,true),false);assert.equal(writes.length,before);
    assert.equal(cache.get('box:u'),'new local');
  }
})().catch(e=>{console.error(e);process.exitCode=1});
