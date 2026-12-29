// Only the real receipt code and real browser storage. Local mock page, no server.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const src=slice('const SCROLLDROP={','/* 축복받은 무기·방어구 주문서');
const read=slice('if(SCROLLTEST&&Array.isArray(s.sdrop))','P.hpA=Array.isArray(s.hpA)');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const p=await b.newPage();
  await p.route('**/*',r=>r.fulfill({body:'<!doctype html>',contentType:'text/html'}));
  await p.goto('http://localhost/test');
  const boot=async()=>p.addScriptTag({content:`const ACCT='qa',SLOT=0,SCROLLTEST=true,P={scid:'t'},drops=[],save=()=>localStorage.box=JSON.stringify(P);
    ${src}
    window.S=SCROLLDROP;S.lay=id=>drops.push(id);S.tell=()=>{};
    if(localStorage.box){const s=JSON.parse(localStorage.box);${read}}
    window.result=()=>[P.sdrop?.length||0,P.sgot?.length||0,drops.length];`});
  await boot();
  await p.evaluate(async()=>{const writes=[];for(let i=0;i<256;i++){const id=S.hold('enh');writes.push(S.book.put(id,'enh'));if(i<201&&!S.take(id))throw Error('take')}await Promise.all(writes);save()});
  for(let i=0;i<2;i++){
    await p.reload();await boot();
    const out=await p.evaluate(async()=>{
      const done=new Promise((resolve,reject)=>{const all=S.book.all.bind(S.book);S.book.all=()=>all().then(v=>{setTimeout(resolve,0);return v},reject)});
      S.load();await done;const records=await S.book.all();
      save();return [result(),records.length]
    });
    console.log(i,out);assert.equal(out[0][0],55);assert.equal(out[0][2],55);assert.equal(out[1],55)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
