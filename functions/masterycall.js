/* 손맛 온라인 · 무기 숙련 기록 함수 (시험 단계: index.js 에 넣지 않았으므로 배포되지 않는다)
   문서 mastery/{uid} 는 이 함수만 쓴다. 게임은 자기 것을 읽기만 한다. 캐릭터 저장(saves)은 읽기만 하고 고치지 않는다. */
'use strict';
const { randomBytes } = require('node:crypto'), M = require('./mastery');
const newId = () => randomBytes(8).toString('hex'), BIG = 16384;

function heroOf(raw, slot) {
  let o = null; try { o = JSON.parse(raw || 'null'); } catch (e) { return null; }
  const c = o && (Array.isArray(o.slots) ? o.slots[slot] : slot === 0 ? o : null);
  return c && c.lv >= 1 ? { nm: String(c.nm || '').slice(0, 24), lv: Math.floor(c.lv) } : null;
}
/* 별도 보관 문서 mastery/{uid}/old/{ID}: 한 문서에 다 담지 못한 이전 기록. ne(이름과 지운 시각)로 같은 이름의 가장 최근 것부터 찾는다 */
const SEP = '\u0001', nameEnd = o => o.nm + SEP + String(o.end).padStart(15, '0'), box = (db, uid) => db.collection(`mastery/${uid}/old`);
async function find(t, db, uid, hero, now) {
  let q = box(db, uid).where('ne', '>', hero.nm + SEP + String(now - M.BACK).padStart(15, '0')).where('ne', '<', hero.nm + SEP + '~').orderBy('ne', 'desc').limit(50);
  for (let c = q; ;) { const r = await t.get(c); for (const x of r.docs) { const { ne, ...o } = x.data(); if (M.fits(o, hero, now)) return { ref: x.ref, o }; } if (r.size < 50) return null; c = q.startAfter(r.docs[49]); }
}
/* 문서를 쓴다. 넘친 이전 기록은 같은 트랜잭션 안에서 별도 보관 문서로 옮기고, 그때 7일과 여유 한 시간이 지난 보관 문서를 함께 치운다 */
async function write(t, db, uid, doc, now, used) {
  const put = M.spill(doc, now); let dead = [];
  if (put.length) { dead = (await t.get(box(db, uid).where('end', '<=', now - M.BACK - M.GRACE).limit(50))).docs.filter(x => !used || x.ref.path !== used.path); doc.ar = Math.max(0, doc.ar - dead.length); }
  const n = M.size(doc); if (n > BIG) console.warn('mastery size', uid, n);   // 문서가 예상(약 2KB)보다 크게 자라면 서버 기록에 남긴다
  for (const x of dead) t.delete(x.ref); if (used) t.delete(used);
  for (const o of put) t.set(box(db, uid).doc(o.id || newId()), { ...o, ne: nameEnd(o) });
  t.set(db.doc(`mastery/${uid}`), doc);
}
/* 같은 계정의 요청이 겹쳐도(두 기기) 하나씩 처리되도록 트랜잭션으로 읽고 쓴다 */
async function run(db, uid, m, now = Date.now()) {
  if (!m || ![0, 1, 2].includes(m.slot)) return { ok: false, why: 'slot' };
  return db.runTransaction(async t => {
    const [s, r] = await t.getAll(db.doc(`saves/${uid}`), db.doc(`mastery/${uid}`));
    const cur = r.exists ? r.data() : null, hero = heroOf(s.exists && s.data().data, m.slot);
    const arc = hero && m.nm === hero.nm && M.lost(cur, m.slot, hero, now) ? await find(t, db, uid, hero, now) : null;
    const { doc, out } = M.handle(cur, hero, m, now, newId, arc && arc.o);
    if (doc) await write(t, db, uid, doc, now, arc && arc.ref);
    return out;
  });
}
/* 캐릭터 저장이 바뀔 때마다: 지워진 칸의 기록을 떼어 낸다. saves 는 고치지 않는다. at: 바뀐 저장의 시각(ms) */
async function onSave(db, uid, beforeRaw, afterRaw, at) {
  const B = [0, 1, 2].map(i => heroOf(beforeRaw, i)), A = [0, 1, 2].map(i => heroOf(afterRaw, i));
  if (B.every((b, i) => !b || A[i] && A[i].nm === b.nm && A[i].lv >= b.lv)) return false;   // 거의 모든 저장은 여기서 끝난다
  return db.runTransaction(async t => { const [c, r] = await t.getAll(db.doc(`saves/${uid}`), db.doc(`mastery/${uid}`)); if (!r.exists) return false;
    /* 늦게 다시 온 옛 삭제 요청일 수 있으므로 지금 저장도 함께 본다 */ const now = [0, 1, 2].map(i => heroOf(c.exists && c.data().data, i));
    const d = M.saved(r.data(), B, A, at, now); if (d) await write(t, db, uid, d, at); return !!d; });
}
/* 운영자가 저장을 복구해 줄 때: 고유 ID로 기록을 되돌린다. 게임에서 부를 수 있는 입구는 없다 */
async function restore(db, uid, slot, id, now = Date.now()) {
  return db.runTransaction(async t => {
    const [s, r, a] = await t.getAll(db.doc(`saves/${uid}`), db.doc(`mastery/${uid}`), box(db, uid).doc(id)); if (!r.exists) return false;
    const cur = M.read(r.data()); if (a.exists) { const { ne, ...o } = a.data(); cur.old.push(o); cur.ar = Math.max(0, cur.ar - 1); }
    const d = M.revive(cur, slot, heroOf(s.exists && s.data().data, slot), id, now); if (!d) return false;
    await write(t, db, uid, d, now, a.exists && a.ref); return true;
  });
}
/* 게임이 부르는 입구. 계정은 Firebase가 확인한 로그인 정보(req.auth.uid)만 쓰고, 요청 안에 적힌 계정은 보지 않는다.
   캐릭터의 이름과 레벨은 그 계정의 saves 에서 서버가 직접 읽는다. 게임이 보낸 이름과 레벨은 "내가 보고 있는 캐릭터가 맞는지" 견주는 데만 쓰고 기록하지 않는다 */
async function call(db, req, now) {
  const uid = req && req.auth && req.auth.uid; if (!uid || typeof uid != 'string') return { ok: false, why: 'login' };
  const d = req.data; if (!d || typeof d != 'object' || Array.isArray(d)) return { ok: false, why: 'op' };
  return run(db, uid, { op: d.op, slot: d.slot, id: d.id, nm: d.nm, lv: d.lv, sid: d.sid, seq: d.seq, add: d.add, sel: d.sel }, now);
}
module.exports = { call, run, onSave, restore, heroOf };
// 승인 뒤 켤 때: exports.mastery = onCall({ region, cors: true, maxInstances }, req => call(getFirestore(), req)) 와 firestore.rules 의 mastery 읽기 규칙이 함께 필요하다. 저장 검사(checkSave)가 도는 자리에서 onSave 도 부르되, 실패해도 저장 검사는 이어지게 따로 감싼다. onSave 는 여러 번 불러도 결과가 같으므로 retry 를 켜서 실패하면 다시 돌게 한다
