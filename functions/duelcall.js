/* 손맛 온라인 · 결투장 심판 함수 (B-062). 규칙은 duel.js, 여기는 접속 확인과 저장소 읽고 쓰기만.
   Realtime Database
     duel/{서버}/now        지금 하는 결투 한 판 (읽기: 로그인한 사람, 쓰기: 이 함수만)
     duel/{서버}/ask/{uid}  받은 신청 (읽기: 받은 사람만)
     duelp/{결투 id}        시작할 때 읽은 두 사람의 능력치 재료 (아무도 못 읽음)
     duelx/{uid}            끊김 횟수와 신청 제한 (아무도 못 읽음) */
'use strict';
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getFirestore } = require('firebase-admin/firestore');
const { getDatabaseWithUrl } = require('firebase-admin/database');
const { randomBytes } = require('crypto');
const D = require('./duel');

const URL = process.env.DUEL_DB_URL || 'https://sonmat-online-default-rtdb.asia-southeast1.firebasedatabase.app';
const SRVS = ['yeomyeong'];
const FS = new Map();       // 결투 id → 두 사람 능력치 재료 (한 번 읽으면 기억)
const RATE = new Map();     // uid → [초, 횟수]
const db = () => getDatabaseWithUrl(URL);
const val = async p => (await db().ref(p).get()).val();
const no = why => ({ ok: false, why, now: Date.now() });

async function posOf(srv, uid) {
  const v = await val(`pres/${srv}/L0/${uid}`);
  return v && Number.isFinite(v.x) && Number.isFinite(v.y) ? { x: v.x, y: v.y, t: v.t || 0 } : null;
}
async function hero(uid, slot) {
  const s = (await getFirestore().doc(`saves/${uid}`).get()).data(); if (!s) return null;
  let o = null; try { o = JSON.parse(s.data); } catch (e) { return null; }
  const c = Array.isArray(o.slots) ? o.slots[slot] : slot === 0 ? o : null;
  return c && c.lv ? D.fighter(uid, c, s.id + '@sonmat-online.game') : null;
}
async function fighters(id) {
  if (!FS.has(id)) { const f = await val(`duelp/${id}`); if (!f) return null; if (FS.size > 50) FS.clear(); FS.set(id, f); }
  return FS.get(id);
}
/* 끝난 판 정리: 끊김 횟수 세기, 능력치 재료 지우기. 트랜잭션이 끝낸 호출 하나만 여기로 온다 */
async function closed(d) {
  const jobs = [db().ref(`duelp/${d.id}`).remove()];
  if (d.res.why == 'cut' && d.res.cut) jobs.push(db().ref(`duelx/${d[d.res.cut].u}`).transaction(x => D.cutCount(x, Date.now())));
  await Promise.all(jobs);
}

/* 두 사람이 모두 떠나 아무도 확인하지 않는 판이 결투장을 막지 않게, 새 신청이 대신 확인한다. 아직 진행 중이면 true */
async function busy(root, srv) {
  const c = await val(`${root}/now`); if (!D.live(c, Date.now())) return false;
  const [a, b] = await Promise.all([posOf(srv, c.a.u), posOf(srv, c.b.u)]), now = Date.now();
  const t = await db().ref(`${root}/now`).transaction(d => {
    if (!d) return null; if (d.id !== c.id || d.st != 'fight') return undefined;
    D.check(d, { a, b }, now); return JSON.parse(JSON.stringify(d));
  });
  const d = t.snapshot.val(); if (t.committed && d && d.st == 'done') await closed(d);
  return D.live(d, now);
}

