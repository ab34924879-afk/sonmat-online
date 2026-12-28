/* 손맛 온라인 · 운영자 자동 점검과 알림 (시험 단계: index.js 에 넣지 않았으므로 배포되지 않는다. 규칙은 firebase/trial)
   5분마다 check 가 아래를 보고, 나쁘면 한 번 알리고, 계속 나쁘면 정한 간격으로 다시 알리고, 나으면 나았다고 알린다. 같은 일로 5분마다 울리지 않는다
     queue    숙련 기록의 처리 대기가 밀리거나 막힘 (masteryjobs)
     refuse   저장 검사가 거절한 계정이 갑자기 많음: 이용자들이 속이는 것이 아니라 검사나 새 게임이 틀렸다는 뜻이므로 가장 먼저 봐야 한다
     cheat    한 계정이 거듭 거절됨
     error    서버 함수의 오류 수 (함수들이 oops 로 적는다)
     beat     정해진 시간마다 돌아야 할 일이 멈춤
     backup   백업을 확인한 지 오래됨
     alert    알림 자체를 보내지 못함
   알림 글에는 계정, 이름, 저장 내용을 넣지 않는다. 자세한 것은 운영자만 읽는 문서(flags, masteryjobs, opsalerts)에서 본다
   이 점검이 멈추면 알릴 수 없으므로 health 를 바깥(다른 회사의 시계)에서 부른다. 15분 넘게 점검이 없으면 503 이다 */
