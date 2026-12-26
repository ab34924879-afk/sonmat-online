// 파티 회복 확인 함수 시험 (B-238). 가상 서버의 실제 트랜잭션으로 중복, 동시 요청, 중간 종료, 전달 실패를 본다.
// 실행: npx firebase emulators:exec --only firestore,database --project sonmat-heal "node firebase/heal.test.mjs"
// firebase-admin은 functions/ 의 것을 쓴다 (cd functions && npm ci)
import { createRequire } from 'node:module';
import fs0 from 'node:fs';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app'), { getFirestore } = require('firebase-admin/firestore'), { getDatabaseWithUrl } = require('firebase-admin/database');
const { make } = require('./healcall'), H = require('./heal'), PRJ = 'sonmat-heal', DBH = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
initializeApp({ projectId: PRJ }); const fs = getFirestore(), db = getDatabaseWithUrl(`http://${DBH}/?ns=${PRJ}-default-rtdb`);
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n, x === undefined ? '' : JSON.stringify(x)); };
let T = Date.now(); const now = () => T, S = { srv: 'yeomyeong', l: 0 };
const fault = {}, one = make({ fs, db, now, fault, wait: [5, 5] }), two = make({ fs, db, now, fault, wait: [5, 5] }); /* 서로 다른 함수 인스턴스 둘 */
let N = 0; const slot = (cls, o = {}) => ({ nm: 'x', cls, clsLv: 10, lv: 28, xp: 0, hp: 200, mp: 200, gold: 1, learn: ['sk:heal', 'sk:heal2', 'sk:star'], hpA: Array(27).fill(7), hpF: 28, inv: { bag: [], eq: { w: cls === 'mage' ? 'st_star+3' : 'w_knight+3' } }, wv: 4, ...o });
class U { constructor(cls, o) { this.id = 'u' + (++N) + 'x' + T.toString(36); this.cls = cls; this.o = o; this.sn = 0; }
  save(o = this.o) { this.o = o; return fs.doc('saves/' + this.id).set({ data: JSON.stringify({ v: 2, slots: [slot(this.cls, o), slot('knight'), null] }), id: this.id, t: T }); }
  at(x = 10, y = 10, l = 0) { return db.ref(`pres/yeomyeong/L${l}/${this.id}`).set({ x, y, t: T, h: 100 }); }
  go(a, m = {}, f = one) { T += 260; return f.call(this.id, { ...S, a, ses: this.ses, pid: this.pid, ...m }); }
  async open(s = 0) { const r = await this.go('open', { slot: s }); this.ses = r.ses; this.pid = r.pid; this.sn = 0; return r; }
  cast(to, m = {}, f) { return this.go('cast', { k: 'heal', to: to && to.id, sn: ++this.sn, ...m }, f); }
  async box() { return (await db.ref('heal/yeomyeong/' + this.id).get()).val() || {}; }
  async st() { return (await fs.doc('hstate/' + this.id).get()).data(); } }
const make1 = async (cls, o) => { const u = new U(cls, o); await u.save(); await u.at(); await u.open(); return u; };
const join = async (a, b) => { await a.go('invite', { to: b.id }); const r = await b.go('accept', { from: a.id }); a.pid = b.pid = r.pid; return r; };
const len = async u => Object.keys(await u.box()).length, casts = async () => (await fs.collection('casts').get()).size;
const heal = (r, u) => r.ok && r.to[u.id];

