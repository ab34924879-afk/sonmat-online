/* 손맛 온라인 · 저장을 받는 서버 함수 (시험 단계: index.js 에 넣지 않았으므로 배포되지 않는다. 규칙은 savegate.js)
   게임이 지금 Firestore에 보내는 요청과 같은 모양을 받는다: 저장 글자, 아이디, 그리고 "내가 마지막으로 본 저장이 아직 그대로일 때만"이라는 조건.
   한 트랜잭션에서 저장과 등록부를 읽고, 검사하고, 함께 쓴다. 거절하면 저장은 한 글자도 바뀌지 않고 flags 에 까닭을 남긴다(같은 까닭은 10분에 한 번)
   schema: 저장 모양의 판 번호. 지금 서버에 있는 저장보다 낮은 판을 아는 게임(옛 버전)의 저장은 받지 않는다. 그 게임이 모르는 장비와 번호를 지우기 때문이다
   mode: 'enforce' 거절함, 'observe' 까닭만 남기고 받음(처음 켤 때 정상 이용자가 걸리지 않는지 보는 단계) */
'use strict';
const G = require('./savegate'), SCHEMA = 2;
class Say extends Error { constructor(status, why, x) { super(why); this.status = status; this.why = why; Object.assign(this, x); } }
async function put(db, uid, m, o = {}) {
  const now = o.now || Date.now(), mode = o.mode || 'enforce'; let note = null;
  if (!m || typeof m.data != 'string' || m.data.length < 3 || m.data.length > 900000 || typeof m.id != 'string' || !m.id || m.id.length > 40) return { status: 400, why: 'shape' };
  const S = db.doc('saves/' + uid), R = db.doc('saveregs/' + uid);
  try { await db.runTransaction(async t => { note = null; const [s, r] = await t.getAll(S, R), cur = s.exists ? s.data() : null;
      if (m.exists === false && s.exists) throw new Say(409, 'exists'); if (m.updateTime && (!s.exists || iso(s.updateTime) !== m.updateTime)) throw new Say(409, 'stale');
      if (cur && cur.id && cur.id !== m.id) throw new Say(403, 'id'); if ((m.schema | 0) < (cur && cur.b | 0)) throw new Say(426, 'old');
      const j = G.judge(cur && cur.data, m.data, r.exists ? r.data() : null, now, { ...o, since: s.exists ? s.updateTime.toMillis() : now });
      if (!j.ok) { const key = j.why.join(), last = r.exists && r.data().fl || {}; note = { key, fresh: last.k !== key || now - (last.t || 0) > 6e5, reg: r.exists ? r.data() : null, before: cur && cur.data }; if (mode == 'enforce') throw new Say(422, 'refused', { list: j.why }); }
      t.set(S, { data: m.data, id: m.id, t: now, b: Math.max(m.schema | 0, cur && cur.b | 0) }); if (j.reg) t.set(R, { ...j.reg, ...(r.exists && r.data().fl ? { fl: r.data().fl } : {}) }); });
  } catch (e) { if (!(e instanceof Say)) throw e; if (note && note.fresh) await flag(db, uid, m, note, now, mode); return { status: e.status, why: e.why, ...(e.list ? { list: e.list } : {}) }; }
  if (note && note.fresh) await flag(db, uid, m, note, now, mode);
  const s = await S.get(); return { status: 200, updateTime: iso(s.updateTime) };
}
const iso = t => { const d = new Date(t.seconds * 1000).toISOString().slice(0, 19); return d + '.' + String(t.nanoseconds).padStart(9, '0').replace(/(000)+$/, '') + 'Z'; };
async function flag(db, uid, m, note, now, mode) { const b = db.batch(); b.set(db.collection('flags').doc(), { uid, id: m.id, t: now, gate: note.key, mode, raw: m.data.length < 400000 ? m.data : null }); b.set(db.doc('saveregs/' + uid), { fl: { k: note.key, t: now } }, { merge: true }); await b.commit(); }
/* 운영자의 복구와 고치기: 검사를 거치지 않고 쓰되, 등록부에 지금 모습을 다시 적어 다음 저장이 이것과 견주어지게 한다. 누가 왜 했는지 남긴다. 게임에서 부를 수 있는 입구는 없다 */
async function restore(db, uid, data, who, why, o = {}) {
  const now = o.now || Date.now(); if (!who || !why) throw Error('누가, 왜 하는지 적어야 합니다'); const A = G.slots(data); if (!A) throw Error('읽을 수 없는 저장');
  return db.runTransaction(async t => { const S = db.doc('saves/' + uid), R = db.doc('saveregs/' + uid), [s, r] = await t.getAll(S, R); if (!s.exists) throw Error('계정의 저장이 없습니다. 탈퇴한 계정은 되살리지 않습니다'); if (o.updateTime && iso(s.updateTime) !== o.updateTime) throw Error('그 사이 새 저장이 들어와 멈췄습니다');
    const c = r.exists && r.data().c || {}, live = new Set(A.filter(Boolean).map(a => a.cn).filter(Boolean)); if (live.size !== A.filter(a => a && a.cn).length) throw Error('같은 고유 번호가 두 칸에 있습니다');
    A.forEach((a, i) => { if (a && a.cn) { const x = c[a.cn] || { nm: String(a.nm || ''), g: a.gender || 'm', ...G.FREE }; delete x.gone; c[a.cn] = { ...x, slot: i, at: now }; } }); for (const k in c) if (!live.has(k) && !c[k].gone) c[k].gone = now;
    t.set(db.collection('restores').doc(), { uid, who, why, t: now, before: s.data().data }); t.set(S, { data, id: s.data().id, t: now, b: Math.max(SCHEMA, s.data().b | 0), rv: true }); t.set(R, { c }); });
}
module.exports = { put, restore, SCHEMA, iso };