exports.duel = onCall({ region: 'asia-southeast1', memory: '256MiB', cpu: 1, concurrency: 80, maxInstances: 3, timeoutSeconds: 20, cors: true }, async req => {
  const uid = req.auth && req.auth.uid; if (!uid) throw new HttpsError('unauthenticated', 'login');
  const m = req.data && typeof req.data == 'object' ? req.data : {}, srv = m.srv, sec = Math.floor(Date.now() / 1000), r = RATE.get(uid);
  if (!SRVS.includes(srv)) throw new HttpsError('invalid-argument', 'srv');
  if (r && r[0] === sec) { if (++r[1] > 25) return no('rate'); } else { if (RATE.size > 5000) RATE.clear(); RATE.set(uid, [sec, 1]); }
  const root = `duel/${srv}`, okUid = u => typeof u == 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u), okSlot = [0, 1, 2].includes(m.slot);

  if (m.a == 'ask') {
    if (!okUid(m.to) || m.to === uid || !okSlot) return no('bad');
    const [x, full, p, q, f] = await Promise.all([val(`duelx/${uid}`), busy(root, srv), posOf(srv, uid), posOf(srv, m.to), hero(uid, m.slot)]), now = Date.now();
    if (x && x.until > now) return Object.assign(no('ban'), { until: x.until });
    if (full) return no('busy'); if (!f) return no('save');
    if (!p || !q || !D.nearRing(p) || !D.nearRing(q)) return no('place');
    // 답을 기다리는 다른 신청이 있으면 덮어쓰지 않는다
    const got = await db().ref(`${root}/ask/${m.to}`).transaction(a => a && !a.no && a.u !== uid && now - a.t < D.ASK_MS ? undefined : { u: uid, n: f.n, l: f.lv, c: f.cls, s: m.slot, t: now });
    return got.committed ? { ok: true, now } : no('asked');
  }
  if (m.a == 'no') {
    const a = await val(`${root}/ask/${uid}`); if (!a || a.no) return no('gone');
    await Promise.all([db().ref(`${root}/ask/${uid}`).remove(), db().ref(`${root}/ask/${a.u}`).set({ no: 1, u: uid, t: Date.now() })]);
    return { ok: true, now: Date.now() };
  }
  if (m.a == 'yes') {
    const a = await val(`${root}/ask/${uid}`); if (!a || a.no || a.u !== m.from || Date.now() - a.t > D.ASK_MS || !okSlot) return no('gone');
    const [p, q, fa, fb] = await Promise.all([posOf(srv, a.u), posOf(srv, uid), hero(a.u, a.s), hero(uid, m.slot)]);
    if (!fa || !fb) return no('save'); if (!p || !q || !D.nearRing(p) || !D.nearRing(q)) return no('place');
    const id = randomBytes(9).toString('hex'), now = Date.now();
    await db().ref(`duelp/${id}`).set({ a: fa, b: fb });
    const t = await db().ref(`${root}/now`).transaction(c => D.live(c, now) ? undefined : D.create(id, fa, fb, now));
    await db().ref(`${root}/ask/${uid}`).remove();
    if (!t.committed) { await db().ref(`duelp/${id}`).remove(); return no('busy'); }
    return { ok: true, now, id };
  }
  // 결투 중: 때리기, 강화, 회복, 확인
  if (!['hit', 'buff', 'heal', 'sanc', 'check'].includes(m.a) || typeof m.id != 'string' || !/^[0-9a-f]{18}$/.test(m.id)) return no('bad');
  const cur = await val(`${root}/now`); if (!cur || cur.id !== m.id) return no('gone'); if (cur.st != 'fight') return no('over');
  const s = D.sideOf(cur, uid); if (!s) return no('bad');
  const [fs, pa, pb] = await Promise.all([fighters(m.id), posOf(srv, cur.a.u), posOf(srv, cur.b.u)]); if (!fs) return no('gone');
  const now = Date.now(); let why = null, end = false;
  const t = await db().ref(`${root}/now`).transaction(d => {
    why = null; end = false; if (!d) return null; if (d.id !== m.id || d.st != 'fight') { why = 'over'; return undefined; }
    D.check(d, { a: pa, b: pb }, now);
    if (d.st == 'fight' && m.a != 'check') why = D.act(d, s, fs, m, { a: pa, b: pb }, now);
    end = d.st == 'done'; return JSON.parse(JSON.stringify(d));
  });
  if (t.committed && end) await closed(t.snapshot.val());
  return why ? no(why) : { ok: true, now };
});
