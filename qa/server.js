/* 검수 전용: 페이지 안에서만 도는 가짜 서버 (?srv=local) + 통신 감시와 장애 흉내 (두 방식 공통)
   - local: 로그인, 저장, 실시간 접속 요청을 모두 이 파일이 대신 답합니다. 진짜 서버로는 한 건도 나가지 않습니다.
   - test : 시험 서버(sonmat-test)로만 나갑니다. 정식 서버(sonmat-online) 주소가 보이면 막고 기록합니다. */
(()=>{
const LOCAL=window.QA_SRV!='test',LS=localStorage,DBK='qa-db',rf=window.fetch.bind(window),RES=window.EventSource;
const Q=window.QANET={local:LOCAL,fault:'',delay:0,sent:0,failed:0,blocked:[],lat:[],log:[],es:new Set(),bots:new Map()};
const db=()=>{try{return JSON.parse(LS.getItem(DBK)||'')||{}}catch(e){return{}}},put=o=>LS.setItem(DBK,JSON.stringify(o));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const J=(c,o)=>new Response(JSON.stringify(o),{status:c,headers:{'Content-Type':'application/json'}});
const tm=()=>{const o=db();o.clk=(o.clk||0)+1;put(o);return new Date(1.7e12+o.clk*1000).toISOString()};
const note=(k,ms)=>{Q.log.push({at:Date.now(),k,ms});if(Q.log.length>200)Q.log.shift()};
const GAME=/googleapis\.com$|firebaseio\.com$|firebasedatabase\.app$|cloudfunctions\.net$|firebaseapp\.com$/,FONT=/^fonts\./;
/* 정식 서버로 가는 길은 두 방식 모두 막음 */
const live=u=>/sonmat-online/.test(u.host)&&!/github\.io$/.test(u.host)||/\/projects\/sonmat-online\b/.test(u.pathname)||(u.searchParams.get('key')||'')==window.QA_LIVEKEY;
const emit=(type,path,data)=>{for(const e of Q.es)e._ev(type,{path,data})};
const other=(p,b)=>{/* 다른 모험가(시험용 허수아비)에게 온 파티 신청에 답함 */
  if(b&&b.pi&&Q.bots.has(b.pi))setTimeout(()=>{const t=Q.bots.get(b.pi);if(!t||Q.fault)return;t.v.pa=(Q.me&&Q.me.pa)||Q.uid;t.v.t=Date.now();emit('patch','/'+b.pi,{pa:t.v.pa,t:t.v.t})},700)};
async function local(u,o){const body=o.body?String(o.body):'',m=(o.method||'GET').toUpperCase(),p=u.pathname;
  if(u.host=='identitytoolkit.googleapis.com'){const op=p.split(':').pop(),b=JSON.parse(body||'{}'),d=db();d.users=d.users||{};
    const tok=x=>({localId:x.uid,idToken:'qa.'+x.uid,refreshToken:'qa.'+x.uid,expiresIn:'3600'});
    if(op=='signUp'){if(d.users[b.email])return J(400,{error:{message:'EMAIL_EXISTS'}});const x=d.users[b.email]={uid:'qa'+Math.random().toString(36).slice(2,12),pw:b.password};put(d);return J(200,tok(x))}
    if(op=='signInWithPassword'){const x=d.users[b.email];return x&&x.pw===b.password?J(200,tok(x)):J(400,{error:{message:'INVALID_LOGIN_CREDENTIALS'}})}
    if(op=='update'){const id=String(b.idToken||'').slice(3),x=Object.values(d.users).find(x=>x.uid==id);if(!x)return J(400,{error:{message:'INVALID_ID_TOKEN'}});x.pw=b.password;put(d);return J(200,tok(x))}
    return J(400,{error:{message:'QA_UNSUPPORTED '+op}})}
  if(u.host=='securetoken.googleapis.com'){const r=new URLSearchParams(body).get('refresh_token')||'';return J(200,{id_token:r,refresh_token:r,expires_in:'3600'})}
  if(u.host=='firestore.googleapis.com'){const uid=p.split('/').pop(),d=db();
    if(p.includes('/growth/'))return J(200,{fields:{seed:{stringValue:'qa-seed'}}});
    if(!p.includes('/saves/'))return J(404,{error:{status:'NOT_FOUND',message:'none'}});
    d.saves=d.saves||{};const c=d.saves[uid];
    if(m=='GET')return c?J(200,{fields:{data:{stringValue:c.raw},id:{stringValue:c.id}},updateTime:c.ut}):J(404,{error:{status:'NOT_FOUND',message:'none'}});
    const w=u.searchParams.get('currentDocument.updateTime'),x=u.searchParams.get('currentDocument.exists');
    if(w&&(!c||c.ut!=w)||x=='false'&&c)return J(400,{error:{status:'FAILED_PRECONDITION',message:'stale'}});
    const f=JSON.parse(body).fields,ut=tm(),d2=db();d2.saves=d2.saves||{};d2.saves[uid]={raw:f.data.stringValue,id:f.id&&f.id.stringValue,ut};put(d2);return J(200,{updateTime:ut})}
  if(/firebasedatabase\.app$/.test(u.host)){const a=p.replace(/\.json$/,'').split('/').filter(Boolean),b=body?JSON.parse(body):null;
    if(a[0]=='pres'&&a.length>=4){Q.uid=a[3];if(m=='PUT')Q.me=b;else if(m=='PATCH')Q.me=Object.assign(Q.me||{},b);else if(m=='DELETE')Q.me=null;other(a[3],b)}return J(200,b||{})}
  return J(503,{error:{message:'QA_BLOCKED'}})}
window.fetch=async(inp,o={})=>{let u;try{u=new URL(typeof inp=='string'?inp:inp.url||String(inp),document.baseURI)}catch(e){return rf(inp,o)}
  if(live(u)){Q.blocked.push(u.host+u.pathname.slice(0,60));throw new TypeError('QA: 정식 서버 접속을 막았습니다')}
  if(!GAME.test(u.host)||FONT.test(u.host))return rf(inp,o);
  Q.sent++;const t=performance.now(),kind=/identity|securetoken/.test(u.host)?'로그인':/firestore/.test(u.host)?'저장':'실시간';
  const stop=()=>new Promise((_,no)=>{const s=o.signal;if(s){if(s.aborted)no(s.reason);else s.addEventListener('abort',()=>no(s.reason))}});
  try{
    if(Q.fault=='offline')throw new TypeError('Failed to fetch');
    if(Q.fault=='hang')return await stop();
    if(Q.delay)await wait(Q.delay);
    const r=LOCAL?await local(u,o):await rf(inp,o);
    if(Q.fault=='lose'){throw new TypeError('Failed to fetch')}/* 서버는 받았지만 답이 사라짐 */
    const ms=performance.now()-t;if(!LOCAL||Q.delay){Q.lat.push(ms);if(Q.lat.length>400)Q.lat.shift()}note(kind+' '+r.status,Math.round(ms));if(LOCAL&&!r.ok&&window.QA_LOG)QA_LOG.fail(u.href,'가짜 서버 응답 '+r.status);return r}
  catch(e){Q.failed++;note(kind+' 실패');if(window.QA_LOG&&(LOCAL||Q.fault))QA_LOG.fail(u.href,String(e&&e.message||e).slice(0,80),Q.fault);throw e}};
if(navigator.sendBeacon){const sb=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=(u,d)=>GAME.test(new URL(u,document.baseURI).host)?false:sb(u,d)}
if(LOCAL){
  window.EventSource=class extends EventTarget{constructor(u){super();this.url=String(u);this.readyState=0;this.onerror=null;
      setTimeout(()=>{if(this.readyState==2)return;if(Q.fault){this._fail();return}this.readyState=1;Q.es.add(this);this.dispatchEvent(new Event('open'));const all={};for(const[k,b]of Q.bots)all[k]=b.v;this._ev('put',{path:'/',data:Object.keys(all).length?all:null})},30)}
    _ev(t,d){if(this.readyState==1&&!Q.fault)this.dispatchEvent(new MessageEvent(t,{data:JSON.stringify(d)}))}
    _fail(){this.readyState=2;Q.es.delete(this);const e=new Event('error');this.dispatchEvent(e);if(this.onerror)this.onerror(e)}
    close(){this.readyState=2;Q.es.delete(this)}};
  setInterval(()=>{for(const e of Q.es)e._ev('keep-alive',null)},15000);
}else if(RES)window.EventSource=class extends RES{constructor(u,o){const x=new URL(u,document.baseURI);if(live(x)){Q.blocked.push(x.host);throw new TypeError('QA: 정식 서버 접속을 막았습니다')}super(u,o)}};
/* 허수아비 모험가: 파티 창과 이름표, HP바 확인용. 가짜 서버에서만 */
Q.addBot=(id,v)=>{if(!LOCAL)return false;const b={v:Object.assign({n:id,pa:'',h:100,c:'knight',g:'m',l:10,eq:{},x:0,y:0,fx:1,fy:0,a:'',ak:0,t:Date.now()},v)};Q.bots.set(id,b);emit('put','/'+id,b.v);return true};
Q.setBot=(id,v)=>{const b=Q.bots.get(id);if(!b)return;Object.assign(b.v,v,{t:Date.now()});emit('patch','/'+id,Object.assign({},v,{t:b.v.t}))};
Q.delBot=id=>{Q.bots.delete(id);emit('put','/'+id,null)};
setInterval(()=>{for(const[id,b]of Q.bots){b.v.t=Date.now();emit('patch','/'+id,{x:b.v.x,y:b.v.y,h:b.v.h,t:b.v.t})}},3000);
Q.setFault=f=>{Q.fault=f||'';if(f)for(const e of[...Q.es])e._fail&&e._fail();else dispatchEvent(new Event('online'))};
Q.serverRaw=uid=>{const d=db();return d.saves&&d.saves[uid]?d.saves[uid].raw:null};
Q.stats=()=>{const a=[...Q.lat].sort((x,y)=>x-y),k=p=>a.length?Math.round(a[Math.min(a.length-1,Math.floor(a.length*p))]):null;return{방식:LOCAL?'가짜 서버(통신 없음)':'시험 서버',요청:Q.sent,실패:Q.failed,정식서버차단:Q.blocked.length,지연중앙값ms:k(.5),지연p95ms:k(.95),지연최대ms:a.length?Math.round(a[a.length-1]):null}};
})();
