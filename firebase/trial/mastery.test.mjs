/* 무기 숙련 기록: 에뮬레이터에서 규칙과 트랜잭션 시험 (정식 Firebase에는 접속하지 않는다)
   firebase emulators:exec --config firebase/trial/firebase.json --only firestore --project demo-sonmat "node firebase/trial/mastery.test.mjs" */
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(process.env.MODS || import.meta.url), here = createRequire(import.meta.url);
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('에뮬레이터에서만 돌린다');
const { initializeTestEnvironment, assertFails, assertSucceeds } = req('@firebase/rules-unit-testing'), { doc, getDoc, setDoc, deleteDoc } = req('firebase/firestore');
const { initializeApp } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore'), { run: run0, onSave } = here('../../functions/masterycall.js');
let pass = 0, fail = 0; const ok = (n, c) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n); };
const env = await initializeTestEnvironment({ projectId: 'demo-sonmat', firestore: { rules: readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8') } });
await env.clearFirestore(); initializeApp({ projectId: 'demo-sonmat' }); const db = getFirestore();
const raw = JSON.stringify({ v: 2, slots: [{ nm: '리온', lv: 8, xp: 5, gold: 777, inv: { bag: ['w_iron'], eq: {} } }, null, null] });
await db.doc('saves/u1').set({ data: raw, id: 'u1', t: 1 }); await db.doc('saves/old').set({ data: raw, id: 'old', t: 1 });
const me = env.authenticatedContext('u1', { email: 'u1@sonmat-online.game' }).firestore(), other = env.authenticatedContext('u2', { email: 'u2@sonmat-online.game' }).firestore(), D = 'mastery/u1';
const run = (db, uid, m, now) => run0(db, uid, { nm: '리온', lv: 8, ...m }, now);
const add = (sid, seq, a, now) => run(db, 'u1', { op: 'add', slot: 0, sid, seq, add: a }, now);
ok('기록이 없는 기존 캐릭터도 읽힘', (await run(db, 'old', { op: 'get', slot: 0 })).ok);
ok('읽기만으로는 문서가 생기지 않음', !(await db.doc('mastery/old').get()).exists);
await add('device0001', 1, [0, 5, 0, 0, 0]);
const same = await Promise.all(Array.from({ length: 8 }, () => add('device0001', 2, [0, 7, 0, 0, 0]))); ok('같은 묶음 8번을 동시에 보내도 한 번만', same.filter(r => r.got === 7).length === 1 && same.filter(r => r.dup).length === 7);
await Promise.all([1, 2, 3, 4, 5].map(i => add('device000' + (i + 1), 1, [0, 0, 0, i, 0]))); const g = await run(db, 'u1', { op: 'get', slot: 0 }); ok('여러 기기가 동시에 보내도 잃지 않음', g.k.join() === '0,12,0,15,0');
const swift = await Promise.all(Array.from({ length: 5 }, (_, i) => add('cheat0001', i + 1, [0, 0, 5000, 0, 0]))); ok('부풀린 요청을 겹쳐 보내도 허용량까지만', (await run(db, 'u1', { op: 'get', slot: 0 })).k[2] <= 600 && swift.length === 5);
ok('못 얻은 칭호는 서버가 거절', (await run(db, 'u1', { op: 'title', slot: 0, sel: 90 })).why === 'locked');
ok('캐릭터 저장은 그대로', (await db.doc('saves/u1').get()).data().data === raw);
ok('저장이 없는 계정은 거절', (await run(db, 'none', { op: 'get', slot: 0 })).why === 'nosave');
ok('주인은 자기 기록을 읽음', await assertSucceeds(getDoc(doc(me, D))).then(() => true, () => false));
ok('남은 못 읽음', await assertFails(getDoc(doc(other, D))).then(() => true, () => false));
ok('주인도 직접 고칠 수 없음', await assertFails(setDoc(doc(me, D), { v: 1, s: { 0: { nm: '리온', k: [9999, 9999, 9999, 9999, 9999] } } })).then(() => true, () => false));
ok('주인도 지울 수 없음', await assertFails(deleteDoc(doc(me, D))).then(() => true, () => false));
ok('캐릭터 저장 규칙은 전과 같음', await assertSucceeds(setDoc(doc(me, 'saves/u1'), { data: raw, id: 'u1', t: 2 })).then(() => true, () => false) && await assertFails(setDoc(doc(me, 'saves/u1'), { data: raw, id: 'u1', t: 2, mastery: 1 })).then(() => true, () => false));
{ const hero = (nm, lv) => JSON.stringify({ v: 2, slots: [nm ? { nm, lv } : null, null, null] }), put = async (raw, now = 1) => { const s = db.doc('saves/u3'), b = await s.get(), w = await s.set({ data: raw, id: 'u3', t: now }); return onSave(db, 'u3', b.exists ? b.data().data : null, raw, w.writeTime.toMillis()); };
  const go = (nm, lv, id, sid, seq, n) => run0(db, 'u3', { op: 'add', slot: 0, nm, lv, id, sid, seq, add: [0, n, 0, 0, 0] });
  await put(hero('리온', 9)); const a = await go('리온', 9, '', 'phoneaaaa', 1, 40); ok('서버가 고유 ID를 만들어 돌려줌', /^[0-9a-f]{16}$/.test(a.id));
  ok('평소 저장은 기록을 건드리지 않음', !await put(hero('리온', 10)) && (await run0(db, 'u3', { op: 'get', slot: 0, nm: '리온', lv: 10 })).id === a.id);
  const both = await Promise.all([go('리온', 10, a.id, 'phoneaaaa', 2, 5), go('리온', 10, a.id, 'pcbbbbbbb', 1, 7), go('리온', 10, a.id, 'phoneaaaa', 2, 5)]); ok('두 기기 동시 기록과 중복', both.filter(r => r.dup).length === 1 && (await run0(db, 'u3', { op: 'get', slot: 0, nm: '리온', lv: 10 })).k[1] === 52);
  ok('캐릭터를 지우면 저장 함수가 기록을 떼어 냄', await put(hero(null))); await put(hero('리온', 1)); const b = await go('리온', 1, '', 'pcbbbbbbb', 2, 3); ok('같은 이름, 같은 칸의 새 캐릭터는 새 ID로 0부터', b.id !== a.id && b.k[1] === 3);
  ok('다른 기기에 남은 지운 캐릭터의 묶음은 거절', (await go('리온', 10, a.id, 'phoneaaaa', 3, 30)).why === 'other'); const m = (await db.doc('mastery/u3').get()).data(); ok('지운 캐릭터의 기록은 old에 보존', m.old[0].k[1] === 52 && m.s[0].k[1] === 3); }
await env.cleanup(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
