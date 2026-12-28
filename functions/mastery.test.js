/* node mastery.test.js : 무기 숙련 기록 규칙 시험 */
const M = require('./mastery'), { heroOf } = require('./masterycall');
let pass = 0, fail = 0; const ok = (n, c) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n); };
const H = { nm: '리온', lv: 5 }, T = 1.8e12, S1 = 'aaaaaaaa1', S2 = 'bbbbbbbb2', MIN = 60000;
let idN = 0; const nid = () => 'hero' + (++idN), who = (d, h, slot) => ({ nm: h && h.nm, lv: h && h.lv, id: d && d.s && d.s[slot] && d.s[slot].nm === (h && h.nm) ? d.s[slot].id || '' : '' });
const add = (d, a, seq, sid = S1, now = T, h = H, slot = 0, o = {}) => { const r = M.handle(d, h, { op: 'add', slot, sid, seq, add: a, ...who(d, h, slot), ...(h && h.lv === 1 ? { id: '' } : {}), ...o }, now, nid); return { d: r.doc || d, ...r.out }; };
const get = (d, h = H, slot = 0) => M.handle(d, h, { op: 'get', slot, ...who(d, h, slot) }, T, nid).out;
ok('기록이 없는 캐릭터는 0에서 시작', get(null).ok && get(null).k.join() === '0,0,0,0,0');
let r = add(null, [0, 10, 0, 0, 0], 1); ok('처치 더하기', r.k[1] === 10 && r.got === 10);
let q = add(r.d, [0, 10, 0, 0, 0], 1); ok('같은 묶음을 다시 보내도 한 번만', q.dup && q.k[1] === 10);
q = add(r.d, [0, 10, 0, 0, 0], 1, S2); ok('다른 기기의 묶음은 따로 더함', q.k[1] === 20);
q = add(q.d, [1, 0, 2, 3, 4], 2, S2); ok('다섯 무기 따로 셈', q.k.join() === '1,20,2,3,4');
ok('뒤로 간 번호 무시', add(q.d, [5, 0, 0, 0, 0], 1, S2).dup === true);
for (const [n, a] of [['음수', [0, -5, 0, 0, 0]], ['소수', [0, 1.5, 0, 0, 0]], ['글자', [0, '9', 0, 0, 0]], ['칸 수 다름', [1, 2]], ['너무 큰 묶음', [0, 999999, 0, 0, 0]], ['빈 묶음', [0, 0, 0, 0, 0]], ['NaN', [NaN, 1, 0, 0, 0]]]) ok('거절: ' + n, add(null, a, 1).why === 'add');
ok('거절: 이상한 접속 ID', M.handle(null, H, { op: 'add', slot: 0, sid: '__proto__', seq: 1, add: [1, 0, 0, 0, 0], nm: '리온', lv: 5 }, T, nid).out.why === 'id');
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
const pick = (d, sel) => M.handle(d, H, { op: 'title', slot: 0, sel, ...who(d, H, 0) }, T, nid);
ok('얻은 칭호 고르기', pick(full([0, 300, 0, 0, 0]), 12).out.sel === 12); ok('못 얻은 칭호는 거절', pick(full([0, 300, 0, 0, 0]), 22).out.why === 'locked'); ok('없는 ID 거절', pick(full([0, 300, 0, 0, 0]), 999).out.why === 'locked'); ok('칭호 끄기', pick(full([0, 300, 0, 0, 0], { sel: 12 }), 0).out.sel === 0);
{ const d = full([1, 2, 3, 4, 5]); ok('전직해도(직업이 바뀌어도) 그대로', get(d, { nm: '리온', lv: 10, cls: 'elf' }).k.join() === '1,2,3,4,5');
  const n = add(d, [0, 1, 0, 0, 0], 1, S1, T + MIN, { nm: '새벽', lv: 1 }); ok('이름이 다른 새 캐릭터는 0에서, 이전 기록은 보존', n.k.join() === '0,1,0,0,0' && n.d.old[0].k.join() === '1,2,3,4,5');
  const m = add(d, [0, 1, 0, 0, 0], 1, S1, T + MIN, { nm: '리온', lv: 1 }); ok('같은 이름으로 다시 만든 1레벨도 0에서', m.k[1] === 1 && m.d.old.length === 1);
  ok('다른 칸은 서로 섞이지 않음', get(d, { nm: '둘째', lv: 3 }, 1).k.join() === '0,0,0,0,0'); }
