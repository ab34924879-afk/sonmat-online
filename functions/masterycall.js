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
    const { doc, out } = M.handle(cur, hero, m, now, newId, arc && arc.o, [0, 1, 2].map(i => heroOf(s.exists && s.data().data, i)));
    if (doc) await write(t, db, uid, doc, now, arc && arc.ref);
    return out;
  });
}
/* 캐릭터 저장이 바뀔 때마다: 지워진 칸의 기록을 떼어 내고, 되살아난 캐릭터의 기록은 돌려놓는다. saves 는 고치지 않는다. at: 바뀐 저장의 시각(ms)
   job: 처리 대기 표(watch 참고). 있으면 기록과 같은 트랜잭션에서 지운다 */
const HS = raw => [0, 1, 2].map(i => heroOf(raw, i)), same = (b, a) => a && a.nm === b.nm && a.lv >= b.lv;
// 거의 모든 저장은 여기서 끝난다: 지워진 캐릭터도, 새로 나타난 캐릭터도 없음
const quiet = (B, A) => B.every((b, i) => !b || same(b, A[i])) && A.every((a, i) => !a || B[i] && same(B[i], a));
async function onSave(db, uid, beforeRaw, afterRaw, at) { const B = HS(beforeRaw), A = HS(afterRaw); return quiet(B, A) ? false : settle(db, uid, B, A, at); }
async function settle(db, uid, B, A, at, job) {
  return db.runTransaction(async t => { const [c, r] = await t.getAll(db.doc(`saves/${uid}`), db.doc(`mastery/${uid}`)); if (!r.exists) { if (job) t.delete(job); return false; }
    /* 늦게 다시 온 옛 소식일 수 있으므로 지금 저장도 함께 본다 */ const cur = HS(c.exists && c.data().data);
    let doc = r.data(), used = null;
    /* 맞는 이전 기록이 별도 보관 문서에 있으면 꺼내 와 함께 정한다 */
    if (doc.ar > 0) for (const b of [...B, ...A]) { if (!b || used || Object.values(doc.s || {}).some(o => o.nm === b.nm) || M.last(doc.old, b)) continue; const f = await find(t, db, uid, b, at); if (f) { used = f; doc = M.read(doc); doc.old.push(f.o); doc.ar = Math.max(0, doc.ar - 1); } }
    const d = M.saved(doc, B, A, at, cur, newId); if (d) await write(t, db, uid, d, at, used && used.ref); if (job) t.delete(job); return !!d; });
}
/* 저장 소식을 받는 입구. Firebase의 재시도는 하루가 지나면 끝나고 흔적이 남지 않으므로, 해야 할 일을 먼저 적어 두고(masteryjobs) 끝난 트랜잭션에서 함께 지운다.
   그래서 도중에 함수가 죽거나 하루 넘게 막혀도 일이 남아 있고, sweep 이 이어서 한다. 표에는 계정 번호, 세 칸의 이름과 레벨, 시각만 적는다(저장 내용은 적지 않는다)
   ev.id: 소식마다 다른 번호. 같은 소식이 두 번 와도 표는 하나다 */
