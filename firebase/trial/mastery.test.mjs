/* 무기 숙련 기록: 에뮬레이터에서 규칙과 트랜잭션 시험 (정식 Firebase에는 접속하지 않는다)
   firebase emulators:exec --config firebase/trial/firebase.json --only firestore --project demo-sonmat "node firebase/trial/mastery.test.mjs" */
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(process.env.MODS || import.meta.url), here = createRequire(import.meta.url);
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('에뮬레이터에서만 돌린다');
const { initializeTestEnvironment, assertFails, assertSucceeds } = req('@firebase/rules-unit-testing'), { doc, getDoc, getDocs, collection, setDoc, deleteDoc } = req('firebase/firestore');
const { initializeApp } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore'), { call, run: run0, onSave, restore } = here('../../functions/masterycall.js');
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
{ const rq = (uid, data) => call(db, { auth: uid && { uid }, data }), base = { op: 'get', slot: 0, nm: '리온', lv: 8 }, mine = (await db.doc(D).get()).data();
  ok('로그인하지 않은 요청은 거절', (await rq(null, base)).why === 'login');
  await db.doc('saves/u2').set({ data: JSON.stringify({ v: 2, slots: [{ nm: '남이', lv: 8 }, null, null] }), id: 'u2', t: 1 });
  const x = await rq('u2', { ...base, uid: 'u1', op: 'add', id: mine.s[0].id, sid: 'attack0001', seq: 1, add: [0, 9, 0, 0, 0] }); ok('요청에 남의 계정, 이름, 고유 ID를 적어도 거절', x.ok === false);
  const y = await rq('u2', { op: 'add', slot: 0, uid: 'u1', nm: '남이', lv: 8, id: mine.s[0].id, sid: 'attack0001', seq: 2, add: [0, 9, 0, 0, 0] }); ok('자기 캐릭터에 남의 고유 ID를 적어도 거절', y.why === 'other');
  ok('남의 문서는 한 글자도 바뀌지 않음', JSON.stringify((await db.doc(D).get()).data()) === JSON.stringify(mine));
  const z = await rq('u2', { op: 'add', slot: 0, nm: '남이', lv: 39, id: '', sid: 'attack0002', seq: 1, add: [0, 1, 0, 0, 0] }); ok('서버가 읽은 이름과 레벨만 기록', z.ok && (r => r.lv === 8 && r.nm === '남이')((await db.doc('mastery/u2').get()).data().s[0]));
  ok('이상한 요청 모양은 거절', (await rq('u1', [1])).why === 'op' && (await rq('u1', { ...base, slot: '0' })).why === 'slot');
  const anon = env.unauthenticatedContext().firestore(); ok('로그인하지 않으면 못 읽음', await assertFails(getDoc(doc(anon, D))).then(() => true, () => false));
  ok('목록 훑기와 남의 기록 쓰기도 거절', await assertFails(getDocs(collection(other, 'mastery'))).then(() => true, () => false) && await assertFails(setDoc(doc(other, D), { v: 1 })).then(() => true, () => false)); }
{ // 밀린 일의 표: 서버와 운영자만
  const gm = env.authenticatedContext('gm', { email: 'peaceofage@sonmat-online.game' }).firestore(); await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'masteryjobs/e1'), { uid: 'u1', n: 6 }));
  ok('밀린 일의 표는 본인도 읽거나 쓰거나 지울 수 없음', await assertFails(getDoc(doc(me, 'masteryjobs/e1'))).then(() => true, () => false) && await assertFails(getDocs(collection(me, 'masteryjobs'))).then(() => true, () => false) && await assertFails(setDoc(doc(me, 'masteryjobs/e2'), { uid: 'u1' })).then(() => true, () => false) && await assertFails(deleteDoc(doc(me, 'masteryjobs/e1'))).then(() => true, () => false));
  ok('운영자는 밀린 일의 목록을 읽지만 고칠 수는 없음', (await getDocs(collection(gm, 'masteryjobs')).then(q => q.size, () => 0)) === 1 && await assertFails(setDoc(doc(gm, 'masteryjobs/e1'), { n: 0 })).then(() => true, () => false)); }
{ // 7일 안에 많이 지우기: 넘친 기록은 별도 보관 문서로, 복구하면 그대로
  const DAY = 864e5, t0 = Date.now(), hero = (nm, lv) => JSON.stringify({ v: 2, slots: [nm ? { nm, lv } : null, null, null] }), S = db.doc('saves/u5'), B = db.collection('mastery/u5/old'), M5 = db.doc('mastery/u5'); let last = null;
  const put = async (raw, at) => { const b = last; last = raw; await S.set({ data: raw, id: 'u5', t: 1 }); return onSave(db, 'u5', b, raw, at); }, go = (nm, lv, seq, n, at) => run0(db, 'u5', { op: 'add', slot: 0, nm, lv, id: '', sid: 'phoneeeee', seq, add: [0, n, 0, 0, 0] }, at);
  await put(hero('보물', 9), t0); const a = await go('보물', 9, 1, 320, t0); await put(hero(null), t0 + 1); let seq = 2;
  for (let i = 0; i < 130; i++) { const t = t0 + 10 + i * 3, nm = '도배' + i; await put(hero(nm, 1), t); await go(nm, 1, seq++, 1, t); await put(hero(null), t + 1); }
  const m = (await M5.get()).data(), n = (await B.get()).size; ok('131번 지운 기록이 모두 남음', m.old.length === 100 && n === 31 && m.ar === 31 && (await B.doc(a.id).get()).exists);
  await put(hero('보물', 9), t0 + 6 * DAY); const g = await run0(db, 'u5', { op: 'get', slot: 0, nm: '보물', lv: 9 }, t0 + 6 * DAY); ok('6일 뒤 복구: 읽기만 해도 원래 처치 수가 보임', g.k[1] === 320);
  const two = await Promise.all([1, 2].map(i => run0(db, 'u5', { op: 'add', slot: 0, nm: '보물', lv: 9, id: '', sid: 'device000' + i, seq: 1, add: [0, 10, 0, 0, 0] }, t0 + 6 * DAY)));
  ok('두 기기가 동시에 복구해도 한 기록으로 이어짐', two.every(r => r.ok && r.id === a.id) && (await M5.get()).data().s[0].k[1] === 340 && !(await B.doc(a.id).get()).exists && (await M5.get()).data().ar === 30);
  await put(hero(null), t0 + 6 * DAY + 5); await put(hero('도배0', 1), t0 + 6 * DAY + 6); const x = (await B.where('nm', '==', '도배0').get()).docs[0]; ok('운영자 복구: 별도 보관의 1레벨 기록도 ID로 되돌림', await restore(db, 'u5', 0, x.id, t0 + 6 * DAY + 7) && (await M5.get()).data().s[0].id === x.id && !(await x.ref.get()).exists);
  const late = env.authenticatedContext('u5', { email: 'u5@sonmat-online.game' }).firestore(); ok('별도 보관 문서는 주인도 고치거나 지울 수 없음', await assertFails(setDoc(doc(late, 'mastery/u5/old/zz'), { nm: 'a' })).then(() => true, () => false) && await assertFails(getDocs(collection(other, 'mastery/u5/old'))).then(() => true, () => false));
  const A = await run0(db, 'u5', { op: 'seat', slot: 0, nm: '도배0', lv: 1 }, t0 + 6 * DAY + 8); ok('전직 직전 확인은 있는 ID를 그대로 돌려줌', A.id === x.id);
  { const t = t0 + 9 * DAY; let e = (await M5.get()).data(); for (let i = 0; i < 120; i++) e.old.push({ id: 'fill' + i, born: 1, nm: '채움' + i, lv: 1, k: [0, 1, 0, 0, 0], sel: 0, at: t, end: t }); await M5.set(e); await go('도배0', 1, 900, 1, t); ok('7일이 지난 별도 보관만 치움', !(await B.get()).docs.some(d => d.data().end <= t - 7 * DAY) && (await M5.get()).data().ar === (await B.get()).size); } }
await env.cleanup(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