let a = await make1('mage'), b = await make1('knight'), c = await make1('knight'), r;
r = await a.cast(b); ok('파티가 아니면 거절', r.why === 'party', r); r = await b.go('accept', { from: a.id }); ok('신청 없이 수락하면 거절', r.why === 'gone', r);
r = await join(a, b); ok('신청하고 수락하면 파티', r.ok && r.pid, r);
r = await a.cast(b); let s = await a.st(); ok('회복: 회복함 1개, MP 14 줄고 전달 기록은 지워짐', heal(r, b) >= 51 && r.sent && await len(b) === 1 && Math.round(H.mpNow(s, T)) <= 202 - 14 + 1 && await casts() === 0, [r, Math.round(s.mp)]);
const m0 = { sn: a.sn }; r = await Promise.all([1, 2, 3].map(i => a.go('cast', { k: 'heal', to: b.id, ...m0 }, i % 2 ? one : two))); let s2 = await a.st(); ok('같은 요청을 3번 다시 보내도 회복 1개, MP 그대로', r.every(x => x.ok && x.again) && await len(b) === 1 && s2.mp === s.mp);
r = await a.go('cast', { k: 'heal2', to: b.id, ...m0 }); ok('같은 순번에 다른 내용은 거절', r.why === 'changed', r);
r = await a.cast(b); ok('대기시간 안의 회복은 거절', r.why === 'wait', r);
T += 2000; await a.at(); await b.at(); const e0 = (await a.st()).mp; r = await Promise.all([a.cast(b, {}, one), a.cast(b, {}, two)]); ok('동시에 온 다른 시전 둘: 하나만 됨', r.filter(x => x.ok).length === 1 && r.some(x => x.why === 'wait') && await len(b) === 2, r.map(x => x.why || 'ok'));
T += 9000; await a.at(); await b.at(); a.sn++; r = await Promise.all(Array.from({ length: 4 }, (_, i) => (i % 2 ? one : two).call(a.id, { ...S, a: 'cast', ses: a.ses, pid: a.pid, k: 'heal', to: b.id, sn: a.sn }))); ok('같은 요청이 동시에 4번: 확정은 1번', r.every(x => x.ok) && r.filter(x => !x.again).length === 1 && await len(b) === 3, r.map(x => !!x.again));
for (const [n, m, w] of [['대상이 파티원이 아니면 거절', { to: c.id }, 'party'], ['남의 파티 번호를 대면 거절', { pid: 'f'.repeat(18) }, 'party'], ['없는 스킬은 거절', { k: 'x' }, 'skill'], ['배우지 않은 보호 구역은 거절', { k: 'sanc', to: undefined }, 'skill'], ['다른 세션 번호는 거절', { ses: 'zz' }, 'session']]) { T += 3000; await a.at(); await b.at(); await c.at(); r = await a.cast(b, m); ok(n, r.why === w, r); }
r = await a.cast(b, { n: 9999 }); ok('보낸 회복량은 쓰지 않음', r.ok && heal(r, b) < 90, r.to);
T += 3000; await a.at(); await b.at(25, 10); r = await a.cast(b); ok('9칸보다 멀면 거절', r.why === 'far', r); await b.at(10, 10, 1); await db.ref(`pres/yeomyeong/L0/${b.id}`).remove(); r = await a.cast(b); ok('다른 층이면 거절', r.why === 'place', r); await b.at();
r = await b.cast(a); ok('기사는 회복을 쓰지 못함', r.why === 'skill', r);
/* MP */
{ const d = await make1('mage', { mp: 30, learn: ['sk:heal'], lv: 19, hpA: Array(18).fill(7) }), e = await make1('knight'); await join(d, e); let k = 0, w; for (let i = 0; i < 40; i++) { T += 2000 - 260; await d.at(); await e.at(); w = await d.cast(e); if (w.ok) k++; }
  const x = await d.st(); ok('MP가 모자라면 멈춤: 80초에 40번 시도', w.why === 'mp' || k < 12, [k + '번 성공', '계산상 최대 ' + Math.floor((30 + x.s.tick + 80 * x.s.rate) / 14) + '번']);
  const p0 = H.mpNow(await d.st(), T); await d.open(); ok('나갔다 들어와도 MP가 채워지지 않음', H.mpNow(await d.st(), T) <= p0 + 2, [Math.round(p0), Math.round((await d.st()).mp)]); d.pid = e.pid;
  T += 1000; await d.save({ mp: 9, learn: ['sk:heal'], lv: 20, hpA: Array(19).fill(7) }); T += 1000; await fs.doc('saves/' + d.id).update({ t: T }); r = await d.go('refresh'); const y = await d.st(); ok('레벨이 오르면 다시 읽고 MP가 가득 참', r.ok && y.s.lv === 20 && y.mp === y.s.mm, [y.s.lv, y.mp]); }
