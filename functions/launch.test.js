/* node launch.test.js : 정식 환경 유입 차단 초안 시험 */
const { checkInflow } = require('./launch'), { checkSave } = require('./check');
let pass = 0, fail = 0;
const t = (n, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { pass++; console.log('ok  ', n); } else { fail++; console.log('FAIL', n, 'got', a, 'want', b); } };
const box = (...s) => JSON.stringify({ v: 2, slots: [0, 1, 2].map(k => s[k] || null) });
const fresh = o => Object.assign({ nm: '새싹', cls: 'squire', lv: 1, xp: 0, gold: 30, inv: { bag: ['a_cloth'], eq: { w: 'w_practice' } }, store: [] }, o);
const old = o => fresh(Object.assign({ cls: 'knight', lv: 45, gold: 1234567, inv: { bag: ['w_knight+7'], eq: { w: 'w_knight+9' } }, store: ['gold:7654321'], enh: 9 }, o));
const why = (b, a) => checkInflow(b, a).map(x => x.slot + ':' + x.reasons.join('+')).join(',');
t('새 캐릭터 첫 저장은 통과', why(null, box(fresh())), '');
t('레벨 3까지 올리고 첫 저장도 통과', why(null, box(fresh({ lv: 3, gold: 400 }))), '');
t('시험 캐릭터(레벨 45)를 첫 저장으로 올리면 막음', why(null, box(old())), '0:lv+gold+store+gear+scroll+class');
t('참고: 지금의 저장 검사는 같은 첫 저장을 막지 않음', checkSave(null, box(old({ inv: undefined })), 0).length, 0);
t('기록이 있는 계정의 빈 칸에 시험 캐릭터를 넣어도 막음', why(box(fresh({ lv: 20, cls: 'elf' })), box(fresh({ lv: 20, cls: 'elf' }), old())), '1:lv+gold+store+gear+scroll+class');
t('레벨 1로 위장하고 강화 장비만 넣어도 막음', why(null, box(fresh({ inv: { bag: ['w_knight+3'], eq: {} } }))), '0:gear');
t('레벨 1로 위장하고 창고 금화만 넣어도 막음', why(null, box(fresh({ store: ['gold:500000'] }))), '0:gold+store');
t('이미 정식 환경에서 자란 캐릭터는 보지 않음', why(box(old()), box(old({ lv: 46 }))), '');
t('깨진 저장', why(null, '{'), '-1:broken');
console.log(pass + '/' + (pass + fail)); if (fail) process.exit(1);
