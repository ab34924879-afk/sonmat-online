/* 강화 주문서를 서버가 판정할 때 지켜야 할 규칙의 작은 본보기와 시험 (B-275). 실제 서버, Firebase, 게임 코드와 연결되어 있지 않음.
   실행: node tools/scroll_server_model.js
   규칙: 몬스터 한 번 등장(spawn)마다 서버가 번호를 만들고, 그 번호로 한 번만 뽑는다. 확률표와 난수는 서버에만 있다.
   주문서마다 번호가 있고, 지급은 "주문서 상태 + 가방 장수"를 한 번의 저장으로 바꾼다. 같은 요청이 다시 와도 결과가 같다 */
const crypto=require('crypto'),assert=require('assert');
const RULE={ver:'1x-2026-12',boss:new Set(['kscorp','dlord','tgolem']),T:{wraith:[.002,0],dknight2:[.005,0],mgolem:[.008,0],ghoul:[0,.005],scorp:[0,.01],igolem:[0,.02],kscorp:[.1,.3],dlord:[.3,.6],tgolem:[.5,1]}},WIN=8*3600e3;
class Server{
  constructor(disk,rnd=()=>crypto.randomInt(2**32)/2**32,now=()=>Date.now()){this.disk=disk;this.rnd=rnd;this.now=now;this.crash=null;const s=disk.v?JSON.parse(disk.v):{spawn:{},boss:{},scroll:{},bag:{},n:0};this.s=s}
  tx(f){const c=JSON.parse(JSON.stringify(this.s)),r=f(c);if(r&&r.err)return r;if(this.crash=='before')throw Error('꺼짐');this.disk.v=JSON.stringify(c);if(this.crash=='after')throw Error('꺼짐');this.s=c;return r}
  spawn(type,region,opt={}){return this.tx(s=>{if(RULE.boss.has(type)){const w=Math.floor(this.now()/WIN);if(s.boss[type]===w)return{err:'이번 시간대에는 이미 나왔음'};s.boss[type]=w}const id='m'+(++s.n);s.spawn[id]={type,region,real:!opt.like&&!opt.minion,hit:{},dead:false};return{id}})}
  hit(id,uid,dmg){return this.tx(s=>{const m=s.spawn[id];if(!m||m.dead)return{err:'없는 몬스터'};m.hit[uid]=(m.hit[uid]||0)+dmg;return{}})}
  /* 처치: 같은 번호는 처음 한 번만 뽑는다. 파티여도 한 번 뽑고, 기여한 사람 가운데 한 명에게 간다 */
  kill(id){return this.tx(s=>{const m=s.spawn[id];if(!m)return{err:'없는 몬스터'};if(m.dead)return{scroll:m.scroll||null,again:true};const who=Object.keys(m.hit);if(!who.length)return{err:'때린 사람 없음'};m.dead=true;m.rule=RULE.ver;
    const t=m.real&&m.region!='초보'&&RULE.T[m.type];if(!t)return{scroll:null};const r=this.rnd()*100,k=r<t[0]?'enh':r<t[0]+t[1]?'aenh':null;if(!k)return{scroll:null};
    const sid='s'+(++s.n);s.scroll[sid]={k,owner:who[Math.floor(this.rnd()*who.length)],from:id,st:'ground'};m.scroll=sid;return{scroll:sid}})}
  claim(sid,uid){return this.tx(s=>{const c=s.scroll[sid];if(!c)return{err:'없는 주문서'};if(c.owner!=uid)return{err:'주인이 아님'};const b=s.bag[uid]=s.bag[uid]||{enh:0,aenh:0};if(c.st=='bag')return{bag:b,again:true};if(c.st!='ground')return{err:'이미 씀'};c.st='bag';b[c.k]++;return{bag:b}})}
  pending(uid){return Object.entries(this.s.scroll).filter(([,c])=>c.owner==uid&&c.st=='ground').map(([k])=>k)}
}
if(require.main===module){let n=0;const T=(t,f)=>{f();n++;console.log('ok',t)},win=()=>0;// 난수 0: 늘 무기 주문서
  const mk=(r=win,now)=>new Server({},r,now);
  T('같은 처치를 1,000번 보내도 한 장',()=>{const s=mk(),{id}=s.spawn('mgolem','탑');s.hit(id,'a',5);const o=new Set;for(let i=0;i<1000;i++)o.add(s.kill(id).scroll);assert.equal(o.size,1);assert.equal(Object.keys(s.s.scroll).length,1)});
  T('네 명이 함께 잡아도 한 번만 뽑음',()=>{const s=mk(),{id}=s.spawn('tgolem','탑');for(const u of'abcd')s.hit(id,u,5);for(let i=0;i<4;i++)s.kill(id);assert.equal(Object.keys(s.s.scroll).length,1)});
  T('4인 파티 100만 번: 한 마리 확률이 1.5%로 그대로 (지금 구조는 5.87%)',()=>{let c=0,N=1e6;const t=RULE.T.tgolem;for(let i=0;i<N;i++)if(crypto.randomInt(2**32)/2**32*100<t[0]+t[1])c++;assert(Math.abs(c/N*100-1.5)<.06,c/N)});
  T('우두머리는 기록을 지우거나 다른 기기로 와도 같은 시간대에 한 번',()=>{let t=WIN*10;const d={},s=new Server(d,win,()=>t);assert(s.spawn('tgolem','탑').id);assert(s.spawn('tgolem','탑').err);const s2=new Server(d,win,()=>t);assert(s2.spawn('tgolem','탑').err);t+=WIN;assert(s2.spawn('tgolem','탑').id)});
  T('줍기를 100번 보내도 한 장, 남의 것은 못 주움',()=>{const s=mk(),{id}=s.spawn('mgolem','탑');s.hit(id,'a',1);const q=s.kill(id).scroll;assert(s.claim(q,'b').err);for(let i=0;i<100;i++)s.claim(q,'a');assert.equal(s.s.bag.a.enh,1)});
  T('줍기 저장 앞뒤로 서버가 꺼져도 정확히 한 장',()=>{for(const w of['before','after']){const d={};let s=new Server(d,win);const{id}=s.spawn('mgolem','탑');s.hit(id,'a',1);const q=s.kill(id).scroll;s.crash=w;assert.throws(()=>s.claim(q,'a'));s=new Server(d,win);for(const x of s.pending('a'))s.claim(x,'a');s.claim(q,'a');assert.equal(s.s.bag.a.enh,1)}});
  T('처치 저장 앞뒤로 꺼져도 두 장이 되지 않음',()=>{for(const w of['before','after']){const d={};let s=new Server(d,win);const{id}=s.spawn('mgolem','탑');s.hit(id,'a',1);s.crash=w;assert.throws(()=>s.kill(id));s=new Server(d,win);s.kill(id);assert.equal(Object.keys(s.s.scroll).length,1)}});
  T('줍지 않고 나가도 다음 접속 때 남아 있음',()=>{const d={};let s=new Server(d,win);const{id}=s.spawn('mgolem','탑');s.hit(id,'a',1);s.kill(id);s=new Server(d,win);assert.equal(s.pending('a').length,1)});
  T('초보 지역, 부하, 모습만 빌린 몬스터는 0%',()=>{const s=mk();for(const a of[['wraith','초보'],['ghoul','초보'],['mgolem','탑',{minion:1}],['mgolem','탑',{like:1}],['slime','탑']]){const{id}=s.spawn(...a);s.hit(id,'a',1);assert.equal(s.kill(id).scroll,null)}});
  T('때리지 않은 몬스터와 없는 번호는 거절',()=>{const s=mk(),{id}=s.spawn('mgolem','탑');assert(s.kill(id).err);assert(s.kill('m999').err);assert(s.claim('s999','a').err)});
  console.log(n+'가지 통과')}
module.exports={Server,RULE};
