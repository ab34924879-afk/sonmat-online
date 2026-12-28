/* 손맛 온라인 · 무기 숙련 기록 함수 2판 (시험 단계: index.js 에 넣지 않았으므로 배포되지 않는다)
   mastery/ 아래는 이 함수만 쓴다. 게임은 자기 것을 읽기만 한다. 캐릭터 저장(saves)은 읽기만 하고 고치지 않는다. 규칙과 문서 모양은 mastery.js 머리말 */
'use strict';
const M = require('./mastery');
const charRef = (db, uid, cn) => db.doc(`mastery/${uid}/chars/${cn}`), okS = s => typeof s == 'string' && /^[a-z0-9]{8,24}$/.test(s);
/* 요청 하나. 읽기 세 번(저장, 기록, 접속 기록), 쓰기는 바뀐 때만 한두 번. 같은 계정의 요청이 겹쳐도 트랜잭션이 하나씩 처리한다 */
async function run(db, uid, m, now = Date.now()) {
  if (!m || ![0, 1, 2].includes(m.slot)) return { ok: false, why: 'slot' };
  if (typeof m.cn != 'string' || !M.CN.test(m.cn)) return { ok: false, why: 'cn' };
  const c = charRef(db, uid, m.cn), r = okS(m.sid) ? c.collection('runs').doc(m.sid) : null;
  return db.runTransaction(async t => {
    const [s, d, q] = await t.getAll(db.doc(`saves/${uid}`), c, ...(r ? [r] : []));
    const x = M.handle(s.exists ? s.data().data : null, s.exists ? s.updateTime.toMillis() : 0, d.exists ? d.data() : null, q && q.exists ? q.data() : null, m, now);
    if (x.doc) t.set(c, x.doc); if (x.run && r) t.set(r, x.run); return x.out;
  });
}
/* 삭제와 복구 소식을 기록에 적는다. 기록이 없는 번호는 센 것이 없으므로 적을 것도 없다. job: 처리 대기 표. 같은 트랜잭션에서 지운다 */
async function settle(db, uid, gone, back, at, job) {
  const L = [...gone.map(c => [c, 'gone']), ...back.map(c => [c, 'back'])]; if (!L.length && !job) return false;
  return db.runTransaction(async t => { const R = L.length ? await t.getAll(...L.map(([c]) => charRef(db, uid, c))) : []; let ch = false;
    R.forEach((d, i) => { const n = d.exists && M.note(d.data(), L[i][1], at); if (n) { t.set(d.ref, n); ch = true; } });
    if (job) t.delete(job); return ch; });
}
async function onSave(db, uid, beforeRaw, afterRaw, at) { const d = M.diff(beforeRaw, afterRaw); return settle(db, uid, d.gone, d.back, at); }
/* 저장 소식을 받는 입구. Firebase의 재시도는 하루가 지나면 끝나고 흔적이 남지 않으므로, 해야 할 일을 먼저 적어 두고(masteryjobs) 끝난 트랜잭션에서 함께 지운다.
   그래서 도중에 함수가 죽거나 하루 넘게 막혀도 일이 남아 있고, sweep 이 이어서 한다. 표에는 계정 번호, 캐릭터 고유 번호, 시각만 적는다
   ev.id: 소식마다 다른 번호. 같은 소식이 두 번 와도 표는 하나다. 거의 모든 저장은 사라진 번호도 나타난 번호도 없어 여기서 바로 끝난다 */
const jobRef = (db, id) => db.doc('masteryjobs/' + String(id).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 200));
async function watch(db, ev, now = Date.now()) {
  const d = M.diff(ev.before, ev.after); if (!d.gone.length && !d.back.length) return 'quiet';
  const ref = jobRef(db, ev.id);
  try { await ref.create({ uid: ev.uid, at: ev.at, gone: d.gone, back: d.back, n: 0, first: now, next: now + WAIT[0], stuck: false }); } catch (e) { if (e.code !== 6) throw e; }
  try { await settle(db, ev.uid, d.gone, d.back, ev.at, ref); return 'done'; } catch (e) { await missed(db, ref, e, now).catch(() => 0); throw e; }
}
/* 실패할 때마다 간격을 늘린다: 1분, 5분, 30분, 2시간, 6시간, 그 뒤로는 하루에 한 번. 스스로 그만두지 않는다. STUCK 번 넘게 실패하면 stuck 으로 표시하고 운영자 점검(opswatch.js)이 알린다 */
const WAIT = [6e4, 3e5, 18e5, 72e5, 216e5, 864e5], STUCK = 6;
async function missed(db, ref, e, now) {
  return db.runTransaction(async t => { const r = await t.get(ref); if (!r.exists) return; const n = (r.data().n || 0) + 1, stuck = n >= STUCK;
    t.update(ref, { n, tried: now, next: now + WAIT[Math.min(n, WAIT.length - 1)], code: String(e && e.code || e && e.name || 'error').slice(0, 40), stuck });
    if (stuck) console.error('mastery job stuck', ref.id, n); });
}
/* 정해진 시간마다 서버가 부를 일(시험에서만 부른다): 남은 일을 때가 된 것부터 다시 한다. 접속하지 않는 계정도 처리된다 */
async function sweep(db, now = Date.now(), max = 100) {
  const q = await db.collection('masteryjobs').where('next', '<=', now).orderBy('next').limit(max).get(); let done = 0, left = 0;
  for (const x of q.docs) { const j = x.data(); try { await settle(db, j.uid, j.gone, j.back, j.at, x.ref); done++; } catch (e) { left++; await missed(db, x.ref, e, now).catch(() => 0); } }
  return { done, left };
}
async function pending(db, max = 100) { return (await db.collection('masteryjobs').orderBy('first').limit(max).get()).docs.map(x => ({ id: x.id, ...x.data() })); }
/* 하루 한 번 부를 정리(시험에서만 부른다): 되찾을 기간이 지난 기록. 먼저 차수를 올린 빈 기록으로 바꾸고 그다음 접속 기록을 지운다.
   아직 처리하지 못한 소식이 있는 계정은 건너뛴다(그 안에 복구 소식이 있을 수 있다). 사이에서 꺼져도 옛 접속 기록은 차수가 달라 쓰이지 않고, clean 표시가 남아 다음 정리가 이어서 지운다 */
