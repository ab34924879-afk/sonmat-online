/* node region.test.js : 닫힌 지역 입장 검사 초안 시험 */
const { checkPlace, placeFixed, checkBoard, DAWN } = require('./region');
let pass = 0, fail = 0;
const t = (n, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { pass++; console.log('ok  ', n); } else { fail++; console.log('FAIL', n, 'got', a, 'want', b); } };
const at = (x, y, map) => ({ lv: 45, xp: 123456789012, gold: 777, store: ['w_iron'], pos: map === undefined ? { x, y } : { map, x, y } });
const why = (s, cap) => checkPlace(s, cap).why || 'ok';
t('예전 저장: 서리성 마을, 39 단계', why(at(468.5, 154.6), 39), 'region-closed');
t('예전 저장: 서리 설원, 39 단계', why(at(560, 60), 39), 'region-closed');
t('새 저장: 서리 왕국, 39 단계', why(at(500, 100, 'world'), 39), 'region-closed');
t('새 저장: 서리 던전 안, 39 단계', why(at(20, 20, 'frost_dungeon'), 39), 'region-closed');
t('서리 왕국, 50 단계에서는 열림', why(at(468.5, 154.6), 50), 'ok');
t('서리 던전, 50 단계에서는 열림', why(at(20, 20, 'frost_dungeon'), 50), 'ok');
for (const [n, x, y] of [['솔빛 마을', 139.5, 141.5], ['여명의 마을', 306.5, 306.5], ['바람항', 531, 264], ['붉은모래 마을', 440.5, 481.5], ['잿불 마을', 612.4, 267.2], ['여명의 비행선 정거장', 315.5, 278], ['신규 A', 622, 425], ['신규 B', 600, 495], ['늑대 고원', 330, 150]]) t('열린 곳: ' + n, why(at(x, y), 39), 'ok');
t('탑과 지하던전 안', [why(at(20, 20, 'brave_tower'), 39), why(at(20, 20, 'dark_dungeon'), 39)], ['ok', 'ok']);
t('모르는 지도 번호', why(at(10, 10, 'moon'), 39), 'map-bad');
t('좌표가 숫자가 아님', why({ lv: 5, pos: { x: 'a', y: 3 } }, 39), 'map-bad');
t('지도 밖 좌표', why(at(900, 10), 39), 'map-bad');
t('자리가 없는 저장은 그대로', why({ lv: 5 }, 39), 'ok');
{ const s = at(560, 60), copy = JSON.stringify(s), f = placeFixed(s, 39), rest = o => { const q = Object.assign({}, o); delete q.pos; return q; };
  t('자리만 바뀌고 나머지는 같음', [f.pos, rest(f)], [DAWN, rest(s)]); t('원본 저장은 그대로', JSON.stringify(s), copy); }
t('비행선, 39 단계 막힘', checkBoard('frost_air', 'dawn_field', 9999, 39), { ok: false, why: 'region-closed' });
t('비행선, 50 단계', checkBoard('frost_air', 'dawn_field', 9999, 50), { ok: true, to: 'frost_kingdom', fare: 700 });
t('화염의 섬 배, 금화 부족', checkBoard('fire_ferry', 'orc_field', 299, 39), { ok: false, why: 'gold' });
t('항구가 아닌 곳에서 탑승', checkBoard('fire_ferry', 'sol_island', 9999, 39), { ok: false, why: 'no-port' });
console.log(pass + '/' + (pass + fail)); if (fail) process.exit(1);
