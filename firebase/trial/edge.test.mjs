/* 무기 숙련 기록: 별도 보관으로 옮기는 도중의 실패와 재시도, 7일 경계에서 복구와 정리가 겹치는 상황 (에뮬레이터에서만)
   firebase emulators:exec --config firebase/trial/firebase.json --only firestore --project demo-sonmat "node firebase/trial/edge.test.mjs" */
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const req = createRequire(process.env.MODS || import.meta.url), here = createRequire(import.meta.url);
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('에뮬레이터에서만 돌린다');
const { initializeApp } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore'), { run, onSave, restore } = here('../../functions/masterycall.js'), M = here('../../functions/mastery.js');
initializeApp({ projectId: 'demo-sonmat' }); const db = getFirestore(), DAY = 864e5, HOUR = 36e5, T0 = 1.8e12;
const rec = (id, nm, end, n = 1) => ({ id, born: end - DAY, nm, lv: 9, k: [0, n, 0, 0, 0], sel: 0, at: end - 1, end }), key = o => ({ ...o, ne: o.nm + '\u0001' + String(o.end).padStart(15, '0') });
const raw = (a, b) => JSON.stringify({ v: 2, slots: [a, b, null].map(n => n ? { nm: n, lv: 9 } : null) });
/* 가득 찬 계정: 기본 문서에 100개, 별도 보관에 arc. 2번 칸의 '둘째'를 지우면 한 개가 넘쳐 옮겨지고 정리도 함께 돈다 */
async function setup(uid, arc, base) {
  await db.doc('saves/' + uid).set({ data: raw('첫째', '둘째'), t: 1 });
  await db.doc('mastery/' + uid).set({ v: 1, s: { 1: { id: 'second', born: base - DAY, nm: '둘째', lv: 9, k: [7, 0, 0, 0, 0], sel: 0, tk: 1, at: base, q: {} } }, old: Array.from({ length: 100 }, (_, i) => rec('fill' + i, '채움' + i, base - 2 * DAY + i)), ar: arc.length });
  for (const o of arc) await db.doc(`mastery/${uid}/old/${o.id}`).set(key(o));
}
const look = async uid => { const d = (await db.doc('mastery/' + uid).get()).data(), a = (await db.collection(`mastery/${uid}/old`).get()).docs.map(x => x.data()); return { d, a, ids: [...Object.values(d.s), ...d.old, ...a].map(o => o.id) }; };
const same = async (uid, f) => { const g = async () => { const { d, a } = await look(uid); return JSON.stringify([d, a.sort((x, y) => x.id < y.id ? -1 : 1)]); }, b = await g(); await f(); return b === await g(); };
const full = r => r.ids.length === new Set(r.ids).size && r.d.ar === r.a.length && r.d.old.length <= M.KEEP;
// 실제처럼 저장에서 먼저 지우고, 그 소식을 서버가 받는다 (서버는 지금 저장도 함께 읽어 살아 있는 캐릭터의 기록은 옮기지 않는다)
const wipe = async (uid, at, D = db) => { await db.doc('saves/' + uid).set({ data: raw('첫째', null), t: at }); return onSave(D, uid, raw('첫째', '둘째'), raw('첫째', null), at); };

/* 실패하면 다시 한다(정식에서는 저장 감시 함수의 retry 설정이 할 일). 강제 종료된 서버가 쥔 잠금은 저장 서버가 스스로 풀 때까지 남는다 */
const again = async f => { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i > 60 || e.code !== 10 && !/Transaction is invalid or closed/.test(e.message)) throw e; /* 뒤엣것은 가상 서버가 오래 기다린 트랜잭션을 닫았을 때의 답 */ await new Promise(r => setTimeout(r, 1500)); } };

// 자식 프로세스: 옮기는 트랜잭션을 확정하기 직전에 멈춰 있는다. 부모가 kill -9 한다
if (process.env.HANG) { const D = Object.create(db); D.runTransaction = f => db.runTransaction(async t => { const o = await f(t); process.stdout.write('ready'); await new Promise(r => setTimeout(r, 6e4)); return o; }); await wipe(process.env.HANG, T0, D); process.exit(); }

