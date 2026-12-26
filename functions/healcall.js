/* 손맛 온라인 · 파티 회복 확인 함수 (B-238). 규칙은 heal.js, 여기는 저장소 읽고 쓰기만.
   Firestore (서버만 씀)
     hstate/{uid}      활성 세션, 마지막 순번과 최근 결과, MP, 대기시간, 파티 번호, 능력치
     parties/{pid}     파티원 명단
     pinv/{받는이_보낸이} 파티 신청
     casts/{시전 ID}    아직 전달을 마치지 않은 회복 (전달하면 지움)
   Realtime Database
     heal/{서버}/{uid}/{시전 ID}  회복함 (받는 사람만 읽음, 서버만 씀)
     hses/{uid}                   활성 세션 번호 (본인만 읽음)
   아직 index.js에 넣지 않았다: 운영자 승인 전에는 배포 목록에 들어가지 않게 한다. */
'use strict';
const { randomBytes } = require('crypto');
const H = require('./heal'), D = require('./duel');
const SRVS = ['yeomyeong'], okUid = u => typeof u == 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u), rid = n => randomBytes(n).toString('hex');
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* fs: Firestore, db: Realtime Database, now: 시각, fault: 시험에서만 쓰는 고장 넣기 */
function make({ fs, db, now = Date.now, rnd = Math.random, fault = {}, wait = [150, 600] }) {
  const RATE = new Map(); let off = { v: false, t: -1e9 };
  const no = why => ({ ok: false, why }), hs = u => fs.doc('hstate/' + u), pt = p => fs.doc('parties/' + p);
  const posOf = async (srv, l, u) => { const v = (await db.ref(`pres/${srv}/L${l}/${u}`).get()).val(); return v && Number.isFinite(v.x) && Number.isFinite(v.y) && now() - (v.t || 0) < 20000 ? { x: v.x, y: v.y } : null; };
  /* 저장 기록에서 캐릭터를 읽음 */
  function hero(snap, uid, slot) { const d = snap.data(); if (!d) return null; let o; try { o = JSON.parse(d.data); } catch (e) { return null; } const c = Array.isArray(o.slots) ? o.slots[slot] : slot === 0 ? o : null; return c && c.lv ? { s: H.sheet(D.fighter(uid, c, '')), mp: +c.mp || 0, sv: snap.updateTime.toMillis() } : null; }

  async function deliver(c) {
    if (now() - c.t > H.LIFE) return false;
    const up = {}; for (const u in c.to) up[`heal/${c.srv}/${u}/${c.id}`] = H.mail(c, u);
    for (let i = 0; ; i++) {
      try { if (fault.push) await fault.push(i); await db.ref().update(up); break; }
      catch (e) { if (i >= wait.length || now() - c.t > H.LIFE) return false; await sleep(wait[i]); }
    }
    /* 전달은 끝났다. 이 표시가 실패해도 같은 자리에 다시 쓰일 뿐이라 두 번 들어가지 않는다 */
    try { if (fault.done) await fault.done(); await fs.doc('casts/' + c.id).delete(); } catch (e) { }
    return true;
  }
  const act = {
    async open(uid, m) {
      if (![0, 1, 2].includes(m.slot)) return no('bad'); const ses = rid(8);
      const r = await fs.runTransaction(async t => {
        const [a, b] = await t.getAll(hs(uid), fs.doc('saves/' + uid)), c = hero(b, uid, m.slot); if (!c) return no('save');
        const h = H.open(a.exists ? a.data() : null, Object.assign({ ses, slot: m.slot }, c), now());
        if (h.pid) { const p = await t.get(pt(h.pid)); if (!p.exists || !p.data().m[uid]) h.pid = ''; }
        t.set(hs(uid), h); return { ok: true, ses, pid: h.pid, mp: Math.floor(h.mp) };
      });
      if (r.ok) await db.ref('hses/' + uid).set(ses); return r;
    },
    /* 장비를 바꾸거나 레벨이 오른 뒤, 게임이 저장을 마치고 부름 */
    async refresh(uid, m) {
      return fs.runTransaction(async t => {
        const [a, b] = await t.getAll(hs(uid), fs.doc('saves/' + uid)); if (!a.exists || a.data().ses !== m.ses) return no('session');
        const h = a.data(), c = hero(b, uid, h.slot); if (!c) return no('save'); if (c.sv <= h.sv) return { ok: true };
        t.set(hs(uid), H.refresh(h, c.s, c.sv, now())); return { ok: true };
      });
    },
    async invite(uid, m) {
      if (!okUid(m.to) || m.to === uid) return no('bad');
      return fs.runTransaction(async t => {
        const h = await t.get(hs(uid)); if (!h.exists || h.data().ses !== m.ses) return no('session');
        const pid = h.data().pid, p = pid ? await t.get(pt(pid)) : null; if (p && p.exists && Object.keys(p.data().m).length >= H.MAX_PARTY) return no('full');
        t.set(fs.doc(`pinv/${m.to}_${uid}`), { t: now() }); return { ok: true };
      });
    },
    async accept(uid, m) {
      if (!okUid(m.from) || m.from === uid) return no('bad'); const np = rid(9);
      return fs.runTransaction(async t => {
        const iv = fs.doc(`pinv/${uid}_${m.from}`), [i, a, b] = await t.getAll(iv, hs(uid), hs(m.from)); if (!a.exists || a.data().ses !== m.ses) return no('session');
        if (!i.exists || now() - i.data().t > H.INV_MS || !b.exists) return no('gone'); if (a.data().pid) return no('in');
        const pid = b.data().pid || np, p = b.data().pid ? await t.get(pt(pid)) : null, d = p && p.exists ? p.data() : { lead: m.from, m: { [m.from]: 1 }, v: 0 };
        if (Object.keys(d.m).length >= H.MAX_PARTY) return no('full');
        t.set(pt(pid), { lead: d.lead, m: Object.assign({}, d.m, { [uid]: 1 }), v: d.v + 1 }); t.update(hs(uid), { pid }); if (!b.data().pid) t.update(hs(m.from), { pid }); t.delete(iv);
        return { ok: true, pid };
      });
    },
    async leave(uid, m) {
      return fs.runTransaction(async t => {
        const a = await t.get(hs(uid)); if (!a.exists || a.data().ses !== m.ses) return no('session'); const pid = a.data().pid; if (!pid) return { ok: true };
        const p = await t.get(pt(pid)), d = p.exists ? p.data() : null; t.update(hs(uid), { pid: '' }); if (!d) return { ok: true };
        const left = Object.assign({}, d.m); delete left[uid]; const k = Object.keys(left);
        if (k.length < 2) { t.delete(pt(pid)); for (const u of k) t.update(hs(u), { pid: '' }); } else t.set(pt(pid), { lead: d.lead === uid ? k[0] : d.lead, m: left, v: d.v + 1 });
        return { ok: true };
      });
    },
    async cast(uid, m) {
      const near = Array.isArray(m.near) ? m.near : []; if (!Number.isInteger(m.sn) || m.sn < 1 || (m.to != null && !okUid(m.to)) || near.length > 8 || !near.every(okUid) || !Number.isInteger(m.l) || m.l < 0 || m.l > 98 || (m.pid && !/^[0-9a-f]{18}$/.test(m.pid))) return no('bad');
      if (!m.pid) return no('party');
      const who = [...new Set([uid, m.to, ...near].filter(Boolean))], P = await Promise.all(who.map(u => posOf(m.srv, m.l, u))), pos = {}; who.forEach((u, i) => { pos[u] = P[i]; });
      let sent = null; if (fault.before) await fault.before();
      const r = await fs.runTransaction(async t => {
        sent = null; const [a, p] = await t.getAll(hs(uid), pt(m.pid)); if (!a.exists) return no('session'); const h = a.data(), old = H.seen(h, m); if (old) return old;
        if (h.pid !== m.pid) return no('party'); const at = now(), x = H.cast(h, p.exists ? p.data() : null, uid, m, pos, at, rnd); if (!x.ok) return x;
        const c = { id: x.id, by: uid, srv: m.srv, pid: m.pid, k: m.k, t: at, to: x.to }; if (x.zone) c.zone = x.zone;
        t.set(hs(uid), x.h); t.set(fs.doc('casts/' + x.id), c); sent = c; if (fault.commit) await fault.commit(); return { ok: true, id: x.id, to: x.to };
      });
      if (fault.after) await fault.after();
      if (sent) r.sent = await deliver(sent);
      else if (r.again && r.ok) { const c = await fs.doc('casts/' + r.id).get(); r.sent = c.exists ? await deliver(c.data()) : true; }
      return r;
    }
  };
  async function call(uid, m) {
    if (!uid) return no('auth'); if (!m || typeof m != 'object' || !SRVS.includes(m.srv) || !Object.prototype.hasOwnProperty.call(act, m.a) || JSON.stringify(m).length > 2000) return no('bad');
    const sec = Math.floor(now() / 1000), q = RATE.get(uid); if (q && q[0] === sec) { if (++q[1] > 4) return no('rate'); } else { if (RATE.size > 5000) RATE.clear(); RATE.set(uid, [sec, 1]); }
    if (now() - off.t > 30000) off = { v: (await db.ref('cfg/healOff').get()).val() === true, t: now() };
    if (off.v && m.a === 'cast') return no('off');
    return act[m.a](uid, m);
  }
  /* 1분마다: 전달하지 못한 회복을 다시 보내고, 때를 놓친 것은 지우고 센다 */
  async function sweep() {
    const q = await fs.collection('casts').where('t', '<', now() - 3000).limit(200).get(); let sent = 0, late = 0;
    for (const d of q.docs) { const c = d.data(); if (now() - c.t <= H.LIFE) { if (await deliver(c)) sent++; } else { await d.ref.delete(); late++; } }
    return { sent, late };
  }
  return { call, sweep };
}
module.exports = { make };