async function tidy(db, now = Date.now(), max = 200) {
  const G = db.collectionGroup('chars'), q = await G.where('due', '>', 0).where('due', '<=', now).orderBy('due').limit(max).get(); let gone = 0;
  for (const x of q.docs) { const uid = x.ref.parent.parent.id; gone += await db.runTransaction(async t => { const [d, s] = await t.getAll(x.ref, db.doc(`saves/${uid}`)); if (!d.exists || (await t.get(db.collection('masteryjobs').where('uid', '==', uid).limit(1))).size) return 0;
    const alive = s.exists && M.heroes(s.data().data).some(h => h && h.cn === x.id), w = M.wipe(d.data(), now, alive); if (w) t.set(x.ref, w); return w && !alive ? 1 : 0; }); }
  const c = await G.where('clean', '==', true).limit(max).get(); let runs = 0;
  for (const x of c.docs) { const ep = x.data().ep; let more = true;
    while (more) { const p = await x.ref.collection('runs').limit(300).get(), old = p.docs.filter(r => r.data().ep !== ep), b = db.batch(); old.forEach(r => b.delete(r.ref)); if (old.length) await b.commit(); runs += old.length; more = old.length === 300; }
    await db.runTransaction(async t => { const d = await t.get(x.ref); if (d.exists && d.data().clean && d.data().ep === ep) { const { clean, ...o } = d.data(); t.set(x.ref, o); } }); }
  return { gone, runs, more: q.size === max || c.size === max };
}
/* 운영자용: 이 계정의 모든 기록 (게임에서 부를 수 있는 입구는 없다) */
async function list(db, uid) { return (await db.collection(`mastery/${uid}/chars`).get()).docs.map(d => ({ cn: d.id, ...d.data() })); }
/* 운영자용: 고유 번호가 없던 때의 백업을 되살릴 때, 그 캐릭터의 번호를 칸에 적은 저장 글자를 만든다. 이름이 기록과 다르거나 그 번호가 이미 다른 칸에 있으면 null */
async function stamp(db, uid, raw, slot, cn) {
  const d = await charRef(db, uid, cn).get(), H = M.heroes(raw); if (!d.exists || !H[slot] || H[slot].nm !== d.data().nm || H.some((h, i) => h && i !== slot && h.cn === cn)) return null;
  const o = JSON.parse(raw); (Array.isArray(o.slots) ? o.slots[slot] : o).cn = cn; if (Array.isArray(o.slots) && slot === 0) o.cn = cn; return JSON.stringify(o);
}
/* 게임이 부르는 입구. 계정은 Firebase가 확인한 로그인 정보(req.auth.uid)만 쓰고, 요청 안에 적힌 계정은 보지 않는다 */
async function call(db, req, now) {
  const uid = req && req.auth && req.auth.uid; if (!uid || typeof uid != 'string') return { ok: false, why: 'login' };
  const d = req.data; if (!d || typeof d != 'object' || Array.isArray(d)) return { ok: false, why: 'op' };
  return run(db, uid, { op: d.op, slot: d.slot, cn: d.cn, sid: d.sid, ep: d.ep, c: d.c, sel: d.sel }, now);
}
module.exports = { call, run, onSave, watch, settle, sweep, pending, tidy, list, stamp, WAIT, STUCK };
/* 승인 뒤 켤 때 필요한 것 (지금은 아무것도 켜지 않는다):
     exports.mastery = onCall({ region, cors: true, maxInstances }, req => call(getFirestore(), req))
     exports.masteryWatch = onDocumentWritten({ document: 'saves/{uid}', region, retry: true }, e => watch(getFirestore(), { id: e.id, uid: e.params.uid, before: 앞 저장, after: 뒤 저장, at: 뒤 저장의 updateTime(ms) }))   저장 검사(checkSave)와 따로 둔다
     exports.masterySweep = onSchedule('every 10 minutes', () => sweep(getFirestore())), exports.masteryTidy = onSchedule('every day 05:00', ...tidy)
     firestore.rules 의 mastery 와 masteryjobs 규칙, 색인 둘(컬렉션 그룹 chars 의 due 오름차순, clean 오름차순) */
