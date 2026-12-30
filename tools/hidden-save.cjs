// Local storage only. A blank tab must not flush pending progress from another tab.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const a=html.indexOf('const CLOUD=(()=>{'),b=html.indexOf('if(CLOUD.S&&CLOUD.S.id!==ACCT)',a);
assert(a>=0&&b>a);
function make(slot){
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
    SKEY0:'box',SLOT:slot,FB:{apiKey:'fake',projectId:'mock'},fetch:mock,AbortSignal,
    setInterval(){},setTimeout(){return 1},clearTimeout(){},addEventListener(){}
  });
  return {cache,plan,writes,C:api.CLOUD};
}
(async()=>{
  for(const slot of [null,0])for(const own of [false,true]){
    const {C,plan,writes,cache}=make(slot);
    plan.push({ok:true,json:async()=>({updateTime:'v2'})});
    if(own)C.mark();
    await C.flushHidden();
    const expected=slot!==null||own;
    assert.equal(writes.length,Number(expected));
    assert.equal(cache.get('af-cbase:u'),expected?'v2':'v1');
    assert.equal(cache.get('af-cdirty:u'),expected?undefined:'1');
    if(slot===null && own){
      cache.set('box:u','other progress');cache.set('af-cdirty:u','1');
      await C.flushHidden();assert.equal(writes.length,1);
    }
    console.log({slot,own,writes:writes.length});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
