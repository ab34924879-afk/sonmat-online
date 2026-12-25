/* 무기 숙련 기록: 서버(에뮬레이터)를 끄고 다시 켜도 기록과 중복 방지가 이어지는지. PHASE=1 로 쓰고 끈 뒤, 남긴 자료로 다시 켜서 PHASE=2 로 읽는다
   emulators:exec --export-on-exit <폴더> "PHASE=1 node restart.test.mjs" 다음 emulators:exec --import <폴더> "PHASE=2 node restart.test.mjs" */
import { createRequire } from 'node:module';
const req = createRequire(process.env.MODS || import.meta.url), here = createRequire(import.meta.url);
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('에뮬레이터에서만 돌린다');
const { initializeApp } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore'), { run } = here('../../functions/masterycall.js');
initializeApp({ projectId: 'demo-sonmat' }); const db = getFirestore(); let bad = 0; const ok = (n, c) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n); };
const go = (seq, n, id = '') => run(db, 'u9', { op: 'add', slot: 0, nm: '리온', lv: 8, id, sid: 'phoneaaaa', seq, add: [0, n, 0, 0, 0] });
if (process.env.PHASE == '1') { await db.doc('saves/u9').set({ data: JSON.stringify({ v: 2, slots: [{ nm: '리온', lv: 8 }, null, null] }), id: 'u9', t: 1 }); ok('끄기 전에 기록', (await go(1, 33)).k[1] === 33); }
else { const r = await go(1, 33); ok('다시 켠 서버가 같은 묶음을 두 번 더하지 않음', r.dup && r.k[1] === 33); ok('이어서 기록되고 ID도 같음', (x => x.k[1] === 40 && x.id === r.id)(await go(2, 7, r.id))); }
process.exit(bad ? 1 : 0);