'use strict';
const MIN = 6e4, HOUR = 60 * MIN, DAY = 24 * HOUR;
const LIMIT = { queueAge: [30 * MIN, 6 * HOUR], queueN: [100, 1000], refuse: [3, 10], cheat: 3, error: [5, 50], backup: [26 * HOUR, 50 * HOUR], beat: { masterySweep: 35 * MIN, masteryTidy: 26 * HOUR }, stale: 15 * MIN };
const AGAIN = { bad: 6 * HOUR, warn: DAY };   // 계속 나쁠 때 다시 알리는 간격
const lvl = (v, [w, b]) => v >= b ? 'bad' : v >= w ? 'warn' : '', span = ms => ms >= DAY ? Math.floor(ms / DAY) + '일' : ms >= HOUR ? Math.floor(ms / HOUR) + '시간' : Math.floor(ms / MIN) + '분';
const beat = (db, name, now = Date.now()) => db.doc('ops/beat_' + name).set({ t: now });
/* 서버 함수가 잡은 오류를 센다. 한 시간에 문서 하나. 종류마다 수만 적고 내용은 서버 기록(로그)에 남긴다 */
async function oops(db, FV, name, e, now = Date.now()) { const h = Math.floor(now / HOUR), k = (name + '_' + String(e && e.code || e && e.name || 'error')).replace(/[^\w가-힣]/g, '_').slice(0, 60); console.error(name, e); await db.doc('ops/err_' + h).set({ h, n: FV.increment(1), by: { [k]: FV.increment(1) } }, { merge: true }).catch(() => 0); }
/* 지금 모습을 읽어 나쁜 것의 목록을 만든다. 읽기는 한 번에 많아야 210건 남짓 */
async function look(db, now, want = LIMIT) {
  const J = db.collection('masteryjobs'), h = Math.floor(now / HOUR);
  const [first, n, stuck, fl, e0, e1, bk, ...beats] = await Promise.all([J.orderBy('first').limit(1).get(), J.count().get(), J.where('stuck', '==', true).count().get(), db.collection('flags').where('t', '>=', now - HOUR).orderBy('t', 'desc').limit(200).get(), db.doc('ops/err_' + h).get(), db.doc('ops/err_' + (h - 1)).get(), db.doc('ops/backup').get(), ...Object.keys(want.beat).map(k => db.doc('ops/beat_' + k).get())]);
  const out = [], add = (key, level, msg) => { if (level) out.push({ key, level, msg }); };
  const age = first.size ? now - first.docs[0].data().first : 0, q = n.data().count, st = stuck.data().count; add('queue', st ? 'bad' : lvl(age, want.queueAge) === 'bad' || lvl(q, want.queueN) === 'bad' ? 'bad' : lvl(age, want.queueAge) || lvl(q, want.queueN), `숙련 기록 처리 대기 ${q}건, 가장 오래된 것 ${span(age)}, 막힌 것 ${st}건`);
  const G = new Map(), why = new Map(); for (const d of fl.docs) { const x = d.data(); if (!x.gate) continue; G.set(x.uid, (G.get(x.uid) || 0) + 1); for (const w of String(x.gate).split(',')) { const k = w.replace(/^\d:/, ''); why.set(k, (why.get(k) || 0) + 1); } } const top = [...why].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v}`).join(', ');
  add('refuse', lvl(G.size, want.refuse), `한 시간에 저장이 거절된 계정 ${G.size}개 (${top}). 새 게임이나 검사가 틀렸을 수 있음`); const rep = [...G.values()].filter(v => v >= want.cheat).length; add('cheat', rep ? 'warn' : '', `저장이 거듭 거절된 계정 ${rep}개`);
  const E = [e0, e1].filter(x => x.exists).map(x => x.data()), en = E.reduce((a, x) => a + x.n, 0), by = {}; for (const x of E) for (const k in x.by || {}) by[k] = (by[k] || 0) + x.by[k]; add('error', lvl(en, want.error), `두 시간 안의 서버 오류 ${en}건 (${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k + ' ' + v).join(', ')})`);
  Object.keys(want.beat).forEach((k, i) => { const b = beats[i], a = b.exists ? now - b.data().t : Infinity; add('beat_' + k, a > want.beat[k] ? 'bad' : '', `${k} 가 ${b.exists ? span(a) + ' 동안' : '한 번도'} 돌지 않음`); });
  const ba = bk.exists ? now - bk.data().t : Infinity; add('backup', !bk.exists || bk.data().ok === false ? 'bad' : lvl(ba, want.backup), !bk.exists ? '백업을 확인한 기록이 없음' : bk.data().ok === false ? '마지막 백업 확인이 실패함' : `백업을 확인한 지 ${span(ba)}`);
  return { bad: out, queue: { n: q, age, stuck: st }, refuse: G.size, errors: en };
}
/* 알림 문서 opsalerts/{key} = { open, level, msg, first, last, sent, tries }. send(글) 이 실패하면 sent 를 올리지 않으므로 다음 점검이 다시 보낸다
   점검 둘이 겹쳐 돌아도 보낼 차례를 트랜잭션으로 하나만 잡는다(hold 2분) */
async function check(db, send, now = Date.now(), want = LIMIT) {
  const L = await look(db, now, want), old = (await db.collection('opsalerts').where('open', '==', true).get()).docs, bad = new Map(L.bad.map(x => [x.key, x])), sent = []; let failed = 0;
  const say = async (key, plan) => { const ref = db.doc('opsalerts/' + key); const p = await db.runTransaction(async t => { const d = await t.get(ref), o = d.exists ? d.data() : null, x = plan(o); if (!x) return null; const busy = x.text && o && o.hold > now; t.set(ref, { ...o, ...x.set, ...(x.text && !busy ? { hold: now + 2 * MIN } : {}) }); return busy ? null : x; }); if (!p || !p.text) return;
    try { await send(p.text); sent.push(p.text); await ref.set({ ...p.done, hold: 0, tries: 0 }, { merge: true }); } catch (e) { failed++; await ref.set({ hold: 0, tries: ((await ref.get()).data().tries || 0) + 1, code: String(e.message).slice(0, 80) }, { merge: true }); } };
  for (const [key, x] of bad) await say(key, o => { const fresh = !o || !o.open, set = { open: true, level: x.level, msg: x.msg, first: fresh ? now : o.first, last: now, ...(fresh ? { sent: 0, told: '' } : {}) }, up = !fresh && o.told === 'warn' && x.level === 'bad', due = fresh || !o.sent || up || now - o.sent >= AGAIN[x.level];
    return { set, text: due ? `[${x.level === 'bad' ? '위험' : '주의'}] ${x.msg}${!fresh && o.sent ? ` (${span(now - o.first)}째)` : ''}` : '', done: { sent: now, told: x.level } }; });
  for (const d of old) if (!bad.has(d.id)) await say(d.id, o => !o || !o.open ? null : !o.sent ? { set: { open: false, last: now } } : { set: { last: now }, text: `[나음] ${o.msg} → 지금은 괜찮음 (${span(now - o.first)} 만에)`, done: { open: false, sent: 0 } });
  await db.doc('ops/health').set({ t: now, bad: L.bad.map(x => x.key), queue: L.queue, refuse: L.refuse, errors: L.errors, failed }); return { sent, failed, bad: L.bad };
}
/* 바깥에서 부르는 짧은 답. 계정 정보도 수도 없다 */
async function health(db, now = Date.now()) { const h = await db.doc('ops/health').get(); if (!h.exists || now - h.data().t > LIMIT.stale) return { status: 503, body: 'stale' }; const x = h.data(); return x.failed ? { status: 503, body: 'alert-send' } : { status: 200, body: x.bad.length ? 'watch' : 'ok' }; }
/* 웹훅으로 보내기. 8초 안에 답이 없으면 실패다. 주소는 비밀 값으로 두고 기록에 남기지 않는다 */
const hook = (url, name = 'text') => async text => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ [name]: text }), signal: AbortSignal.timeout(8000) }).catch(e => { throw Error(e.name === 'TimeoutError' ? 'timeout' : 'network'); }); if (!r.ok) throw Error('http ' + r.status); };
module.exports = { check, look, health, beat, oops, hook, LIMIT, AGAIN };
/* 승인 뒤 켤 때: opsCheck = onSchedule('every 5 minutes', () => check(db, hook(비밀 값))), opsHealth = onRequest(health), masterySweep 과 masteryTidy 가 끝날 때 beat, 백업 확인이 끝날 때 ops/backup = {t, ok}
   바깥 시계(예: GitHub Actions 예약 실행)가 opsHealth 를 15분마다 부르고 200 이 아니면 실패로 끝나게 해, GitHub 이 운영자에게 메일을 보내게 한다 */
