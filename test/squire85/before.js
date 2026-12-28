/* 85점 재검수가 찾은 네 가지를 고치기 전 규칙에서 다시 일으킨다. node before.js <고치기 전 functions 폴더>
   고친 뒤에는 같은 이름의 시험이 functions/mastery.test.js 와 firebase/trial/mastery.test.mjs 에 있다 */
const M = require(require('path').resolve(process.argv[2], 'mastery.js'));
let n = 0; const nid = () => 'id' + ++n, T = 1.8e12, ID = 'aaaaaaaa1'; let bad = 0;
const say = (name, got, want) => { const f = got !== want; if (f) bad++; console.log(f ? '실패' : '통과', name, `나온 값 ${got}, 맞는 값 ${want}`); };
const add = (d, h, sid, seq, k, now, o = {}) => { const r = M.handle(d, h, { op: 'add', slot: 0, sid, seq, add: [0, k, 0, 0, 0], nm: h.nm, lv: h.lv, id: '', ...o }, now, nid, null, [h, null, null]); return { d: r.doc || d, ...r.out }; };
{ const h = { nm: '리온', lv: 5 }, N = [null, null, null]; let r = add(null, h, ID, 1, 325, T); const id = r.id; let d = r.d;
  d = M.saved(d, [h, null, null], N, T + 1000, N, nid) || d; d = M.saved(d, N, [h, null, null], T + 2000, [h, null, null], nid) || d;
  r = add(d, h, ID, 1, 325, T + 6e5, { id }); say('P0-1 답을 못 받은 묶음을 삭제와 복구 뒤에 다시 보냄', r.k[1], 325); }
{ const h = { nm: '리온', lv: 5 }; let r = add(null, h, 'device0001', 1, 277, T), d = r.d; for (let i = 2; i <= 7; i++) d = add(d, h, 'device000' + i, 1, 9, T + i * 1000).d;
  r = add(d, h, 'device0001', 1, 277, T + 6e5); say('P0-2 접속 ID 일곱 개 뒤에 첫 번째 요청을 다시 보냄', r.k[1], 331); }
{ const h = { nm: '리온', lv: 1 }; let d = add(null, h, ID, 1, 325, T).d; const h2 = { nm: '리온', lv: 2 };
  const r = M.handle(d, h2, { op: 'get', slot: 0, nm: '리온', lv: 2, id: '' }, T + 6e5, nid, null, [h2, null, null]).out; say('P0-3 삭제 소식이 늦는 동안 같은 이름의 새 캐릭터가 2레벨이 됨', r.k[1], 0); }
{ const h = { nm: '리온', lv: 1 }, h2 = { nm: '리온', lv: 2 }, N = [null, null, null]; let r = add(null, h, ID, 1, 40, T), d = r.d;   // 마지막 묶음 뒤에 2레벨이 되고, 지우고, 되살림
  d = M.saved(d, [h2, null, null], N, T + 1000, N, nid) || d; d = M.saved(d, N, [h2, null, null], T + 2000, [h2, null, null], nid) || d;
  r = M.handle(d, h2, { op: 'get', slot: 0, nm: '리온', lv: 2, id: '' }, T + 3000, nid, null, [h2, null, null]).out; say('P0-5 1레벨 마지막 처치 뒤 성장, 삭제, 복구', r.k[1], 40); }
console.log(`실패 ${bad}`);
