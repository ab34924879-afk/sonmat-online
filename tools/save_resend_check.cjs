/* 저장과 다시 보내기 시험 (B-349): 끊김, 503, 늦은 답, 사라진 답, 공간 부족, 오프라인 진행, 계정 바꿈에서 진행이 남고 두 번 반영되지 않는지.
   GPT의 GR-06 검수기를 옮긴 것. 가짜 서버와 가짜 저장소만 씀. 쓰는 법: node tools/save_resend_check.cjs [index.html] */
async function suite(src){
const make=Function('env','with(env){'+src+';return {c:CLOUD,readBox,save,writeBox}}')
const results=[],check=(v,m)=>{if(!v)throw Error(m)}
const key='box:aaa',flag='af-cdirty:aaa',base='af-cbase:aaa'
const initial=JSON.stringify({v:2,slots:[{lv:5,gold:50},{lv:8,gold:100},{lv:4,gold:40}]})
const gold=x=>JSON.parse(x).slots[1]?.gold??null
const drain=async()=>{for(let i=0;i<50;i++)await Promise.resolve()}
async function test(name,fn){
let remote=initial,ver=1,fail='',fault='',release,patches=0,commits=0,events=[],now=0
const db=new Map([[key,initial],[base,'1'],['af-grow:aaa','known']])
const storage=m=>({getItem:k=>m.get(k)??null,setItem(k,v){if(k===fault)throw Error('quota');m.set(k,String(v))},removeItem:k=>m.delete(k)})
const ls=storage(db)
const wait=()=>new Promise(r=>release=r)
const response=(data,status=200)=>({status,ok:status<300,json:async()=>data})
const fetch=async(url,opt)=>{
 const mode=fail
 if(url.includes('securetoken.')){await wait();return response({id_token:'renewA',refresh_token:'ra',expires_in:3600})}
 if(url.includes('identitytoolkit.'))return response({localId:'a',idToken:'A',refreshToken:'ra',expiresIn:3600})
 if(!url.includes('/saves/a'))throw Error('unexpected url')
 const doc=()=>({fields:{data:{stringValue:remote}},updateTime:String(ver)})
 if(opt.method!=='PATCH'){const snap=doc();if(mode==='slowRead')await wait();if(mode==='readFail')throw TypeError('offline');return response(snap)}
 patches++
 const raw=JSON.parse(opt.body).fields.data.stringValue
 if(mode==='offline')throw TypeError('offline')
 if(mode==='503')return response({},503)
 if(mode==='timeout'||mode==='slow'){check(opt.signal.ms===20000,'deadline');await wait();if(mode==='timeout')throw Object.assign(Error(),{name:'TimeoutError'})}
 if(!url.endsWith('updateTime='+ver))return response({error:{status:'FAILED_PRECONDITION'}},409)
 remote=raw;ver++;commits++
 const ack=doc()
 if(mode==='lost')throw TypeError('response lost')
 if(mode==='late')await wait()
 return response(ack)
}
function open(kind='game'){
 const sm=new Map([['af-acct','aaa'],['af-slot','1']])
 if(kind==='off')sm.set('af-offline','1')
 else if(kind!=='login')sm.set('af-cloud',JSON.stringify({id:'aaa',uid:'a',tok:'A',rt:'ra',exp:kind==='expired'?0:Date.now()+3600000}))
 const timers=new Map(),ui={},ev={};let seq=0
 const env={SKEY0:'box',SKEY:key,SLOT:kind==='login'?null:1,ACCT:kind==='login'?null:'aaa',FB:{apiKey:'mock',projectId:'mock'},localStorage:ls,sessionStorage:storage(sm),fetch,AbortSignal:{timeout:ms=>({ms})},setInterval(){},setTimeout(f,t){timers.set(++seq,[now+t,f]);return seq},clearTimeout:i=>timers.delete(i),addEventListener:(k,f)=>ev[k]=f,window:{},navigator:{userAgent:''},matchMedia:()=>({matches:false}),document:{hidden:false},$:k=>ui[k]??={},started:true,SND:{play(){}},toast:m=>events.push(m),hardReload:()=>events.push('reload'),INV:{bag:['x']},GROW:{save:(l,x)=>x},DLAY:0,P:{nm:'mock',cls:'elf',lv:8,hp:20,mp:5,hpP:[],gold:101,bank:37,store:['item'],x:3,y:5,fx:1,fy:0,learn:[],pot:4}}
 async function tick(ms){let end=now+ms;await drain();for(;;){const a=[...timers].sort((a,b)=>a[1][0]-b[1][0])[0];if(!a||a[1][0]>end)break;timers.delete(a[0]);now=a[1][0];a[1][1]();await drain()}now=end}
 return {...make(env),env,sm,ev,tick,click:(id='escOut')=>ui[id].onclick()}
}
async function login(){const {c}=open('login');await c.auth('signInWithPassword','aaa','fake');return c.sync('aaa')}
function restored(n){check(gold(remote)===n&&db.get(key)===remote&&!db.has(flag)&&db.get(base)===String(ver),'not restored '+gold(db.get(key))+'/'+gold(remote));const slots=open().readBox().slots;check(slots[0].gold===50&&slots[2].gold===40&&slots[1].gold===n&&slots[1].store.includes('gold:37'),'slot data')}
let error
try{await fn({open,login,restored,db,set mode(v){fail=v},set quota(v){fault=v},resume:()=>release(),change:()=>{remote=initial.replace('100','999');ver++},count:()=>commits,events})}catch(e){error=e.message}
results.push({name,pass:!error,error,patches,commits,local:gold(db.get(key)),remote:gold(remote),dirty:db.has(flag)})
}
for(const mode of ['offline','503','timeout','late','slow','lost'])for(const id of ['escOut','escQuit','escChar']){
await test(id+' '+mode,async s=>{
 const g=s.open();s.mode=mode;g.click(id);await g.tick(3499)
 const delay=['timeout','slow','late'].includes(mode)
 if(delay)check(!s.events.includes('reload'),'early')
 await g.tick(1800)
 check(s.events.includes('reload')&&s.db.has(flag)&&gold(s.db.get(key))===101&&s.events.some(x=>x.includes('인터넷')),'pending')
 check(g.sm.has('af-acct')===(id!=='escOut'),'session')
 if(mode==='timeout')await g.tick(14701)
 s.mode='';if(delay){s.resume();await drain()}
 await s.login();s.restored(101);check(s.count()===1,'duplicate commit')
})}
await test('online retry',async s=>{const g=s.open();s.mode='503';g.save();await g.tick(8000);check(g.c.pending,'lost');s.mode='';g.ev.online();await g.tick(1500);s.restored(101);check(s.count()===1,'duplicate')})
await test('offline login progress',async s=>{const g=s.open('off');g.click();await g.tick(500);await s.login();s.restored(101)})
for(const k of [flag,key])for(const id of ['escOut','escQuit','escChar'])await test('quota '+k+' '+id,async s=>{const g=s.open();s.quota=k;g.click(id);await g.tick(5500);check(g.env.started&&g.sm.has('af-acct')&&!s.events.includes('reload')&&s.db.get(key)===initial&&!s.db.has(flag),'exit not blocked');s.quota='';g.env.P.gold=102;g.click(id);await g.tick(600);await s.login();s.restored(102)})
await test('lost ack then newer progress',async s=>{const g=s.open();g.save();s.mode='lost';await g.c.push();g.env.P.gold=102;g.save();s.mode='';await s.login();s.restored(102)})
await test('second failure then login',async s=>{const g=s.open();g.save();s.mode='503';check(await s.login()==='pending'&&s.db.has(flag),'pending');s.mode='';await s.login();s.restored(101)})
await test('failed pull',async s=>{const g=s.open();g.save();s.mode='readFail';await s.login().then(()=>{throw Error('miss')},()=>{});check(s.db.has(flag),'lost');s.mode='';await s.login();s.restored(101)})
await test('delayed ack after new login',async s=>{const g=s.open();s.mode='late';g.save();const p=g.c.push();await drain();g.env.P.gold=102;g.save();g.c.out();s.mode='';await s.login();s.resume();await p;s.restored(102)})
await test('concurrent save during read',async s=>{const g=s.open();g.save();s.mode='slowRead';const p=s.login();await drain();g.env.P.gold=102;g.save();s.mode='';s.resume();await p;s.restored(102)})
await test('remote conflict backup',async s=>{const g=s.open();g.save();s.change();await s.login();check(gold(s.db.get(key+':backup'))===101&&gold(s.db.get(key))===999&&!s.count(),'backup')})
await test('backup quota',async s=>{const g=s.open();g.save();s.change();s.quota=key+':backup';await s.login().catch(()=>{});check(gold(s.db.get(key))===101&&s.db.has(flag)&&!s.count(),'backup quota')})
await test('refresh after account change',async s=>{const g=s.open('expired');g.save();const p=g.c.push();await drain();g.c.out();g.c.adopt('bbb',{localId:'b',idToken:'B',refreshToken:'rb',expiresIn:3600});s.resume();await p;check(g.c.S.tok==='B'&&s.db.has(flag),'foreign token');await s.login();s.restored(101)})
await test('late read after logout',async s=>{const g=s.open();g.save();s.mode='slowRead';const p=g.c.sync('aaa');await drain();g.c.out();s.mode='';s.resume();await p.catch(()=>{});check(s.db.has(flag)&&gold(s.db.get(key))===101,'lost');await s.login();s.restored(101)})
await test('missing receipt storage then recovery',async s=>{const g=s.open();g.save();s.quota='af-ctry:aaa:1';s.mode='lost';await g.c.push();g.env.P.gold=102;g.save();s.mode='';s.quota='';await s.login();s.restored(102)})
await test('abort before server then fresh login wins',async s=>{const g=s.open();g.save();s.mode='slow';const p=g.c.push();await drain();g.env.P.gold=102;g.save();g.c.out();s.mode='';await s.login();s.resume();await p;s.restored(102);check(s.count()===1,'late overwrite')})
await test('two saves in flight',async s=>{const g=s.open();g.save();s.mode='late';const p=g.c.push();await drain();g.env.P.gold=102;g.save();const q=g.c.push();s.mode='';s.resume();await Promise.all([p,q]);s.restored(102)})
await test('slot deleted offline',async s=>{const g=s.open('off');const b=g.readBox();b.slots[1]=null;g.writeBox(b);g.c.mark();await s.login();check(!openSlot(s.db.get(key))&&!s.db.has(flag)&&s.count()===1,'resurrection');function openSlot(x){return JSON.parse(x).slots[1]}})
await test('foreign tab owns hero',async s=>{const g=s.open();s.open();g.click();await g.tick(5500);check(!s.events.includes('reload')&&!s.count()&&s.db.get(key)===initial,'ownership')})
await test('conflict on replay',async s=>{const g=s.open();g.save();s.change();let conflict=false;g.c.hooks.conflict=()=>conflict=true;await g.c.push();check(conflict&&g.c.pending&&!s.count(),'conflict');await g.c.grab();check(gold(s.db.get(key+':backup'))===101&&gold(s.db.get(key))===999,'backup')})
await test('lost ack online retry',async s=>{const g=s.open();g.save();s.mode='lost';await g.c.push();s.mode='';g.ev.online();await g.tick(1500);s.restored(101);check(s.count()===1,'duplicate commit')})
await test('read changed six times',async s=>{const g=s.open();g.save();s.mode='slowRead';const p=s.login().catch(e=>e.message);await drain();for(let i=0;i<6;i++){g.env.P.gold++;g.save();s.resume();await drain()}check(await p==='SYNC_BUSY'&&s.db.has(flag),'busy');s.mode='';await s.login();s.restored(107)})
/* B-232: 되돌릴 수 없는 일(강화, 장비 줍기, 전직, 레벨)은 1초 안에 보냄 */
await test('urgent save goes out within a second',async s=>{const g=s.open();g.save();g.c.soon();await g.tick(3100);s.restored(101);check(s.count()===1,'count')})
await test('plain save still waits',async s=>{const g=s.open();g.save();await g.tick(7900);check(!s.count(),'early');await g.tick(200);s.restored(101)})
await test('run of urgent saves shares writes',async s=>{const g=s.open();for(let i=0;i<10;i++){g.env.P.gold=101+i;g.save();g.c.soon();await g.tick(100)}await g.tick(9000);s.restored(110);check(s.count()<=2,'writes '+s.count())})
await test('urgent save refused is asked again',async s=>{const g=s.open();s.mode='503';g.save();g.c.soon();await g.tick(3100);check(g.c.pending&&!s.count(),'sent');s.mode='';await g.tick(6000);s.restored(101);check(s.count()===1,'duplicate')})
await test('urgent save offline stops asking',async s=>{const g=s.open();s.mode='offline';g.save();g.c.soon();await g.tick(60000);check(g.c.pending,'lost');s.mode='';g.ev.online();await g.tick(1500);s.restored(101)})
await test('urgent with nothing new sends nothing',async s=>{const g=s.open();g.c.soon();await g.tick(9000);check(!s.count(),'sent')})
await test('urgent answer lost then asked again',async s=>{const g=s.open();g.save();s.mode='lost';g.c.soon();await g.tick(3100);s.mode='';await g.tick(6000);s.restored(101);check(s.count()===1,'duplicate commit')})
await test('sign-out during the retry wait',async s=>{const g=s.open();s.mode='503';g.save();g.c.soon();await g.tick(3100);g.c.out();s.mode='';await g.tick(20000);check(!s.count(),'sent after sign-out');await s.login();s.restored(101)})
return results}
const fs=require('fs'),path=require('path'),page=fs.readFileSync(process.argv[2]||path.join(__dirname,'../index.html'),'utf8');
/* 화면 없이 저장 부분만 떼어 돌림 */
const a=page.split(/\r?\n/),at=(s,from=0)=>{const i=a.findIndex((l,k)=>k>=from&&l.startsWith(s));if(i<0)throw Error('찾지 못함: '+s);return i};
const seg=(s,e,plus=0)=>{const i=at(s);return a.slice(i,at(e,i)+plus)};
const src=[...seg('function readBox(raw)','/* cloud save: Firebase'),...seg('const CLOUD=(()=>{','if(CLOUD.S&&CLOUD.S.id!==ACCT)',1),...seg('function writeHero(hero)','function save()',1),...seg('function saveBeforeExit()',"$('escOut').onclick",1),...seg("$('escChar').onclick",'',1)].join('\n');
;(async()=>{const r=await suite(src);for(const t of r)if(!t.pass)console.log('실패',t.name,t.error);const n=r.filter(t=>t.pass).length;console.log(n+'/'+r.length);process.exitCode=n==r.length?0:1})().catch(e=>{console.error(e);process.exitCode=1})
