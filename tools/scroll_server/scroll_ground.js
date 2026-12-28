'use strict';
/* 강화 주문서의 서버 처리안 (시험용 덧붙임, B-275). 시험 서버 room.js와 store.js를 고치지 않고 위에 얹는다. 운영 서버와 Firebase에는 쓰지 않는다.
   ① 처치 한 번에 한 번: (서버 번호 epoch, 몬스터 sid, life)가 저장소의 유일한 열쇠다. 두 번째 뽑기는 저장소가 거절한다.
   ② 보스를 잡은 차례와 그 보스에서 나온 주문서는 한 거래로 적는다. 다 적은 다음에만 바닥에 보인다. 적지 못하면 1초마다 다시 적는다.
   ③ 바닥의 주문서는 저장소에 있다. 서버를 껐다 켜도 그대로 있고, 시간이 지나도 사라지지 않으며, 받을 유저만 주울 수 있다.
   ④ 줍기는 '바닥에서 지움 + 가방에 넣음 + 장부'가 한 거래다. 장부에 줍기를 적는 순간 저장소의 방아쇠(trigger)가 바닥 줄을 지우고, 줄이 없으면 거래 전체를 되돌린다. */
const RARE=new Set(['enh','aenh']);
function store(S){const d=S.db;d.exec(`CREATE TABLE IF NOT EXISTS ground(id TEXT PRIMARY KEY,k TEXT NOT NULL,uid TEXT NOT NULL,slot INTEGER NOT NULL,lay INTEGER,x REAL,y REAL,t INTEGER);
    CREATE TABLE IF NOT EXISTS took(id TEXT PRIMARY KEY,uid TEXT,slot INTEGER,t INTEGER);
    CREATE TRIGGER IF NOT EXISTS ground_pick AFTER INSERT ON ledger WHEN NEW.kind='pick' AND json_extract(NEW.v,'$.rare') IS NOT NULL BEGIN
      SELECT RAISE(ABORT,'이미 주운 주문서') WHERE NOT EXISTS(SELECT 1 FROM ground WHERE id=json_extract(NEW.v,'$.rare') AND uid=NEW.uid AND slot=NEW.slot AND k=json_extract(NEW.v,'$.it'));
      INSERT INTO took VALUES(json_extract(NEW.v,'$.rare'),NEW.uid,NEW.slot,NEW.t);DELETE FROM ground WHERE id=json_extract(NEW.v,'$.rare');END;`);
  S.rare=(L,boss)=>{d.exec('BEGIN IMMEDIATE');try{const old=boss&&d.prepare('SELECT v FROM meta WHERE k=?').get('boss:'+boss[0]);const again=old&&Number(old.v)===boss[1];
      if(boss)d.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run('boss:'+boss[0],boss[1]);let n=0;
      if(!again)for(const q of L){if(d.prepare('SELECT 1 FROM took WHERE id=?').get(q.id))continue;n+=Number(d.prepare('INSERT OR IGNORE INTO ground VALUES(?,?,?,?,?,?,?,?)').run(q.id,q.k,q.uid,q.slot,q.lay,q.x,q.y,Date.now()).changes)}d.exec('COMMIT');return n}catch(e){d.exec('ROLLBACK');throw e}};
  S.ground=()=>d.prepare('SELECT * FROM ground').all();return S}