// 고유 캐릭터 ID와 칸 재사용
{ const a = add(null, [0, 9, 0, 0, 0], 1).d, ida = a.s[0].id, gone = (d, b, h, at = T + MIN) => M.saved(d, [b, null, null], [h, null, null], at);
  ok('첫 기록 때 서버가 고유 ID를 만듦', !!ida && add(a, [0, 1, 0, 0, 0], 2).d.s[0].id === ida);
  ok('한 계정의 두 캐릭터는 ID도 기록도 따로', (d => d.s[1].id !== ida && d.s[1].k[1] === 1 && d.s[0].k[1] === 9)(add(a, [0, 1, 0, 0, 0], 1, S1, T, { nm: '둘째', lv: 2 }, 1).d));
  const del = gone(a, H, null); ok('캐릭터를 지우면 기록을 떼어 보관', !del.s[0] && del.old[0].id === ida && del.old[0].k[1] === 9);
  const n1 = { nm: '리온', lv: 1 }, b = add(del, [0, 1, 0, 0, 0], 1, S2, T + 2 * MIN, n1); ok('같은 이름으로 다시 만들면 새 ID로 0부터', b.d.s[0].id !== ida && b.k[1] === 1);
  const late = add(b.d, [0, 50, 0, 0, 0], 9, S1, T + 3 * MIN, n1, 0, { id: ida }); ok('다른 기기에 남아 있던 지운 캐릭터의 묶음은 거절', late.why === 'other' && late.d.s[0].k[1] === 1);
  ok('늦게 도착한 삭제 알림이 새 캐릭터의 기록을 떼지 않음', gone(b.d, H, null, T + MIN) === null);
  const one = add(null, [0, 3, 0, 0, 0], 1, S1, T, n1).d; ok('1레벨에서 지우고 같은 이름 1레벨을 만들어도 이어지지 않음', add(gone(one, n1, null), [0, 1, 0, 0, 0], 1, S2, T + 2 * MIN, n1).k[1] === 1);
  ok('칸을 비우지 않고 바로 바뀐 저장도 떼어 냄', !!gone(a, H, { nm: '새벽', lv: 1 }) && !!gone(a, H, n1)); ok('평소 저장과 레벨 상승은 그대로', gone(a, H, H) === null && gone(a, H, { nm: '리온', lv: 10 }) === null);
  const back = add(del, [0, 1, 0, 0, 0], 2, S1, T + 5 * MIN, { nm: '리온', lv: 6 }); ok('저장 복구로 돌아온 캐릭터는 원래 ID와 기록을 되찾음', back.d.s[0].id === ida && back.k[1] === 10 && !back.d.old.length);
  ok('클라우드 저장이 아직 이전 캐릭터면 기다림', add(a, [0, 1, 0, 0, 0], 3, S1, T, H, 0, { nm: '새벽', lv: 1, id: '' }).why === 'wait'); }
{ let d = null; for (const x of [0, 1, 2]) for (let i = 0; i < 6; i++) d = add(d, [600, 600, 600, 600, 600].map(v => v / 6), i + 1, 'session' + x + i + 'abcdef012', T + i * MIN * 60, { nm: '열두글자이름의캐릭터' + x, lv: 9 }, x).d;
  const n3 = M.size(d); for (let i = 0; i < 14; i++) d = M.saved(add(d, [1, 1, 1, 1, 1], 1, S2, T + 1e9 + i * MIN, { nm: '지운캐릭터이름' + i, lv: 9 }, 0).d, [{ nm: '지운캐릭터이름' + i, lv: 9 }, null, null], [null, null, null], T + 1e9 + i * MIN + 1);
  console.log('     문서 크기: 캐릭터 셋 ' + n3 + ' B, 이전 기록 ' + d.old.length + '개까지 찬 문서 ' + M.size(d) + ' B'); ok('7일 안에 지운 기록은 10개를 넘어도 버리지 않음', d.old.length === 15 && M.size(d) < 8192); }
