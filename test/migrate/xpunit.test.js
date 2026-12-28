// 이전 도구의 경험치 바꾸기를 실제 게임 파일(빌드 696 이후 index.html)의 GROW 식과 견준다. 쓰기: node xpunit.test.js index.html
const fs = require('fs'), xpu = require('./xpunit'), { xpNeed } = require('./prod/functions/check');
const src = fs.readFileSync(process.argv[2], 'utf8'), a = src.indexOf('const XP_SAVE='), b = src.indexOf('\n', src.indexOf('\n  loss:', a) + 1);
const OLD = Array.from({ length: 51 }, (_, i) => i ? xpNeed(i) : 0), G = new Function('XPN', src.slice(a, b) + '\nreturn GROW')(OLD.slice()), NEW = OLD.slice(); for (const L in G.NEED) NEW[L] = G.NEED[L];
let bad = 0; const T = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? '통과' : '실패', n, x); };
let n = 0, d1 = 0, d2 = 0, over = 0;
for (let L = 1; L <= 39; L++) for (let i = 0; i <= 200; i++) { const X = i === 200 ? NEW[L] - 1 : Math.floor(NEW[L] * i / 200), s = G.save(L, X); n++;
  if (xpu(NEW, L, s) !== G.load(L, s) || xpu(NEW, L, s) !== X) d1++;
  const o = xpu(OLD, L, s); if (!Number.isInteger(o) || o >= OLD[L]) over++; if (Math.abs(o / OLD[L] - X / NEW[L]) > 1 / OLD[L] + 1e-12) d2++; }
T('새 표를 쓰는 서버: 게임이 읽은 값과 같음', d1 === 0, `${n}개 가운데 ${d1}`);
T('예전 표를 쓰는 서버: 정수이고 레벨업 전이며 진행 비율이 같음', !d2 && !over, `${n}개 가운데 ${d2 + over}`);
T('예전 빌드의 정수 저장은 예전 표에서 그대로', [1, 9, 10, 25, 39].every(L => [0, 7, OLD[L] - 1].every(x => xpu(OLD, L, x) === x)));
T('레벨 40 이상, 음수, 숫자가 아닌 값은 손대지 않음', xpu(NEW, 45, 12.5) === 12.5 && xpu(NEW, 20, -1) === -1 && xpu(NEW, 20, 'x') === 'x' && xpu(NEW, 20, 1e15) === 1e15);
process.exit(bad ? 1 : 0);