/* share(후보들, 방, 몬스터): 받을 유저 한 명을 고른다. 기본은 자격이 있는 유저 가운데 고르게 */
function room(R,share=L=>L[Math.floor(Math.random()*L.length)]){const S=R.o.store,K=R.killed,P=R.pick,BK=R.bossKilled;R.rareWait=[];
  const show=q=>{const o={id:++R.dropN,rare:q.id,lay:q.lay,x:q.x,y:q.y,k:'item',it:q.k,n:1,us:[q.uid],slot:q.slot,t:R.time};R.drops.set(o.id,o);return o};
  for(const q of S.ground())show(q);
  /* 차례 기록은 바로 적지 않고 killed()에서 주문서와 한 거래로 적는다. 혹시 killed()가 오지 않으면 1초 안에 따로 적는다 */
  R.bossKilled=function(m){const bs=this.bossSave;this.bossSave=()=>{};try{BK.call(this,m)}finally{this.bossSave=bs}m.kw=(this.BST[m.type]||{}).kw};
  const put=w=>{try{S.rare(w.L,w.boss);if(w.boss&&R.BST[w.boss[0]])R.BST[w.boss[0]].new=0;R.syncRare();return true}catch(e){R.stat.saveErr=(R.stat.saveErr||0)+1;return false}};
  R.killed=function(m,h,drops){const rare=drops.filter(d=>d.k==='item'&&RARE.has(d.it)),n0=this.dropN,id=[this.epoch,m.sid,m.life].join(':'),pos=[m.lay,m.x,m.y];
    const mk=this.drops.set;let us=null;K.call(this,m,h,drops.filter(d=>!rare.includes(d)).concat({k:'gold',n:0,x:0,y:0,probe:1}));/* 자격이 있는 유저(us)는 원래 규칙이 정한 것을 그대로 읽는다 */
    const last=this.drops.get(this.dropN);if(last){us=last.us;this.drops.delete(last.id)}
    const kw=m.t.boss&&m.kw!=null?[m.type,m.kw]:null;m.kw=null;if(!rare.length){if(kw&&!put({L:[],boss:kw}))this.rareWait.push({L:[],boss:kw});return}const c=(us||[h.uid]).map(u=>this.heroes.get(u)).filter(q=>q&&q.ch),w=c.length?share(c,this,m):h;if(!w.ch){if(kw)put({L:[],boss:kw});return}
    const job={L:[{id,k:rare[0].it,uid:w.uid,slot:w.ch.slot,lay:pos[0],x:pos[1],y:pos[2]}],boss:kw};if(!put(job))this.rareWait.push(job)};
  R.pick=function(h,id){const d=this.drops.get(id);if(!d||!d.rare)return P.call(this,h,id);const no=w=>{this.reject(h,'pick',w,{id});h.send({k:'nopick',id})};
    if(d.us[0]!==h.uid||!h.ch||h.ch.slot!==d.slot)return no('다른 유저의 물건');if(!h.alive||d.lay!==h.P.lay||Math.hypot(d.x-h.P.x,d.y-h.P.y)>1.25)return no('너무 먼 물건');
    if(h.ch.log.some(([k,v])=>k==='pick'&&v.rare===d.rare))return no('이미 주운 물건');this.drops.delete(id);h.ch.pick({k:'item',it:d.it,n:1},{rare:d.rare});h.changed();h.send({k:'award',a:{s:1,d:{k:'item',it:d.it,n:1},id}})};
  /* 받을 유저가 멀리 있거나 다시 들어왔으면 곁에 옮겨 놓는다: 줍는 것은 언제나 직접 */
  R.nearRare=function(){for(const d of this.drops.values())if(d.rare){const h=this.heroes.get(d.us[0]);if(h&&h.ch&&h.ch.slot===d.slot&&h.alive&&(h.P.lay!==d.lay||Math.hypot(h.P.x-d.x,h.P.y-d.y)>30)){let x=h.P.x+1.5,y=h.P.y;for(let k=0;k<16;k++){const a=k/16*6.283,X=h.P.x+Math.cos(a)*1.8,Y=h.P.y+Math.sin(a)*1.8;if(h.F.free(X,Y,.26,false)){x=X;y=Y;break}}this.drops.delete(d.id);this.drops.set(d.id,Object.assign(d,{lay:h.P.lay,x,y}))}}};
  /* 저장소에는 있는데 보이지 않는 것(줍기 저장이 거절된 때)을 다시 보인다. 아직 적히지 않은 줍기는 건드리지 않는다 */
  R.syncRare=function(){const have=new Set([...this.drops.values()].map(d=>d.rare).filter(Boolean));for(const h of this.heroes.values())if(h.ch)for(const[k,v]of h.ch.log)if(k==='pick'&&v.rare)have.add(v.rare);for(const q of S.ground())if(!have.has(q.id))show(q)};
  const T=R.tick;R.tick=function(){for(const d of this.drops.values())if(d.rare)d.t=this.time;/* 사라지지 않음 */const r=T.call(this);if(this.tickN%30===0){this.rareWait=this.rareWait.filter(w=>!put(w));this.syncRare();this.nearRare()}return r};return R}
module.exports={store,room,RARE};