// 7일 복구와 보관 한도
{ const DAY = 864e5, rec = (nm, lv, k, t) => add(null, [0, k, 0, 0, 0], 1, S1, t, { nm, lv }).d, del = (d, nm, lv, t) => M.saved(d, [{ nm, lv }, null, null], [null, null, null], t);
  const base = del(rec('보물', 9, 500, T), '보물', 9, T + 1000), id = base.old[0].id; let d = base;
  for (let i = 0; i < 30; i++) { const nm = '임시' + i; d = del(add(d, [0, 1, 0, 0, 0], 1, S2, T + 2000 + i * MIN, { nm, lv: 1 }).d, nm, 1, T + 3000 + i * MIN); }
  ok('캐릭터 30개를 더 만들고 지워도 7일 안의 기록은 남음', d.old.length === 31 && d.old.some(o => o.id === id));
  const b6 = add(d, [0, 1, 0, 0, 0], 1, S2, T + 6.9 * DAY, { nm: '보물', lv: 9 }); ok('6.9일 뒤 복구하면 ID와 기록이 돌아옴', b6.d.s[0].id === id && b6.k[1] === 501);
  const b8 = add(d, [0, 1, 0, 0, 0], 1, S2, T + 7.1 * DAY, { nm: '보물', lv: 9 }); ok('7일이 지나면 자동으로 돌아오지 않음', b8.k[1] === 1);
  const n1 = { nm: '새것', lv: 3 }, e = del(add(d, [0, 1, 0, 0, 0], 1, S2, T + 9 * DAY, n1).d, '새것', 3, T + 9 * DAY + 1); ok('7일이 지난 것부터 줄여 10개', e.old.length === 10 && e.old.some(o => o.nm === '새것'));
  { let h = base; const box = []; for (let i = 0; i < 1000; i++) { const nm = '도배' + i; h = del(add(h, [0, 1, 0, 0, 0], 1, S2, T + 5000 + i * 2, { nm, lv: 1 }).d, nm, 1, T + 5001 + i * 2); box.push(...M.spill(h, T + 5001 + i * 2)); }
    ok('7일 안에 1,000번 지워도 하나도 잃지 않음(넘친 것은 별도 보관)', h.old.length === M.KEEP && box.length === 901 && h.ar === 901 && new Set([...h.old, ...box].map(o => o.id)).size === 1001 && box.some(o => o.id === id)); console.log('     1,000번 지운 뒤 본 문서 ' + M.size(h) + ' B');
    const H9 = { nm: '보물', lv: 9 }; ok('본 문서에 없으면 별도 보관을 찾아야 한다고 알림', M.lost(h, 0, H9, T + DAY) && !M.lost(base, 0, H9, T + DAY) && !M.lost(h, 0, { nm: h.old[99].nm, lv: 1 }, T + DAY) === false);
    const arc = box.find(o => o.id === id), r = M.handle(h, H9, { slot: 0, op: 'add', sid: S2, seq: 9, add: [0, 1, 0, 0, 0], ...H9 }, T + DAY, () => 'x', arc); ok('별도 보관에 있던 기록도 7일 안이면 그대로 돌아옴', r.out.id === id && r.out.k[1] === 501 && r.doc.ar === 900 && r.doc.old.length === M.KEEP);
    ok('7일이 지난 별도 보관은 돌아오지 않음', M.handle(h, H9, { slot: 0, op: 'add', sid: S2, seq: 9, add: [0, 1, 0, 0, 0], ...H9 }, T + 9 * DAY, () => 'x', arc).out.id === 'x');
    const st = M.handle(null, H9, { slot: 0, op: 'seat', ...H9 }, T, () => 'new'), st2 = M.handle(st.doc, H9, { slot: 0, op: 'seat', ...H9 }, T, () => 'zz'); ok('전직 직전 확인: ID가 없으면 만들고, 있으면 쓰지 않음', st.out.id === 'new' && st.doc.s[0].id === 'new' && st2.out.id === 'new' && !st2.doc); }
  const low = del(rec('초보', 1, 40, T), '초보', 1, T + 1000), lid = low.old[0].id, now1 = add(low, [0, 2, 0, 0, 0], 1, S2, T + MIN, { nm: '초보', lv: 1 }).d;
  const rv = M.revive(now1, 0, { nm: '초보', lv: 1 }, lid, T + DAY); ok('운영자 되돌리기: 1레벨 캐릭터도 고유 ID로 되찾고 지금 기록은 보관', rv.s[0].id === lid && rv.s[0].k[1] === 40 && rv.old.some(o => o.k[1] === 2));
  ok('운영자 되돌리기: 다른 이름이나 7일 뒤는 거절', M.revive(low, 0, { nm: '남', lv: 1 }, lid, T + DAY) === null && M.revive(low, 0, { nm: '초보', lv: 1 }, lid, T + 8 * DAY) === null);
  const O = (id, lv, k, end) => ({ id, born: 1, nm: '겹침', lv, k: [0, k, 0, 0, 0], sel: 0, at: 1, end }), two = add({ v: 1, s: {}, old: [O('a', 4, 50, T), O('b', 6, 70, T + 5)] }, [0, 1, 0, 0, 0], 1, S2, T + MIN, { nm: '겹침', lv: 6 });
  ok('같은 이름을 두 번 지웠으면 가장 최근 것이 돌아옴', two.id === 'b' && two.k[1] === 71 && two.d.old[0].id === 'a'); }
