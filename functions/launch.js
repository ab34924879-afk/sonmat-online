/* 정식 환경 전용 · 시험 자산이 들어오는 것을 막는 검사 초안 (순수 함수). index.js 에 연결하지 않았고 배포하지 않음.
   정식 환경에서는 모든 캐릭터가 레벨 1에서 시작하므로, 서버에 처음 나타나는 캐릭터가 막 시작한 모습인지 봄.
   지금 게임은 서버 기록이 비어 있으면 그 기기에 남은 저장을 그대로 올리고(CLOUD.sync), check.js 도 첫 저장은 레벨을 보지 않음.
   그래서 환경만 나누면 시험 캐릭터가 같은 기기를 통해 넘어올 수 있음. 숫자는 제안값 */
const { parseBox } = require('./check');
const FRESH = { lv: 3, gold: 1000, items: 12 };
const ENH = ['enh', 'aenh', 'benh', 'baenh', 'jenh', 'bjenh'];
const n = v => (typeof v === 'number' && isFinite(v) ? v : 0);
function freshReasons(s) {
  const r = [], inv = s.inv && typeof s.inv === 'object' ? s.inv : {}, bag = Array.isArray(inv.bag) ? inv.bag : [], eq = Object.values(inv.eq || {}).filter(x => typeof x === 'string'), store = Array.isArray(s.store) ? s.store : [];
  if (!(s.lv >= 1 && s.lv <= FRESH.lv)) r.push('lv');
  if (n(s.gold) > FRESH.gold || store.some(x => typeof x === 'string' && x.startsWith('gold:'))) r.push('gold');
  if (store.length) r.push('store');
  if (bag.length + eq.length > FRESH.items || [...bag, ...eq].some(x => /\+\d/.test(String(x)))) r.push('gear');
  if (ENH.some(k => n(s[k]) > 1)) r.push('scroll');
  if (s.cls && s.cls !== 'squire') r.push('class');
  return r;
}
/* before: 서버의 직전 기록(없으면 null), after: 올라온 기록. 새로 나타난 캐릭터만 봄. 되돌려 주는 것은 막을 칸과 까닭뿐이고 아무것도 지우지 않음 */
function checkInflow(beforeRaw, afterRaw) {
  const A = parseBox(afterRaw), B = beforeRaw ? parseBox(beforeRaw) || [null, null, null] : [null, null, null];
  if (!A) return [{ slot: -1, reasons: ['broken'] }];
  return A.map((a, k) => (a && !B[k] ? { slot: k, reasons: freshReasons(a) } : null)).filter(x => x && x.reasons.length);
}
module.exports = { checkInflow, FRESH };
