/* 무기 숙련 기록: 저장 감시의 재시도와 포기, 정리 경계, 늦게 온 삭제 요청, 되풀이 삭제와 복구, 100개 경계, 계정 분리 (에뮬레이터에서만, 게임 코드는 바꾸지 않는다)
   firebase emulators:exec --config firebase/trial/firebase.json --only firestore --project demo-sonmat "node firebase/trial/order.test.mjs"
   BULK=1: 캐릭터 1,000번 지우기만 따로 돌린다
   LOG=파일: 시도 하나하나를 JSON 한 줄씩 남긴다. 재시도는 정식 설정이 없으므로 이 시험이 흉내 낸다(실패하면 기다렸다 같은 요청을 다시 보냄) */
import { createRequire } from 'node:module'; import { appendFileSync } from 'node:fs'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const req = createRequire(process.env.MODS || import.meta.url), here = createRequire(import.meta.url);
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('에뮬레이터에서만 돌린다');
const { initializeApp } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore'), { call, run, onSave, restore } = here('../../functions/masterycall.js'), M = here('../../functions/mastery.js');
initializeApp({ projectId: 'demo-sonmat' }); const db = getFirestore(), DAY = 864e5, HOUR = 36e5, T0 = 1.8e12, zero = Date.now();
const log = o => process.env.LOG && appendFileSync(process.env.LOG, JSON.stringify({ ms: Date.now() - zero, ...o }) + '\n');
const raw = (...h) => JSON.stringify({ v: 2, slots: [0, 1, 2].map(i => h[i] ? { nm: h[i][0], lv: h[i][1] } : null) }), A = ['첫째', 9];
const look = async u => { const d = (await db.doc('mastery/' + u).get()).data() || { s: {}, old: [], ar: 0 }, a = (await db.collection(`mastery/${u}/old`).get()).docs.map(x => x.data()), all = [...Object.values(d.s), ...d.old, ...a]; return { d, a, all, ids: all.map(o => o.id) }; };
const sound = r => r.ids.length === new Set(r.ids).size && r.d.ar === r.a.length && r.d.old.length <= M.KEEP;
const save = (u, r) => db.doc('saves/' + u).set({ data: r, t: 1 });
/* 저장을 바꾸고 감시 함수를 부른다 */
const step = async (u, b, a, at) => { await save(u, a); const r = await onSave(db, u, b, a, at); log({ u, what: 'onSave', at: at - T0, wrote: r }); return r; };
let seq = 0; const kill = (u, h, n, at, slot = 0) => run(db, u, { op: 'add', slot, nm: h[0], lv: h[1], id: '', sid: 'orderrrrr', seq: ++seq, add: [0, n, 0, 0, 0] }, at), seat = (u, h, at, slot = 0) => run(db, u, { op: 'seat', slot, nm: h[0], lv: h[1] }, at);
/* 재시도 흉내: 한도까지 실패하면 포기했다고 적는다 */
async function deliver(name, f, { limit, wait }) { for (let n = 1; ; n++) { const t = Date.now(); try { const r = await f(); log({ what: 'deliver', name, n, took: Date.now() - t, ok: true }); return { ok: true, n, r }; } catch (e) { log({ what: 'deliver', name, n, took: Date.now() - t, code: e.code, msg: String(e.message).slice(0, 80) }); if (n >= limit) { log({ what: 'gave-up', name, n }); return { ok: false, n }; } await new Promise(r => setTimeout(r, wait)); } } }
if (process.env.HANG) { await db.runTransaction(async t => { await t.get(db.doc('mastery/' + process.env.HANG)); process.stdout.write('ready'); await new Promise(r => setTimeout(r, 12e4)); }); process.exit(); }
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; log({ test: n, pass: !!c, x: c ? undefined : x }); console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)?.slice(0, 400)); };
const note = (n, x) => { log({ note: n, x }); console.log('note', n, JSON.stringify(x)); };