const jobRef = (db, id) => db.doc('masteryjobs/' + String(id).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 200));
async function watch(db, ev, now = Date.now()) {
  const B = HS(ev.before), A = HS(ev.after); if (quiet(B, A)) return 'quiet';
  const ref = jobRef(db, ev.id);
  try { await ref.create({ uid: ev.uid, at: ev.at, b: B, a: A, n: 0, first: now, next: now + WAIT[0], stuck: false }); } catch (e) { if (e.code !== 6) throw e; }
  try { await settle(db, ev.uid, B, A, ev.at, ref); return 'done'; } catch (e) { await missed(db, ref, e, now).catch(() => 0); throw e; }
}
/* 실패할 때마다 간격을 늘린다: 1분, 5분, 30분, 2시간, 6시간, 그 뒤로는 하루에 한 번. 스스로 그만두지 않는다. STUCK 번 넘게 실패하면 stuck 으로 표시하고 서버 오류 기록에 남겨 운영자가 알게 한다 */
const WAIT = [6e4, 3e5, 18e5, 72e5, 216e5, 864e5], STUCK = 6;
async function missed(db, ref, e, now) {
  return db.runTransaction(async t => { const r = await t.get(ref); if (!r.exists) return; const n = (r.data().n || 0) + 1, stuck = n >= STUCK;
    t.update(ref, { n, tried: now, next: now + WAIT[Math.min(n, WAIT.length - 1)], code: String(e && e.code || e && e.name || 'error').slice(0, 40), stuck });
    if (stuck) console.error('mastery job stuck', ref.id, n); });
}
/* 정해진 시간마다 서버가 부를 일(시험에서만 부른다): 남은 일을 때가 된 것부터 다시 한다. 접속하지 않는 계정도 처리된다 */
async function sweep(db, now = Date.now(), max = 100) {
  const q = await db.collection('masteryjobs').where('next', '<=', now).orderBy('next').limit(max).get(); let done = 0, left = 0;
  for (const x of q.docs) { const j = x.data(); try { await settle(db, j.uid, j.b, j.a, j.at, x.ref); done++; } catch (e) { left++; await missed(db, x.ref, e, now).catch(() => 0); } }
  return { done, left };
}
/* 운영자가 볼 미처리 목록. 게임에서 부를 수 있는 입구는 없고, 규칙도 운영자 읽기만 연다 */
async function pending(db, max = 100) { return (await db.collection('masteryjobs').orderBy('first').limit(max).get()).docs.map(x => ({ id: x.id, ...x.data() })); }
/* 하루 한 번 부를 정리(시험에서만 부른다): 7일과 여유 한 시간이 지난 보관 기록을 계정마다 트랜잭션으로 치우고 개수를 맞춘다. 한 번에 max 개까지, 남으면 more */
async function tidy(db, now = Date.now(), max = 200) {
  const q = await db.collectionGroup('old').where('end', '<=', now - M.BACK - M.GRACE).orderBy('end').limit(max).get(), by = new Map(); let gone = 0;
  for (const x of q.docs) { const p = x.ref.parent.parent; if (!p || p.parent.id !== 'mastery') continue; if (!by.has(p.path)) by.set(p.path, [p, []]); by.get(p.path)[1].push(x.ref); }
  for (const [p, L] of by.values()) gone += await db.runTransaction(async t => { const [r, ...o] = await t.getAll(p, ...L), dead = o.filter(x => x.exists && x.data().end <= now - M.BACK - M.GRACE);
    if (dead.length && r.exists) t.update(p, { ar: Math.max(0, (r.data().ar || 0) - dead.length) }); for (const x of dead) t.delete(x.ref); return dead.length; });
  return { gone, more: q.size === max };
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
module.exports = { call, run, onSave, watch, sweep, pending, tidy, restore, heroOf, WAIT, STUCK };
/* 승인 뒤 켤 때 필요한 것 (지금은 아무것도 켜지 않는다):
     exports.mastery = onCall({ region, cors: true, maxInstances }, req => call(getFirestore(), req))
     exports.masteryWatch = onDocumentWritten({ document: 'saves/{uid}', region, retry: true }, e => watch(getFirestore(), { id: e.id, uid: e.params.uid, before: 앞 저장, after: 뒤 저장, at: 뒤 저장의 updateTime(ms) }))   저장 검사(checkSave)와 따로 둔다
     exports.masterySweep = onSchedule('every 10 minutes', () => sweep(getFirestore())), exports.masteryTidy = onSchedule('every day 05:00', ...tidy)
     firestore.rules 의 mastery 와 masteryjobs 규칙, 색인 하나(컬렉션 그룹 old 의 end 오름차순) */
