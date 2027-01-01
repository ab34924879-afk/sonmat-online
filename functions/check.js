/* 손맛 온라인 · 저장 기록 검사 (순수 함수, 서버와 시험에서 같이 씀)
   게임의 경험치표(index.html XPN)와 같은 식. 기준은 일부러 넉넉하게 잡았다:
   정상 플레이로는 절대 걸리지 않고, 한 번에 레벨·금화를 크게 올린 기록만 걸리게. */
const GROWTH = require('./growth');
const MAXLV = 49, XPTOP = 50;
/* 지금 게임의 한도 (index.html LVCAP, ENH_CAP). 상한을 풀 때 함께 고친다. 넘으면 표시만 하고 되돌리지 않는다:
   한도를 낮추기 전에 키운 캐릭터와 장비는 그대로 인정하고, 그런 장비가 거래로 옮겨 갈 수도 있기 때문 */
const NOW = { lv: 39, enh: 3 };
const XPN = [0];
for (let L = 1; L <= XPTOP; L++) XPN[L] = L < 5 ? 20 * L * L + 20 * L : XPN[L - 1] * (L <= 10 ? 2 : L <= 15 ? 3 : 1.5);
XPN[5] = 800;
for (let L = 6; L <= XPTOP; L++) XPN[L] = Math.round(XPN[L - 1] * (L <= 10 ? 2 : L <= 15 ? 3 : 1.5));
const xpNeed = L => XPN[Math.max(1, Math.min(MAXLV, L))];

const LIMIT = {
  lvPerMin: 1,          // 1분에 1레벨분 (실제 최고 속도의 10배 이상)
  lvFree: 3,            // 시간과 상관없이 허용하는 레벨분
  lvLow: 10,            // 이 레벨까지는 속도 검사를 하지 않음 (초반은 몇 마리만 잡아도 레벨이 오름)
  goldPerMin: 30000,    // 1분에 금화 3만 (보스 10마리분)
  goldFree: 100000,    // 가방 장비를 한꺼번에 팔아도 걸리지 않게
  goldMax: 2e9,         // 이보다 많은 금화는 정상으로 나올 수 없음
  newSlotLv: 5,         // 새로 생긴 캐릭터가 이 레벨보다 높으면 표시 (저장 코드 가져오기일 수도 있음)
  enhMax: 15,           // 장비 이름 뒤의 +숫자 (게임에서 가장 높은 값은 운영자 무기 +15)
  countMax: 100000      // 물약·주문서 개수
};

function parseBox(raw) {
  let o = null;
  try { o = JSON.parse(raw || 'null'); } catch (e) { return null; }
  if (!o || typeof o !== 'object') return null;
  if (Array.isArray(o.slots)) return [0, 1, 2].map(k => (o.slots[k] && o.slots[k].lv ? o.slots[k] : null));
  return [o.lv ? o : null, null, null];
}
const num = v => (typeof v === 'number' && isFinite(v) ? v : NaN);
// 레벨 + 그 레벨에서 채운 경험치 비율 (예: 12.5 = 12레벨 반)
function progress(s) {
  const lv = num(s.lv), xp = num(s.xp) || 0;
  return lv + Math.max(0, Math.min(1, xp / xpNeed(lv)));
}
// 창고에 맡긴 금화 (빌드 602, 게임 index.html bankIn과 같은 규칙): 창고 목록의 'gold:금액' 한 줄. 이상한 값은 NaN
const bankOf = s => {
  const x = Array.isArray(s.store) ? s.store.find(k => typeof k === 'string' && k.startsWith('gold:')) : null;
  if (!x) return 0;
  const n = Number(x.slice(5));
  return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
};
const pick = s => (s ? { nm: String(s.nm || '').slice(0, 24), lv: s.lv, xp: s.xp, gold: s.gold } : null);
const COUNTS = ['pot', 'pot0', 'pot2', 'pot3', 'mpot', 'tp', 'ret', 'ticket', 'aticket', 'spot', 'spot0', 'bpot', 'anti'];
// 강화 주문서를 가진 개수 (장비의 강화 수치가 아니다)
COUNTS.push('enh', 'aenh', 'benh', 'baenh', 'jenh', 'bjenh', 'wsafe', 'asafe', 'jsafe');
// 가진 장비(가방, 입은 것, 창고) 가운데 강화 수치가 한도를 넘은 것
const overEnh = (s, max = LIMIT.enhMax) => {
  const inv = (s && s.inv) || {}, eq = inv.eq && typeof inv.eq === 'object' ? Object.values(inv.eq) : [];
  return [inv.bag, eq, s && s.store].flatMap(l => (Array.isArray(l) ? l : []))
    .filter(k => typeof k === 'string' && !k.includes(':') && Number(k.split('+')[1] || 0) > max);
};

const HP_GRACE = 10;       // 성장 씨앗이 만들어진 직후 이만큼(분)은 게임이 아직 못 받았을 수 있어 비교하지 않음
/* HP 성장(hpA) 검사: 새로 생기거나 바뀐 값만 본다. 예전부터 있던 값은 그대로 인정한다.
   hpF(이 규칙 이전에 이미 오른 레벨)가 없는 기록은 예전 빌드가 저장한 것이라 범위만 본다 */