const one = process.env.CASE; let pass = 0, fail = 0, late; const ok = (n, c, x) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)?.slice(0, 300)); };
const complete = r => full(r) && r.ids.length === 102 && r.a.length === 2 && r.ids.includes('second') && r.ids.includes('fill0');
if (!one) { // 확정 전에 실패
  const u = 'e1'; await setup(u, [rec('keep', '보관', T0 - 3 * DAY)], T0);
  let n = 0; const bad = Object.create(db); bad.runTransaction = f => db.runTransaction(async t => { await f(t); n++; throw Object.assign(Error('down'), { code: 3 }); });
  ok('옮기는 도중 저장이 실패하면 아무것도 바뀌지 않음 (20번)', await same(u, async () => { for (let i = 0; i < 20; i++) await wipe(u, T0, bad).catch(() => 0); }) && n === 20, n);
  let k = 0; const busy = Object.create(db); busy.runTransaction = f => db.runTransaction(async t => { const o = await f(t); if (k++ < 2) throw Object.assign(Error('busy'), { code: 10 }); return o; });
  await wipe(u, T0, busy); const r = await look(u); ok('겹쳐서 두 번 밀려난 뒤 자동으로 다시 해 한 번만 옮겨짐', k === 3 && complete(r), [k, r.ids.length, r.a.length, r.d.ar]);
  ok('같은 일이 한 번 더 와도(답 유실, 중복 배달) 그대로', await same(u, async () => { for (let i = 0; i < 5; i++) await wipe(u, T0); }));
}
if (!one) { // 서버 프로세스를 강제로 끔
  const u = 'e2'; await setup(u, [rec('keep', '보관', T0 - 3 * DAY)], T0);
  const kept = await same(u, async () => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, HANG: u }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => c.stdout.on('data', r)); c.kill('SIGKILL'); await new Promise(r => c.on('exit', r)); });
  ok('옮기는 도중 함수 서버를 강제 종료해도 옮기기 전 그대로', kept);
  const t = Date.now(); late = again(() => wipe(u, T0)).then(async () => ok(`다시 하면 한 번만 옮겨짐 (잠금이 풀리기까지 ${Math.round((Date.now() - t) / 1000)}초)`, complete(await look(u))));
}
if (!one) { // 여러 요청이 한꺼번에
  const u = 'e3'; await setup(u, [rec('keep', '보관', T0 - 3 * DAY)], T0); await Promise.all(Array.from({ length: 8 }, () => again(() => wipe(u, T0)))); ok('같은 삭제가 동시에 8번 와도 한 번만 옮겨짐', complete(await look(u)));
}
// 7일 경계. gone: 지운 시각. 복구(게임이 스스로 / 운영자)와 정리(둘째 삭제)를 동시에. skew: 정리하는 서버의 시계가 앞선 만큼
// CASE=0~5: 한 가지만 (가상 서버의 잠금 대기가 길어 나눠 돌릴 때)  PART=0~3: 그 20번을 넷으로 나눔
let no = 0;
for (const [name, dt, back] of [['7일 1밀리초 전', -1, true], ['꼭 7일', 0, false], ['7일 1밀리초 뒤', 1, false]]) for (const by of ['게임', '운영자']) {
  if (one && +one !== no++) continue; let bad = [], first = 0; await Promise.all(Array.from({ length: 20 }, async (_, i) => { if (process.env.PART && i % 4 !== +process.env.PART) return; const t9 = Date.now();
    const u = `b${dt}${by == '게임' ? 'g' : 'o'}${i}`, now = T0 + 7 * DAY + dt, skew = [0, 2, 1000, 60000, 30 * 60000][i % 5]; await setup(u, [rec('target', '첫째', T0, 333), rec('dead', '오래됨', T0 - 2 * HOUR)], now);
    const go = () => again(() => by == '게임' ? run(db, u, { op: 'seat', slot: 0, nm: '첫째', lv: 9 }, now) : restore(db, u, 0, 'target', now)), clean = () => again(() => wipe(u, now + skew)).then(() => 'c');
    /* 시작을 0~95밀리초 어긋나게: 완전히 겹침, 일부 겹침, 앞뒤로 이어짐이 모두 섞인다 */const wait = f => new Promise(r => setTimeout(r, (i >> 1) * 10 + 5)).then(f), p = i % 2 ? [go(), wait(clean)] : [clean(), wait(go)]; if (await Promise.race(p) === 'c') first++; await Promise.all(p);
    const r = await look(u), s = r.d.s[0], got = !!s && s.id === 'target' && s.k[1] === 333; if (got !== back || !full(r) || r.ids.includes('dead') || back && r.ids.filter(x => x === 'target').length !== 1 || !r.ids.includes('second')) bad.push([i, got, r.d.ar, r.a.length, r.ids.includes('dead')]);
    if (process.env.PART) console.log(`     ${i}번 ${Math.round((Date.now() - t9) / 1000)}초`);
  }));
  ok(`${name}, ${by} 복구와 정리 동시 20번: ${back ? '모두 복구' : '복구되지 않음'} (정리가 먼저 끝난 것 ${first}번)`, !bad.length, bad);
}
await late; console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