if (process.env.BULK) { // 1,000번 지우기. 모두 7일 안이면 하나도 잃지 않고, 7일이 지나면 정리가 밀리지 않는지 (100개는 미리 넣지 않고 처음부터 하나씩)
  const u = 'bulk', N = 1000, t0 = Date.now(), at = i => T0 + i * 1000; let slowest = 0, size = 0;
  for (let i = 0; i < N; i++) { const h = ['캐릭' + i, 5], t = Date.now(); await save(u, raw(h)); await kill(u, h, 1 + i % 500, at(i)); await save(u, raw()); await onSave(db, u, raw(h), raw(), at(i) + 500); slowest = Math.max(slowest, Date.now() - t); if (i % 100 == 99) { const z = await look(u); size = Math.max(size, M.size(z.d)); log({ bulk: i + 1, main: z.d.old.length, box: z.a.length, bytes: M.size(z.d), ms: Date.now() - t0 }); } }
  const z = await look(u); ok(`1,000번 지움: 하나도 잃지 않고 겹치지 않음 (기본 문서 ${z.d.old.length}, 별도 보관 ${z.a.length}, 기본 문서 최대 ${size}바이트, 가장 느린 한 번 ${slowest}ms)`, z.ids.length === N && sound(z), [z.ids.length, z.d.ar]);
  const t = T0 + DAY, H = [['캐릭0', 5], ['캐릭500', 5], ['캐릭999', 5]]; await save(u, raw(...H)); const R = await Promise.all(H.map((h, i) => deliver('1,000개 가운데 복구 ' + h[0], () => seat(u, h, t, i), { limit: 40, wait: 700 }))), y = await look(u);
  ok('1,000개 가운데 맨 처음, 중간, 마지막 것을 동시에 되찾음', R.map(r => r.r.k[1]).join() === '1,1,500' && sound(y) && y.ids.length === N, [R, y.ids.length]);
  // 정리는 기본 문서가 다시 100개를 넘칠 때만 돈다. 그 전까지 7일 지난 보관 기록은 되찾을 수 없는 채 남아 있기만 한다
  const late = T0 + 9 * DAY, old = z2 => z2.a.filter(o => o.end < T0 + DAY).length, no = await restore(db, u, 0, y.a.find(o => o.k[1] === 2).id, late); let n = 0, first = 0, x;
  for (; n < 200; n++) { const h = ['새것' + n, 5]; await save(u, raw(h)); await kill(u, h, 1, late + n * 1000); await save(u, raw()); await onSave(db, u, raw(h), raw(), late + n * 1000 + 500); if (n % 10 && n < 95) continue; x = await look(u); if (!first && old(x) < 850) first = n + 1; if (!old(x)) break; }
  ok(`7일이 지난 뒤: 복구는 바로 거절, 치우기는 새 삭제 ${first}번째부터 시작해 ${n + 1}번째에 옛 기록이 모두 비워짐`, !no && !old(x) && sound(x), [no, old(x), x.a.length, x.d.ar, x.d.old.length]);
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
}
const slow = (async () => { // 1. 잠금 중 실패, 재시도, 잠금 해제, 성공 / 한도까지 실패
  const u = 'r1', v = 'r2'; for (const x of [u, v]) { await save(x, raw(A)); await kill(x, A, 300, T0); }
  const hang = async x => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, HANG: x }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => c.stdout.on('data', r)); return () => new Promise(r => { c.on('exit', r); c.kill('SIGKILL'); }); };
  const [ku, kv] = await Promise.all([hang(u), hang(v)]); await save(u, raw()); await save(v, raw());
  const a = deliver('잠금 풀릴 때까지', () => onSave(db, u, raw(A), raw(), T0 + 1), { limit: 60, wait: 3000 }), b = deliver('한도 1번', () => onSave(db, v, raw(A), raw(), T0 + 1), { limit: 1, wait: 0 });
  await ku(); const rb = await b, gone = Date.now(), ra = await a, x = await look(u);
  ok(`잠긴 동안 ${ra.n - 1}번 실패하고 풀린 뒤 성공, 한 번만 옮겨짐`, ra.ok && ra.n > 1 && sound(x) && x.d.old.length === 1 && !x.d.s[0], [ra, x.ids]);
  await kv(); let y; for (let i = 0; i < 60; i++) try { y = await look(v); break; } catch (e) { await new Promise(r => setTimeout(r, 2000)); }
  ok('한도까지 실패하면 기록은 옮기기 전 그대로 (유실 없음)', !rb.ok && sound(y) && y.d.s[0]?.k[1] === 300, [rb, y.ids]);
  note('포기한 사실을 남기는 표식', { 코드에_있음: false, 시험이_남긴_것: 'gave-up' });
  await save(v, raw(['새이름', 1])); const s = await deliver('포기 뒤 새 캐릭터', () => seat(v, ['새이름', 1], T0 + 5), { limit: 60, wait: 2000 }), z = await look(v);
  ok('감시가 포기했어도 새 캐릭터가 들어오면 그때 떼어 내고 섞이지 않음', s.ok && sound(z) && z.d.s[0].nm === '새이름' && z.d.s[0].k[1] === 0 && z.d.old[0].k[1] === 300, z.ids);
})();
{ // 2. 물리 정리 경계: 7일 + 1시간
  for (const [n, dt, gone] of [['1밀리초 전', -1, false], ['꼭 그때', 0, true], ['1밀리초 뒤', 1, true]]) { const u = 'c' + dt, now = T0 + 7 * DAY + HOUR + dt;
    await save(u, raw(null, ['둘째', 9])); await db.doc('mastery/' + u).set({ v: 1, s: { 1: { id: 'second', born: now - DAY, nm: '둘째', lv: 9, k: [7, 0, 0, 0, 0], sel: 0, tk: 1, at: now, q: {} } }, old: Array.from({ length: 100 }, (_, i) => ({ id: 'f' + i, born: 1, nm: '채움' + i, lv: 9, k: [1, 0, 0, 0, 0], sel: 0, at: now, end: now - 2 * DAY + i })), ar: 1 });
    await db.doc(`mastery/${u}/old/target`).set({ id: 'target', born: 1, nm: '첫째', lv: 9, k: [0, 5, 0, 0, 0], sel: 0, at: T0, end: T0, ne: '첫째\u0001' + String(T0).padStart(15, '0') });
    const can = await restore(db, u, 0, 'target', now); await step(u, raw(null, ['둘째', 9]), raw(), now); const r = await look(u);
    ok(`정리 경계(7일과 1시간) ${n}: 복구는 거절, 기록은 ${gone ? '치워짐' : '아직 남음'}`, !can && r.ids.includes('target') === !gone && sound(r), [can, r.a.map(o => o.id), r.d.ar]);
    if (!gone) { await step(u, raw(null, ['둘째', 9]), raw(), T0 + DAY); const q = await look(u); ok('늦게 다시 온 옛 정리는 아무것도 더 지우지 않음', q.ids.length === r.ids.length && sound(q), q.ids.length); } }
}
{ // 3. 복구 뒤에 옛 삭제 요청이 다시 옴
  const u = 'd1'; await save(u, raw(A)); await kill(u, A, 300, T0); const id = (await look(u)).d.s[0].id;
  await step(u, raw(A), raw(), T0 + HOUR); await step(u, raw(), raw(A), T0 + DAY); await kill(u, A, 25, T0 + DAY); const mid = await look(u);
  ok('복구하고 이어서 셈', mid.d.s[0].id === id && mid.d.s[0].k[1] === 325, mid.d.s);
  await save(u, raw(A)); await onSave(db, u, raw(A), raw(), T0 + HOUR); const late = await look(u); note('복구 뒤 옛 삭제가 다시 오면', { 칸에_남음: !!late.d.s[0], 이전_기록으로_옮겨짐: late.d.old.map(o => [o.id === id, o.k[1], o.end - T0 === HOUR]) });
  ok('옛 삭제가 다시 와도 되살린 캐릭터의 칸에 그대로 있음', late.d.s[0]?.id === id && !late.d.old.length, late.d); ok('그래도 기록은 정확히 하나', sound(late) && late.ids.filter(x => x === id).length === 1 && late.all.find(o => o.id === id).k[1] === 325, late.ids);
  const r = await seat(u, A, T0 + DAY + 1000), z = await look(u); ok('다음에 게임이 열리면 같은 ID와 처치 수로 돌아옴', r.id === id && r.k[1] === 325 && sound(z) && z.ids.length === 1, [r, z.ids]);
  await onSave(db, u, raw(A), raw(), T0 + HOUR); const w = await seat(u, A, T0 + 7 * DAY + 2 * HOUR); ok('옛 삭제가 다시 오고 7일이 지나 접속해도 처치 수가 이어짐', w.id === id && w.k[1] === 325, w);
}
{ // 4. 같은 캐릭터를 되풀이해 지우고 되살림
  const u = 'e1'; await save(u, raw(A)); await kill(u, A, 100, T0); const id = (await look(u)).d.s[0].id; let good = true;
  for (let i = 1; i <= 20; i++) { const t = T0 + i * HOUR; await step(u, raw(A), raw(), t); await step(u, raw(), raw(A), t + 1000); const r = await kill(u, A, 1, t + 2000), z = await look(u); good = good && r.id === id && r.k[1] === 100 + i && z.ids.length === 1 && sound(z); }
  ok('삭제와 복구를 20번 되풀이해도 ID와 처치 수가 이어짐', good, await look(u));
  let g2 = true; for (let i = 0; i < 20; i++) { const t = T0 + 2 * DAY + i * HOUR; await save(u, raw()); await onSave(db, u, raw(A), raw(), t); await save(u, raw(A)); for (const f of [() => onSave(db, u, raw(A), raw(), t), () => onSave(db, u, raw(), raw(A), t + 5), () => seat(u, A, t + 10)].sort(() => Math.sin(i * 7 + seq++) - .5)) await f(); const z = await look(u); g2 = g2 && sound(z) && z.ids.length === 1 && z.all[0].k[1] === 120; }
  ok('삭제, 복구, 확인 요청이 뒤섞여 와도 20번 모두 하나만 남음', g2, (await look(u)).ids);
}
{ // 5. 100개와 101개, 두 곳에서 동시에 복구
  const u = 'f1'; let last = raw(); for (let i = 0; i < 102; i++) { const h = ['캐릭' + i, 5], t = T0 + i * 1000; await save(u, raw(h)); await kill(u, h, i + 1, t); last = raw(h); await save(u, raw()); await onSave(db, u, last, raw(), t + 500); if ([99, 100, 101].includes(i)) { const z = await look(u); ok(`${i + 1}개 지움: 기본 문서 ${z.d.old.length}, 별도 보관 ${z.a.length}`, z.d.old.length === 100 && z.a.length === i - 99 && sound(z) && z.ids.length === i + 1, [z.d.old.length, z.a.length, z.d.ar]); } }
  const t = T0 + DAY, H = [['캐릭0', 5], ['캐릭101', 5], ['캐릭50', 5]]; await save(u, raw(...H)); const R = await Promise.all(H.map((h, i) => deliver('동시 복구 ' + h[0], () => seat(u, h, t, i), { limit: 40, wait: 700 }))), z = await look(u);
  ok('별도 보관 1개와 기본 문서 2개를 세 칸에 동시에 복구', R.map(r => r.r.k[1]).join() === '1,102,51' && sound(z) && z.ids.length === 102, [R, z.ids.length]);
}
{ // 6. 계정 분리와 옛 캐릭터
  for (const u of ['g1', 'g2']) { await save(u, raw(A)); } await kill('g1', A, 300, T0); const id = (await look('g1')).d.s[0].id, before = JSON.stringify((await look('g1')).d);
  const o = await call(db, { auth: { uid: 'g2' }, data: { op: 'add', slot: 0, nm: A[0], lv: A[1], id, uid: 'g1', sid: 'orderrrrr', seq: 1, add: [0, 9, 0, 0, 0] } }, T0 + 1), g = await call(db, { auth: { uid: 'g2' }, data: { op: 'get', slot: 0, nm: A[0], lv: A[1], uid: 'g1' } }, T0 + 1);
  ok('다른 계정이 ID와 계정 이름을 적어 보내도 읽거나 고치지 못함', !o.ok && g.k[1] === 0 && JSON.stringify((await look('g1')).d) === before, [o, g]);
  const r = await Promise.all(['restore', 'revive', 'clean'].map(op => call(db, { auth: { uid: 'g1' }, data: { op, slot: 0, nm: A[0], lv: A[1], id } }, T0 + 2))); ok('게임에서는 운영자 복구나 정리를 부를 수 없음', r.every(x => !x.ok), r);
  await save('g3', JSON.stringify({ nm: '옛캐릭', lv: 35, gold: 5 })); const s0 = (await db.doc('saves/g3').get()).data().data, n = await seat('g3', ['옛캐릭', 35], T0); ok('숙련 기록이 없던 옛 저장(칸 나누기 전 형식): 0에서 시작, 저장은 그대로', n.ok && n.k.join() === '0,0,0,0,0' && (await db.doc('saves/g3').get()).data().data === s0, n);
}
await slow; console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