function hpReasons(b, a, slot, seed, hadSave) {
  const A = Array.isArray(a.hpA) ? a.hpA : [], B = b && Array.isArray(b.hpA) ? b.hpA : [], P = Array.isArray(a.hpP) ? a.hpP : [];
  const lo = Math.min(...GROWTH.TABLES.map(t => Math.min(...Object.values(t).map(r => r[0])))), hi = Math.max(...GROWTH.TABLES.map(t => Math.max(...Object.values(t).map(r => r[1]))));
  const same = b && b.nm === a.nm, keep = same ? (b.hpF >= 1 ? b.hpF : num(b.lv)) : 1;
  // 전직하면 10레벨(또는 hpF) 뒤의 값은 새 직업 기준으로 다시 정해지므로, 바뀌지 않았어도 다시 본다
  const turned = same && b.cls === 'squire' && a.cls !== 'squire' ? Math.max(GROWTH.PICK_LV, keep) : Infinity;
  const fresh = A.map((v, i) => [v, i]).filter(([v, i]) => v !== B[i] || i + 2 > turned), r = [];
  if (fresh.some(([v]) => !(v >= lo && v <= hi))) r.push('hp-bad');
  if (!seed || !hadSave || !(a.hpF >= 1)) return r;
  if (a.hpF > keep) r.push('hp-keep');
  const fits = ([v, i]) => { const L = i + 2;
    return GROWTH.TABLES.some(T => v === GROWTH.roll(seed, slot, L, a.cls, a.clsLv, T) || (P.includes(L) && v === GROWTH.avg(L, a.cls, a.clsLv, T))); };
  if (!r.includes('hp-bad') && fresh.some(e => !fits(e))) r.push('hp-roll');
  return r;
}

/* before/after: 저장 JSON 문자열 (before는 없을 수 있음). mins: 두 저장 사이 서버 시간(분).
   grow: {seed, age} 계정의 성장 씨앗과 만든 뒤 지난 시간(분). 없으면 HP 성장은 범위만 본다.
   반환: 슬롯별 의심 항목 목록 [{slot, reasons:[...], before, after}] (없으면 빈 배열) */
function checkSave(beforeRaw, afterRaw, mins, grow) {
  const A = parseBox(afterRaw);
  if (!A) return [{ slot: -1, reasons: ['broken'], before: null, after: null }];
  const B = beforeRaw ? parseBox(beforeRaw) || [null, null, null] : [null, null, null];
  const m = Math.max(0, num(mins) || 0);
  const out = [];
  for (let k = 0; k < 3; k++) {
    const a = A[k], b = B[k], r = [];
    if (!a) continue;
    const lv = num(a.lv), bank = bankOf(a), gold = num(a.gold) + bank, was = b ? (num(b.gold) || 0) + (bankOf(b) || 0) : 0; // 가진 금화 + 맡긴 금화: 맡기고 꺼내는 것은 증가가 아니다
    // 말이 안 되는 값
    if (!(lv >= 1) || lv !== Math.floor(lv)) r.push('lv-bad');
    else if (lv > MAXLV + 1 && !(b && num(b.lv) >= lv)) r.push('lv-cap');
    else if (lv > NOW.lv && b && b.nm === a.nm && num(b.lv) < lv) r.push('lv-over');
    if ((a.gold != null && !(num(a.gold) >= 0)) || !(bank >= 0)) r.push('gold-bad');
    else if (gold > LIMIT.goldMax && !(b && was >= gold)) r.push('gold-cap');
    const had = overEnh(b);
    if (overEnh(a).some(k => !had.includes(k))) r.push('enh-cap');
    else if (b && b.nm === a.nm) { const had3 = overEnh(b, NOW.enh); if (overEnh(a, NOW.enh).some(k => !had3.includes(k))) r.push('enh-over'); }
    for (const f of COUNTS) if (a[f] != null && num(a[f]) > LIMIT.countMax && !(b && num(b[f]) >= num(a[f]))) { r.push('count-cap'); break; }
    // 창고에 맡긴 물약·주문서 (빌드 608): 'cons:종류:개수'
    const sc = s => (s && Array.isArray(s.store) ? s.store : []).filter(k => typeof k === 'string' && k.startsWith('cons:'));
    if (sc(a).some(k => !(Number(k.split(':')[2]) <= LIMIT.countMax) && !sc(b).includes(k)) && !r.includes('count-cap')) r.push('count-cap');
    // 너무 빠른 증가: 같은 캐릭터(이름이 같음)일 때만 비교. 전직하면 직업이 바뀌므로 직업은 보지 않는다
    const same = b && b.nm === a.nm;
    if (same && lv > LIMIT.lvLow) {
      const gain = progress(a) - progress(b);
      if (gain > LIMIT.lvFree + m * LIMIT.lvPerMin) r.push('lv-fast');
    }
    if (same) {
      const gg = gold - was;
      if (gg > LIMIT.goldFree + m * LIMIT.goldPerMin) r.push('gold-fast');
    } else if (beforeRaw && lv > LIMIT.newSlotLv) {
      // 서버에 기록이 있던 계정에 갑자기 높은 레벨 캐릭터가 생김 (저장 코드 가져오기일 수도 있어 표시만)
      r.push('new-high');
    }
    r.push(...hpReasons(b, a, k, grow && grow.age >= HP_GRACE ? grow.seed : null, !!beforeRaw));
    if (r.length) out.push({ slot: k, reasons: r, before: pick(b), after: pick(a) });
  }
  return out;
}
// 되돌릴지: 저장 코드 가져오기와 구별이 안 되는 new-high, 지금 한도만 넘은 것(*-over), HP 성장(hp-*)만 있으면 표시만 한다
const shouldRevert = hits => hits.some(h => h.reasons.some(x => x !== 'new-high' && !x.endsWith('-over') && !x.startsWith('hp-')));

module.exports = { checkSave, shouldRevert, parseBox, progress, xpNeed, LIMIT, MAXLV, NOW };