/* 여러 명, 보호 구역 */
{ const d = await make1('mage', { learn: ['sk:heal', 'sk:heal2', 'j2:ml'], lv: 40, hpA: Array(39).fill(7) }), e = await make1('knight'), f = await make1('knight'), g = await make1('knight'), h = await make1('knight'); await join(d, e); await join(d, f); await join(d, g); r = await d.go('invite', { to: h.id }); ok('5번째는 신청할 수 없음', r.why === 'full', r);
  for (const u of [d, e, f]) await u.at(); await g.at(40, 40); r = await d.cast(e, { k: 'heal2', near: [f.id, g.id, h.id] }); ok('생명의 샘: 대상은 전부, 5칸 안은 절반, 먼 사람과 남은 없음', r.ok && r.to[f.id] === Math.round(r.to[e.id] / 2) && r.to[d.id] === r.to[f.id] && !r.to[g.id] && !r.to[h.id] && await len(f) === 1, Object.values(r.to || {}));
  r = await d.cast(null, { k: 'sanc' }); const z = Object.values(await e.box()).find(x => x.k === 'sanc'); ok('보호 구역: 한 번 호출로 10회차 내용을 받음', r.ok && z && z.z.c === 10 && z.z.R === 2.4 && z.n === Math.round((await d.st()).s.hp * .03), z && z.z);
  r = await f.go('leave'); f.pid = ''; T += 3000; for (const u of [d, e, f]) await u.at(); r = await d.cast(f); ok('나간 사람은 바로 회복을 받지 못함', r.why === 'party', r); r = await d.cast(e); ok('남은 파티는 그대로', r.ok, r.why);
  T += 3000; for (const u of [d, e]) await u.at(); const [x, y] = await Promise.all([d.cast(e, {}, one), e.go('leave', {}, two)]); const last = await d.st(); ok('회복과 탈퇴가 동시에 와도 상태가 어긋나지 않음', y.ok && (x.ok || x.why === 'party') && (await len(e)) === (x.ok ? 4 : 3), [x.why || 'ok', await len(e)]);
  T += 3000; for (const u of [d, g]) await u.at(); r = await d.cast(g); ok('셋째가 나간 뒤에도 둘은 파티', r.ok, r.why); }
/* 세션 교체 */
{ T += 3000; await a.at(); await b.at(); const o = a.ses, n0 = await len(b); const q = [a.cast(b), one.call(a.id, { ...S, a: 'open', slot: 0 })]; const [x, y] = await Promise.all(q); const old = await a.go('cast', { ses: o, sn: 900, k: 'heal', to: b.id }); ok('다른 기기로 들어오면 이전 세션은 거절', y.ok && old.why === 'session' && (await db.ref('hses/' + a.id).get()).val() === y.ses, [x.why || 'ok', old.why]); a.ses = y.ses; a.sn = 0; ok('새 기기에서도 파티가 이어짐', y.pid === a.pid, y.pid); T += 3000; await a.at(); await b.at(); r = await a.cast(b); ok('새 세션에서 회복', r.ok && await len(b) === n0 + (x.ok ? 2 : 1), r.why); }
/* 중간에 꺼짐, 전달 실패 */
const reset = async () => { for (const k in fault) delete fault[k]; T += 9500; await a.at(); await b.at(); }, boom = () => { throw new Error('꺼짐'); };
{ await reset(); const m = (await a.st()).mp, n = await len(b); fault.before = boom; let x = await a.cast(b).catch(e => e.message); ok('확정 직전에 꺼짐: 아무것도 바뀌지 않음', x === '꺼짐' && (await a.st()).mp === m && await len(b) === n && await casts() === 0); delete fault.before; r = await a.go('cast', { k: 'heal', to: b.id, sn: a.sn }); ok('같은 요청으로 다시: 한 번만 회복', r.ok && !r.again && await len(b) === n + 1, r.why);
  await reset(); fault.commit = boom; x = await a.cast(b).catch(e => e.message); ok('확정이 실패하면 MP·대기시간·기록 모두 그대로', x === '꺼짐' && await len(b) === n + 1 && await casts() === 0 && (await a.st()).sn === a.sn - 1);
  await reset(); const m1 = (await a.st()).mp; fault.after = boom; x = await a.cast(b).catch(e => e.message); const mm = (await a.st()).mp; ok('확정 직후에 꺼짐: 전달 전 기록이 남음', x === '꺼짐' && await casts() === 1 && await len(b) === n + 1); delete fault.after; r = await a.go('cast', { k: 'heal', to: b.id, sn: a.sn }); ok('응답을 못 받아 다시 요청: 같은 회복이 전달되고 MP는 다시 줄지 않음', r.ok && r.again && r.sent && (await a.st()).mp === mm && await len(b) === n + 2 && await casts() === 0, r.why);
  await reset(); fault.push = i => { if (i < 2) boom(); }; r = await a.cast(b); ok('회복함 쓰기가 2번 실패해도 3번째에 전달', r.ok && r.sent && await len(b) === n + 3);
  await reset(); fault.push = boom; r = await a.cast(b); ok('계속 실패: 확정은 되고 전달 기록이 남음', r.ok && r.sent === false && await casts() === 1 && await len(b) === n + 3); delete fault.push; T += 4000; r = await two.sweep(); ok('정리 작업이 유효 시간 안에 다시 보냄', r.sent === 1 && await len(b) === n + 4 && await casts() === 0, r);
  await reset(); fault.done = boom; r = await a.cast(b); const n5 = await len(b); ok('전달 완료 표시가 실패', r.sent && await casts() === 1 && n5 === n + 5); delete fault.done; T += 4000; r = await one.sweep(); ok('다시 보내도 같은 자리라 하나', await len(b) === n5 && await casts() === 0, r);
  await reset(); fault.push = boom; await a.cast(b); delete fault.push; T += 16000; r = await a.go('cast', { k: 'heal', to: b.id, sn: a.sn }); ok('15초가 지난 뒤 다시 요청하면 전달하지 않음', r.ok && r.again && r.sent === false && await len(b) === n5, r.sent); r = await one.sweep(); ok('때를 놓친 기록은 지우고 셈', r.late === 1 && await casts() === 0, r); }
