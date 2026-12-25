/* node mastery.test.js : 무기 숙련 기록 규칙 시험 */
const M = require('./mastery'), { heroOf } = require('./masterycall');
let pass = 0, fail = 0; const ok = (n, c) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n); };
const H = { nm: '리온', lv: 5 }, T = 1.8e12, S1 = 'aaaaaaaa1', S2 = 'bbbbbbbb2', MIN = 60000;
const add = (d, a, seq, sid = S1, now = T, h = H, slot = 0) => { const r = M.handle(d, h, { op: 'add', slot, sid, seq, add: a }, now); return { d: r.doc || d, ...r.out }; };
const get = (d, h = H, slot = 0) => M.handle(d, h, { op: 'get', slot }, T).out;
ok('기록이 없는 캐릭터는 0에서 시작', get(null).ok && get(null).k.join() === '0,0,0,0,0');
let r = add(null, [0, 10, 0, 0, 0], 1); ok('처치 더하기', r.k[1] === 10 && r.got === 10);
let q = add(r.d, [0, 10, 0, 0, 0], 1); ok('같은 묶음을 다시 보내도 한 번만', q.dup && q.k[1] === 10);
q = add(r.d, [0, 10, 0, 0, 0], 1, S2); ok('다른 기기의 묶음은 따로 더함', q.k[1] === 20);
q = add(q.d, [1, 0, 2, 3, 4], 2, S2); ok('다섯 무기 따로 셈', q.k.join() === '1,20,2,3,4');
ok('뒤로 간 번호 무시', add(q.d, [5, 0, 0, 0, 0], 1, S2).dup === true);
for (const [n, a] of [['음수', [0, -5, 0, 0, 0]], ['소수', [0, 1.5, 0, 0, 0]], ['글자', [0, '9', 0, 0, 0]], ['칸 수 다름', [1, 2]], ['너무 큰 묶음', [0, 999999, 0, 0, 0]], ['빈 묶음', [0, 0, 0, 0, 0]], ['NaN', [NaN, 1, 0, 0, 0]]]) ok('거절: ' + n, add(null, a, 1).why === 'add');
ok('거절: 이상한 접속 ID', M.handle(null, H, { op: 'add', slot: 0, sid: '__proto__', seq: 1, add: [1, 0, 0, 0, 0] }, T).out.why === 'id');
ok('거절: 이상한 칸', M.handle(null, H, { op: 'get', slot: 7 }, T).out.why === 'slot');
ok('거절: 저장이 없는 캐릭터', add(null, [1, 0, 0, 0, 0], 1, S1, T, null).why === 'nosave');
r = add(null, [0, 5000, 0, 0, 0], 1); ok('한꺼번에 부풀린 수는 허용량까지만', r.got === M.START && r.cut === 5000 - M.START);
q = add(r.d, [0, 5000, 0, 0, 0], 2, S1, T + MIN); ok('1분 뒤에는 60마리만 더', q.got === 60);
{ let d = null, k = 0; for (let i = 1; i <= 120; i++) { const x = add(d, [0, 0, 0, 25, 0], i, S1, T + i * 5 * MIN); d = x.d; k = x.k[3]; } ok('5분에 25마리씩 10시간은 하나도 잘리지 않음', k === 3000); }
{ let d = add(null, [1, 0, 0, 0, 0], 1).d; const x = add(d, [0, 6000, 0, 0, 0], 2, S1, T + 200 * MIN); ok('인터넷이 끊겨 모아 보낸 6,000마리도 받음', x.got === 6000); }
{ let d = null; for (let i = 0; i < 9; i++) d = add(d, [1, 0, 0, 0, 0], 1, 'session0' + i, T + i).d; ok('접속 번호는 6개까지만 보관', Object.keys(d.s[0].q).length === 6); }
const full = (k, o = {}) => ({ v: 1, s: { 0: Object.assign({ nm: '리온', lv: 9, k, sel: 0, tk: 0, at: T, q: {} }, o) }, old: [] });
ok('299마리는 칭호 없음', !M.titles([0, 299, 0, 0, 0]).length); ok('300마리 칭호', M.titles([0, 300, 0, 0, 0]).join() === '12');
ok('3,000마리 칭호', M.titles([0, 0, 0, 3000, 0]).join() === '14,24'); ok('다섯 무기 300 칭호', M.titles([300, 300, 300, 300, 300]).includes(90)); ok('네 무기만이면 없음', !M.titles([300, 300, 300, 3000, 299]).includes(90));
const pick = (d, sel) => M.handle(d, H, { op: 'title', slot: 0, sel }, T);
ok('얻은 칭호 고르기', pick(full([0, 300, 0, 0, 0]), 12).out.sel === 12); ok('못 얻은 칭호는 거절', pick(full([0, 300, 0, 0, 0]), 22).out.why === 'locked'); ok('없는 ID 거절', pick(full([0, 300, 0, 0, 0]), 999).out.why === 'locked'); ok('칭호 끄기', pick(full([0, 300, 0, 0, 0], { sel: 12 }), 0).out.sel === 0);
{ const d = full([1, 2, 3, 4, 5]); ok('전직해도(직업이 바뀌어도) 그대로', get(d, { nm: '리온', lv: 10, cls: 'elf' }).k.join() === '1,2,3,4,5');
  const n = add(d, [0, 1, 0, 0, 0], 1, S1, T + MIN, { nm: '새벽', lv: 1 }); ok('이름이 다른 새 캐릭터는 0에서, 이전 기록은 보존', n.k.join() === '0,1,0,0,0' && n.d.old[0].k.join() === '1,2,3,4,5');
  const m = add(d, [0, 1, 0, 0, 0], 1, S1, T + MIN, { nm: '리온', lv: 1 }); ok('같은 이름으로 다시 만든 1레벨도 0에서', m.k[1] === 1 && m.d.old.length === 1);
  ok('다른 칸은 서로 섞이지 않음', get(d, { nm: '둘째', lv: 3 }, 1).k.join() === '0,0,0,0,0'); }
for (const [n, d] of [['빈 문서', {}], ['s가 글자', { s: 'x' }], ['숫자 대신 글자', { s: { 0: { nm: '리온', k: ['a', 3] } } }], ['모르는 칭호', full([0, 5, 0, 0, 0], { sel: 77 })]]) ok('망가진 기록이어도 접속됨: ' + n, get(d).ok && get(d).k.every(Number.isInteger) && get(d).sel === 0);
{ const d = full([1, 1, 1, 1, 1]); d.codex = { m: { slime: 3 } }; ok('모르는 항목(도감)은 지우지 않음', add(d, [1, 0, 0, 0, 0], 1, S1, T + MIN).d.codex.m.slime === 3); }
ok('칭호 이름은 모두 있음', [11, 12, 13, 14, 15, 21, 22, 23, 24, 25, 90].every(i => M.TITLES[i]));
ok('저장에서 캐릭터 읽기', heroOf(JSON.stringify({ v: 2, slots: [null, { nm: '둘', lv: 3 }, null] }), 1).nm === '둘' && heroOf('깨짐', 0) === null && heroOf(JSON.stringify({ nm: '옛', lv: 7 }), 0).lv === 7);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
