'use strict';
/* 로그인 확인. 서버가 서명한 세션만 받는다. 세션은 계정마다 하나뿐이라 새로 로그인하면 옛 세션은 못 쓴다.
   시험 계정: 이 서버의 저장소에만 있다. 정식 Firebase에는 아무것도 묻지도 쓰지도 않는다.
   firebaseVerifier: 정식에서 게임의 로그인 토큰을 확인할 자리. 기본 꺼짐(--firebase 프로젝트), 지금까지는 시험용 열쇠로만 확인했다 */
const C=require('node:crypto');
const LIFE=12*3600,b64=b=>Buffer.from(b).toString('base64url'),same=(a,b)=>a.length===b.length&&C.timingSafeEqual(a,b);
class Auth{
  constructor(store){this.store=store;this.key=store.key();this.fails=new Map();this.cur=new Map()/* 계정마다 지금 맞는 세션 번호 */;this.onIssue=null}
  create(id,pw){if(!/^[a-z0-9_]{3,24}$/.test(id||'')||typeof pw!=='string'||pw.length<8)throw new Error('계정 이름은 영문 소문자와 숫자 3~24자, 비밀번호는 8자부터');const uid='t_'+id,salt=C.randomBytes(16);if(!this.store.addAccount(uid,salt,C.scryptSync(pw,salt,32)))throw new Error('이미 있는 계정');return uid}
  /* 틀린 횟수는 접속한 곳마다 따로 센다: 남이 일부러 틀려도 주인은 막히지 않는다. 모두 합쳐서는 1분에 100번까지 */
  login(id,pw,now=Date.now(),from=''){const all=this.fails.get('*'+id),key=id+'|'+from,f=this.fails.get(key);if(f&&f.n>=5&&now-f.t<60e3||all&&all.n>=100&&now-all.t<60e3)throw new Error('잠시 뒤에 다시 시도하세요');const a=this.store.account('t_'+id),h=C.scryptSync(String(pw),a?a.salt:Buffer.alloc(16),32);
    if(!a||!same(h,Buffer.from(a.hash))){if(this.fails.size>5000)this.fails.clear();for(const[k,q]of[[key,f],['*'+id,all]])this.fails.set(k,q&&now-q.t<60e3?{n:q.n+1,t:q.t}:{n:1,t:now});throw new Error('계정이나 비밀번호가 맞지 않아요')}this.fails.delete(key);return this.issue('t_'+id,now)}
  issue(uid,now=Date.now()){const n=this.store.newSession(uid);this.cur.set(uid,n);if(this.onIssue)this.onIssue(uid,n);const b=b64(JSON.stringify({u:uid,n,e:Math.floor(now/1000)+LIFE}));return b+'.'+b64(this.sign(b))}
  sign(b){return C.createHmac('sha256',this.key).update(b).digest()}
  /* 맞으면 계정 번호, 아니면 null. 저장소를 읽지 못하면 오류를 던진다: 다른 기기에서 로그인한 것과 다르다 */
  verify(tok,now=Date.now()){let j;try{if(typeof tok!=='string'||tok.length>600)return null;const[b,s,x]=tok.split('.');if(x!==undefined||!s||!same(this.sign(b),Buffer.from(s,'base64url')))return null;j=JSON.parse(Buffer.from(b,'base64url'));if(j.e*1000<now)return null}catch(e){return null}const a=this.store.account(j.u);if(!a)return null;this.cur.set(j.u,a.sess);return a.sess===j.n?j.u:null}
  /* 이미 확인한 세션이 아직 맞는가. 요청마다 본다: 저장소를 읽지 않아 가볍다. pass: read(tok) */
  read(tok){return JSON.parse(Buffer.from(tok.split('.')[0],'base64url'))}
  live(p,now=Date.now()){return p.e*1000>=now&&this.cur.get(p.u)===p.n}
  /* 저장소에서 다시 읽어 본다 (1초에 한 번) */
  fresh(p){const a=this.store.account(p.u);if(a)this.cur.set(p.u,a.sess);return this.live(p)}
  /* Firebase로 확인된 계정: 비밀번호 없이 이 서버의 세션만 준다. 시험 계정(t_)과 섞이지 않게 앞에 f_를 붙인다 */
  outside(sub){if(!/^[A-Za-z0-9_-]{1,128}$/.test(sub))throw new Error('쓸 수 없는 계정 번호예요');const uid='f_'+sub;if(!this.store.account(uid))this.store.addAccount(uid,Buffer.alloc(0),Buffer.alloc(0));return this.issue(uid)}
}
/* Firebase ID 토큰 (RS256). keys(kid)는 구글의 공개 열쇠(PEM)를 돌려준다 */
function firebaseVerifier({project,keys}){return async(tok,now=Date.now())=>{try{const[h,p,s,x]=String(tok).split('.');if(x!==undefined||!s)return null;const H=JSON.parse(Buffer.from(h,'base64url')),J=JSON.parse(Buffer.from(p,'base64url')),t=now/1000;if(H.alg!=='RS256')return null;const k=await keys(H.kid);if(!k||!C.verify('RSA-SHA256',Buffer.from(h+'.'+p),k,Buffer.from(s,'base64url')))return null;
  return J.aud===project&&J.iss==='https://securetoken.google.com/'+project&&J.exp>t&&J.iat<=t+60&&J.auth_time<=t+60&&typeof J.sub==='string'&&J.sub&&J.sub.length<=128?J.sub:null}catch(e){return null}}}
/* 구글의 공개 열쇠. 알려 준 시간(max-age)만큼 기억하고, 받지 못하면 있던 것을 쓰지 않고 거절한다 */
function googleKeys(get=fetch,url='https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'){let K=null,till=0,on=null;return async kid=>{if(!K||Date.now()>till){on=on||(async()=>{try{const r=await get(url,{signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error('공개 열쇠 '+r.status);const a=/max-age=(\d+)/.exec(r.headers.get('cache-control')||'');K=await r.json();till=Date.now()+Math.min(86400,a?+a[1]:300)*1000}catch(e){K=null}finally{on=null}})();await on}return K&&Object.prototype.hasOwnProperty.call(K,kid)?K[kid]:null}}
module.exports={Auth,firebaseVerifier,googleKeys};