// 마지막 묶음을 1레벨에 보낸 뒤 레벨이 올라 지워진 캐릭터 (캐릭터 이전 시험에서 찾음)
{ const T = 1.8e12, up = { nm: '늦오름', lv: 5 }, d = M.saved(add(null, [0, 7, 0, 0, 0], 1, S1, T, { nm: '늦오름', lv: 1 }).d, [up, null, null], [null, null, null], T + MIN), id = d.old[0].id;
  const b = add(d, [0, 1, 0, 0, 0], 1, S2, T + 2 * MIN, up); ok('1레벨에 마지막 묶음을 보내고 5레벨에 지웠어도 복구하면 이어짐', d.old[0].lv === 5 && b.id === id && b.k[1] === 8); }
// 게임이 보낸 이름과 레벨은 기록하지 않는다
{ const x = add(null, [0, 1, 0, 0, 0], 1, S1, T, H, 0, { lv: 39 }); ok('부풀려 보낸 레벨은 저장되지 않음', x.d.s[0].lv === 5); ok('남의 이름을 보내면 더하지 않음', add(null, [0, 1, 0, 0, 0], 1, S1, T, H, 0, { nm: '남' }).why === 'wait'); }
for (const [n, d] of [['빈 문서', {}], ['s가 글자', { s: 'x' }], ['숫자 대신 글자', { s: { 0: { nm: '리온', k: ['a', 3] } } }], ['모르는 칭호', full([0, 5, 0, 0, 0], { sel: 77 })]]) ok('망가진 기록이어도 접속됨: ' + n, get(d).ok && get(d).k.every(Number.isInteger) && get(d).sel === 0);
{ const d = full([1, 1, 1, 1, 1]); d.codex = { m: { slime: 3 } }; ok('모르는 항목(도감)은 지우지 않음', add(d, [1, 0, 0, 0, 0], 1, S1, T + MIN).d.codex.m.slime === 3); }
ok('칭호 이름 규칙', M.TITLES[11] === '단검을 든 모험가' && M.TITLES[15] === '지팡이를 든 모험가' && M.TITLES[24] === '활이 손에 익은 모험가' && M.TITLES[25] === '지팡이가 손에 익은 모험가');
ok('칭호 이름은 모두 있음', [11, 12, 13, 14, 15, 21, 22, 23, 24, 25, 90].every(i => M.TITLES[i]));
ok('저장에서 캐릭터 읽기', heroOf(JSON.stringify({ v: 2, slots: [null, { nm: '둘', lv: 3 }, null] }), 1).nm === '둘' && heroOf('깨짐', 0) === null && heroOf(JSON.stringify({ nm: '옛', lv: 7 }), 0).lv === 7);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
