/* node growth.test.js : HP 성장 씨앗과 HP 검사 시험 */
const fs = require('fs'), path = require('path'), G = require('./growth'), { checkSave, shouldRevert } = require('./check');
let pass = 0, fail = 0;
const ok = (n, c, x) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const cut = f => fs.readFileSync(path.join(__dirname, f), 'utf8').match(/\/\*GROWTH-BEGIN\*\/[\s\S]*?\/\*GROWTH-END\*\//)[0];
ok('game and server use the same code', cut('growth.js') === cut('../index.html'));
const S = 'a1b2c3d4e5f60718', box = (...s) => JSON.stringify({ v: 2, slots: [s[0] || null, s[1] || null, s[2] || null] });
const hpA = (lv, cls, clsLv, slot = 0, seed = S) => Array.from({ length: lv - 1 }, (_, i) => G.roll(seed, slot, i + 2, cls, clsLv));
const ch = (lv, cls = 'squire', o = {}) => { const c = cls == 'squire' ? 0 : 10; return Object.assign({ nm: '새싹', cls, clsLv: c, lv, xp: 0, gold: 0, hpF: 1, hpA: hpA(lv, cls, c) }, o); };
const why = (b, a, g = { seed: S, age: 9999 }) => checkSave(b, a, 600, g).map(h => h.reasons.join('+')).join(',');
// 분포: 직업 범위의 모든 값이 고르게 나옴
for (const [cls, [lo, hi]] of Object.entries(G.TABLES[0])) { const n = {}; const N = 40000; for (let i = 0; i < N; i++) { const v = G.roll('s' + i, i % 3, 11 + i % 39, cls, 10); n[v] = (n[v] || 0) + 1; }
  const k = Object.keys(n).map(Number), e = N / (hi - lo + 1); ok(`${cls} covers ${lo}~${hi} evenly`, Math.min(...k) === lo && Math.max(...k) === hi && Object.values(n).every(v => Math.abs(v / e - 1) < .06), n); }
ok('same seed, slot, level: same value', JSON.stringify(hpA(49, 'mage', 10)) === JSON.stringify(hpA(49, 'mage', 10)));
ok('slots differ', JSON.stringify(hpA(49, 'mage', 10)) !== JSON.stringify(hpA(49, 'mage', 10, 1)));
// 정상
ok('normal level up', why(box(ch(8)), box(ch(9))) === '');
ok('new character in empty slot', why(box(ch(8)), box(ch(8), Object.assign(ch(2), { nm: '둘째', hpA: hpA(2, 'squire', 0, 1) }))) === '');
ok('late class change recounts 11+', why(box(ch(30)), box(ch(30, 'mage'))) === '');
const old = ch(30, 'knight', { hpF: undefined, hpA: Array(29).fill(15) });
ok('older hero keeps its values', why(box(old), box({ ...old, hpF: 30 })) === '');
ok('older hero, next level from the seed', why(box({ ...old, hpF: 30 }), box({ ...old, lv: 31, hpF: 30, hpA: [...old.hpA, G.roll(S, 0, 31, 'knight', 10)] })) === '');
ok('older hero levels while an old build is still open', why(box(old), box({ ...old, lv: 31, hpA: [...old.hpA, 9] })) === '');
const pend = ch(9); pend.hpA[7] = G.avg(9, 'squire', 0); pend.hpP = [9];
ok('offline level waits with the middle value', why(box(ch(8)), box(pend)) === '');
ok('and settles to the seed value', why(box(pend), box(ch(9))) === '');
ok('seed just made: not compared yet', why(box(ch(8)), box(ch(9, 'squire', { hpA: ch(9).hpA.map(v => v === 15 ? 14 : v + 1) })), { seed: S, age: 1 }) === '');
ok('first upload of an account', why(null, box(old)) === '');
// 조작
const up = ch(9); up.hpA[7] = up.hpA[7] === 15 ? 14 : 15;
ok('picked a better roll', why(box(ch(8)), box(up)) === 'hp-roll', why(box(ch(8)), box(up)));
ok('39 HP a level', why(box(ch(8)), box(ch(8, 'squire', { hpA: Array(7).fill(39) }))) === 'hp-bad');
ok('39 HP a level without a seed too', why(box(ch(8)), box(ch(8, 'squire', { hpA: Array(7).fill(39) })), null) === 'hp-bad');
ok('mage keeping apprentice HP', why(box(ch(30)), box(ch(30, 'mage', { hpA: ch(30).hpA }))) === 'hp-roll');
ok('raised hpF', why(box(ch(30)), box(ch(30, 'squire', { hpF: 30 }))) === 'hp-keep');
ok('HP reasons only flag, never roll back', !shouldRevert(checkSave(box(ch(8)), box(up), 1, { seed: S, age: 9999 })));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