/* 오래된 순번 */
{ const sn = a.sn; await reset(); a.sn += 20; r = await a.cast(b); ok('건너뛴 순번은 됨', r.ok, r.why); const n = await len(b); r = await a.go('cast', { k: 'heal', to: b.id, sn }); ok('결과를 잊은 오래된 순번은 새 시전이 아님', r.why === 'old' && await len(b) === n, r); }
r = await one.call(null, { ...S, a: 'open', slot: 0 }); ok('로그인하지 않으면 거절', r.why === 'auth'); T += 2000; r = await Promise.all(Array.from({ length: 7 }, () => one.call(c.id, { ...S, a: 'refresh', ses: c.ses }))); ok('1초에 4번까지만', r.filter(x => x.why === 'rate').length === 3);
await db.ref('cfg/healOff').set(true); T += 31000; await a.at(); await b.at(); r = await a.cast(b); ok('비상 중단 스위치', r.why === 'off', r); await db.ref('cfg/healOff').remove(); T += 31000; await a.at(); await b.at(); r = await a.cast(b); ok('스위치를 끄면 다시 됨', r.ok, r.why);
/* 회복량 식이 게임과 같은지 */
{ const html = fs0.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), src = html.match(/const healAmt=b=>\{[^\n]*?\};/)[0], bad = []; for (let lv = 1; lv <= 50; lv++) for (const sp of [0, 7, 23]) for (const big of [0, 1]) { const g = new Function('P', 'spellBonus', src + 'return healAmt')({ lv }, () => sp)(big), k = big ? 'heal2' : 'heal', st = { lv, sp }; if (H.amount(st, k, 0, () => 0) !== g[0] || H.amount(st, k, 0, () => .999999) !== g[1]) bad.push([lv, sp, big]); } ok('회복량 범위가 게임과 같음 (레벨 1~50)', !bad.length, bad.slice(0, 3)); }
/* 규칙: 게임이 직접 쓰지 못함 */
{ await fetch(`http://${DBH}/.settings/rules.json?ns=${PRJ}-default-rtdb`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: fs0.readFileSync(new URL('./database.rules.json', import.meta.url)) });
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), tok = u => { const i = Math.floor(Date.now() / 1000); return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'https://securetoken.google.com/' + PRJ, aud: PRJ, sub: u, user_id: u, iat: i, exp: i + 3600, auth_time: i, firebase: { sign_in_provider: 'password', identities: {} } })}.`; };
  const q = async (m, p, u, v) => (await fetch(`http://${DBH}/${p}.json?ns=${PRJ}-default-rtdb&auth=${tok(u)}`, { method: m, body: v === undefined ? undefined : JSON.stringify(v) })).status, id = Object.keys(await b.box())[0];
  const R = [await q('GET', 'heal/yeomyeong/' + b.id, b.id), await q('GET', 'heal/yeomyeong/' + b.id, a.id), await q('PUT', `heal/yeomyeong/${b.id}/x`, a.id, { n: 9 }), await q('PUT', `heal/yeomyeong/${b.id}/x`, b.id, { n: 9 }), await q('PUT', `heal/yeomyeong/${b.id}/${id}/n`, b.id, 999), await q('PUT', 'hses/' + b.id, b.id, 'x'), await q('PUT', 'cfg/healOff', b.id, true), await q('DELETE', `heal/yeomyeong/${b.id}/${id}`, b.id)];
  ok('회복함: 본인만 읽고, 아무도 못 쓰고, 본인은 지우기만', R.join() === '200,401,401,401,401,401,401,200', R); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
