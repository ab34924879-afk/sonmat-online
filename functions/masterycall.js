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
/* 같은 계정의 요청이 겹쳐도(두 기기) 하나씩 처리되도록 트랜잭션으로 읽고 쓴다 */
async function run(db, uid, m, now = Date.now()) {
  if (!m || ![0, 1, 2].includes(m.slot)) return { ok: false, why: 'slot' };
  return db.runTransaction(async t => {
    const [s, r] = await t.getAll(db.doc(`saves/${uid}`), db.doc(`mastery/${uid}`));
    const { doc, out } = M.handle(r.exists ? r.data() : null, heroOf(s.exists && s.data().data, m.slot), m, now, newId);
    if (doc) { const n = M.size(doc); if (n > BIG) console.warn('mastery size', uid, n); t.set(r.ref, doc); }   // 문서가 예상(약 2KB)보다 크게 자라면 서버 기록에 남긴다
    return out;
  });
}
/* 캐릭터 저장이 바뀔 때마다: 지워진 칸의 기록을 떼어 낸다. saves 는 고치지 않는다. at: 바뀐 저장의 시각(ms) */
async function onSave(db, uid, beforeRaw, afterRaw, at) {
  const B = [0, 1, 2].map(i => heroOf(beforeRaw, i)), A = [0, 1, 2].map(i => heroOf(afterRaw, i));
  if (B.every((b, i) => !b || A[i] && A[i].nm === b.nm && A[i].lv >= b.lv)) return false;   // 거의 모든 저장은 여기서 끝난다
  return db.runTransaction(async t => { const ref = db.doc(`mastery/${uid}`), r = await t.get(ref); if (!r.exists) return false;
    const d = M.saved(r.data(), B, A, at); if (d) t.set(ref, d); return !!d; });
}
/* 게임이 부르는 입구. 계정은 Firebase가 확인한 로그인 정보(req.auth.uid)만 쓰고, 요청 안에 적힌 계정은 보지 않는다.
   캐릭터의 이름과 레벨은 그 계정의 saves 에서 서버가 직접 읽는다. 게임이 보낸 이름과 레벨은 "내가 보고 있는 캐릭터가 맞는지" 견주는 데만 쓰고 기록하지 않는다 */
async function call(db, req, now) {
  const uid = req && req.auth && req.auth.uid; if (!uid || typeof uid != 'string') return { ok: false, why: 'login' };
  const d = req.data; if (!d || typeof d != 'object' || Array.isArray(d)) return { ok: false, why: 'op' };
  return run(db, uid, { op: d.op, slot: d.slot, id: d.id, nm: d.nm, lv: d.lv, sid: d.sid, seq: d.seq, add: d.add, sel: d.sel }, now);
}
module.exports = { call, run, onSave, heroOf };
// 승인 뒤 켤 때: exports.mastery = onCall({ region, cors: true, maxInstances }, req => call(getFirestore(), req)) 와 firestore.rules 의 mastery 읽기 규칙이 함께 필요하다. 저장 검사(checkSave)가 도는 자리에서 onSave 도 부르되, 실패해도 저장 검사는 이어지게 따로 감싼다
