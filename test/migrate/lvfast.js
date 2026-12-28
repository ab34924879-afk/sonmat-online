/* 배포된 checkSave(prod/functions: 운영자 사진과 같고 빌드 392의 파일과 글자까지 같음)가 새 성장표의 정상 기록을 lv-fast로 잡는지 본다.
   node test/migrate/lvfast.js <새 표가 든 index.html 또는 patch>. 게임 파일의 GROW 식을 그대로 읽어 쓴다. */
const fs = require('fs'), D = require('./prod/functions/check'), NOW = require('../../functions/check');
const src = fs.readFileSync(process.argv[2], 'utf8').replace(/^\+/gm, '');
const a = src.indexOf('const XP_SAVE='), b = src.indexOf('\n', src.indexOf('\n  loss:', a) + 1);
if (a < 0 || b < a) throw Error('새 성장표를 찾지 못함');
const XPN = [0]; for (let L = 1; L <= 50; L++) XPN[L] = D.xpNeed(L);
const G = new Function('XPN', src.slice(a, b) + '\nreturn GROW')(XPN);
const box = (lv, xp) => JSON.stringify({ v: 2, slots: [{ nm: '시험', cls: 'knight', lv, xp, gold: 1000, store: [] }, null, null] });
let n = 0, bad = 0;
const T = (t, v, d) => { n++; if (!v) bad++; console.log(v ? '통과' : '실패', t, d === undefined ? '' : JSON.stringify(d)); };
for (const [name, C] of [['배포된 검사', D], ['저장소의 검사', NOW]]) {
  const hit = (x, y, m) => C.checkSave(x, y, m).flatMap(h => h.reasons).includes('lv-fast');
  let c = 0, f = 0, raw = 0;
  for (let L = 10; L <= 39; L++) for (const r of [0, .001, .25, .5, .75, .999, .99999]) {
    const o = Math.floor(D.xpNeed(L) * r), nw = G.load(L, o);
    c += 3; if (hit(box(L, o), box(L, G.save(L, nw)), 0)) f++;     // 새 빌드가 처음 저장
    if (hit(box(L, G.save(L, nw)), box(L, o), 0)) f++;              // 예전 빌드로 돌아감
    if (L < 39 && hit(box(L, o), box(L + 1, 0), 0)) f++;            // 바로 레벨업
    if (hit(box(L, o), box(L, nw), 0)) raw++;                       // 만약 새 단위를 그대로 저장했다면
  }
  T(`${name}: 옮기기, 되돌아가기, 바로 레벨업 (0분)`, f === 0, { 비교: c, 걸림: f, '새 단위로 그대로 적어도 걸림': raw });
  // 가장 빠른 사냥: 1초에 한 마리, 10레벨 위 몬스터, 1분마다 저장
  let mx = 0; f = 0; c = 0;
  for (let L = 10; L < 39; L++) for (const part of [0, .9]) {
    let lv = L, xp = G.NEED[L] * part; const x = box(lv, G.save(lv, xp)), was = C.progress(JSON.parse(x).slots[0]);
    for (let s = 0; s < 60; s++) { xp += G.xp({ lv: lv + 10, xp: 0 }, lv); while (G.NEED[lv] && xp >= G.NEED[lv]) { xp -= G.NEED[lv]; lv++; } }
    const y = box(lv, G.save(lv, xp)); c++; if (hit(x, y, 1)) f++; mx = Math.max(mx, C.progress(JSON.parse(y).slots[0]) - was);
  }
  T(`${name}: 1초에 한 마리씩 1분`, f === 0, { 비교: c, 걸림: f, '가장 많이 오른 레벨분': +mx.toFixed(3), 허용: 4 });
  T(`${name}: 5레벨을 한 번에 올린 조작은 잡음`, hit(box(20, 0), box(25, 0), 0));
}
const g = (x, y, C) => C.checkSave(JSON.stringify({ v: 2, slots: [{ nm: 'a', lv: 20, xp: 0, ...x }, null, null] }), JSON.stringify({ v: 2, slots: [{ nm: 'a', lv: 20, xp: 0, ...y }, null, null] }), .2);
for (const v of [90000, 150000]) { const x = { gold: 1000, store: ['gold:' + v] }, y = { gold: 1000 + v, store: [] }; console.log('기록', `창고 금화 ${v} 찾기`, '배포된 검사', JSON.stringify(g(x, y, D).flatMap(h => h.reasons)), '저장소', JSON.stringify(g(x, y, NOW).flatMap(h => h.reasons))); }
console.log(`${n - bad}/${n} 통과`); process.exit(bad ? 1 : 0);
