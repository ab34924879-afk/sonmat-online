/* node check.test.js : 서버 검사 기준 시험 */
const { checkSave, shouldRevert } = require('./check');
const box = (...slots) => JSON.stringify(Object.assign({}, slots[0] || {}, { v: 2, slots }));
const ch = (o = {}) => Object.assign({ nm: '리온', cls: 'knight', lv: 30, xp: 1000, gold: 50000, pot: 20 }, o);
let pass = 0, fail = 0;
function t(name, got, want) {
  const g = got.map(h => h.reasons.join('+')).join(',');
  if (g === want) { pass++; console.log('ok  ', name); } else { fail++; console.log('FAIL', name, 'got', JSON.stringify(g), 'want', JSON.stringify(want)); }
}
// 정상 플레이
t('normal small save', checkSave(box(ch()), box(ch({ xp: 3000, gold: 50300 })), 0.15), '');
t('level up normally', checkSave(box(ch()), box(ch({ lv: 31, xp: 10 })), 3), '');
t('2 levels after an hour', checkSave(box(ch()), box(ch({ lv: 32 })), 60), '');
t('class change (squire->knight)', checkSave(box(ch({ cls: 'squire', lv: 15 })), box(ch({ cls: 'knight', lv: 15 })), 1), '');
t('sell whole bag', checkSave(box(ch()), box(ch({ gold: 140000 })), 0.1), '');
t('low level fast leveling', checkSave(box(ch({ lv: 1, xp: 0 })), box(ch({ lv: 7 })), 0.2), '');
t('long offline play then upload', checkSave(box(ch()), box(ch({ lv: 38, gold: 900000 })), 600), '');
t('first upload of an old character', checkSave(null, box(ch({ lv: 40 })), 0), '');
t('new character in empty slot', checkSave(box(ch()), box(ch(), { nm: '새싹', lv: 1, xp: 0, gold: 30 }), 1), '');
t('hero already at 50 keeps it', checkSave(box(ch({ lv: 50 })), box(ch({ lv: 50, gold: 60000 })), 1), '');
t('old single-slot save', checkSave(JSON.stringify(ch()), JSON.stringify(ch({ xp: 5000 })), 1), '');
t('level down (death penalty)', checkSave(box(ch()), box(ch({ lv: 29 })), 1), '');
// 조작
t('level 30 -> 49 in 10 seconds', checkSave(box(ch()), box(ch({ lv: 49 })), 0.17), 'lv-over+lv-fast');
t('level 99', checkSave(box(ch()), box(ch({ lv: 99 })), 0.17), 'lv-cap+lv-fast');
t('gold +10M at once', checkSave(box(ch()), box(ch({ gold: 10050000 })), 0.2), 'gold-fast');
t('gold huge', checkSave(box(ch()), box(ch({ gold: 5e9 })), 9999999), 'gold-cap');
t('take 5M gold out of storage', checkSave(box(ch({ store: ['a_plate', 'gold:5000000'] })), box(ch({ gold: 5050000, store: ['a_plate'] })), 0.1), '');
t('put gold into storage', checkSave(box(ch()), box(ch({ gold: 0, store: ['gold:50000'] })), 0.1), '');
t('stored gold from nowhere', checkSave(box(ch()), box(ch({ store: ['gold:10000000'] })), 0.1), 'gold-fast');
t('stored gold negative', checkSave(box(ch()), box(ch({ store: ['gold:-5'] })), 1), 'gold-bad');
t('store potions', checkSave(box(ch()), box(ch({ pot: 5, store: ['cons:hp:15'] })), 0.1), '');
t('stored potions 1e9', checkSave(box(ch()), box(ch({ store: ['cons:hp:1000000000'] })), 1), 'count-cap');
t('gold negative', checkSave(box(ch()), box(ch({ gold: -5 })), 1), 'gold-bad');
t('16th enhancement scroll', checkSave(box(ch({ enh: 15 })), box(ch({ enh: 16 })), 0.1), '');
t('many scrolls of every kind', checkSave(box(ch()), box(ch({ enh: 300, aenh: 300, benh: 40, baenh: 40, jenh: 20, bjenh: 20 })), 60), '');
t('scrolls 1e9', checkSave(box(ch()), box(ch({ enh: 1e9 })), 1), 'count-cap');
t('gear at +3 is fine', checkSave(box(ch()), box(ch({ inv: { bag: ['a_plate+3'], eq: { w: 'w_iron+3', a: null } } })), 1), '');
t('new +4 is only noted', checkSave(box(ch({ inv: { bag: ['w_iron+3'], eq: {} } })), box(ch({ inv: { bag: ['w_iron+4'], eq: {} } })), 1), 'enh-over');
t('old +9 gear keeps its value', checkSave(box(ch({ inv: { bag: ['w_iron+9'], eq: {} } })), box(ch({ xp: 2000, inv: { bag: [], eq: { w: 'w_iron+9' } } })), 1), '');
t('level 39 -> 40 is only noted', checkSave(box(ch({ lv: 39 })), box(ch({ lv: 40, xp: 0 })), 600), 'lv-over');
t('hero already at 45 keeps it', checkSave(box(ch({ lv: 45 })), box(ch({ lv: 45, gold: 60000 })), 1), '');
t('gear +99 in the bag', checkSave(box(ch()), box(ch({ inv: { bag: ['w_iron+99'], eq: {} } })), 1), 'enh-cap');
t('gear +99 worn', checkSave(box(ch()), box(ch({ inv: { bag: [], eq: { w: 'w_iron+99' } } })), 1), 'enh-cap');
t('gear +99 in storage', checkSave(box(ch()), box(ch({ store: ['w_iron+99', 'gold:5'] })), 1), 'enh-cap');
t('potions 1e9', checkSave(box(ch()), box(ch({ pot: 1e9 })), 1), 'count-cap');
t('level as text', checkSave(box(ch()), box(ch({ lv: '49' })), 1), 'lv-bad');
t('broken json', checkSave(box(ch()), '{oops', 1), 'broken');
t('high new character appears', checkSave(box(ch()), box(ch(), ch({ nm: '다른', lv: 45 })), 1), 'new-high');
t('level 99 on first upload', checkSave(null, box(ch({ lv: 99 })), 0), 'lv-cap');
// 되돌리기 판단
const ok = (n, v, w) => { if (v === w) { pass++; console.log('ok  ', n); } else { fail++; console.log('FAIL', n); } };
ok('new-high alone is only flagged', shouldRevert(checkSave(box(ch()), box(ch(), ch({ nm: '다른', lv: 45 })), 1)), false);
ok('over today\'s limits is only flagged', shouldRevert(checkSave(box(ch({ lv: 39 })), box(ch({ lv: 40, xp: 0, inv: { bag: ['w_iron+4'], eq: {} } })), 600)), false);
// 게임의 한도와 같은지
{ const g = require('fs').readFileSync(require('path').join(__dirname, '../index.html'), 'utf8'), { NOW } = require('./check');
  ok('same level cap as the game', +/const LVCAP=(\d+)/.exec(g)[1], NOW.lv); ok('same enhancement cap as the game', +/ENH_CAP=\{w:(\d+)/.exec(g)[1], NOW.enh); }
ok('lv-fast is reverted', shouldRevert(checkSave(box(ch()), box(ch({ lv: 49 })), 0.1)), true);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
