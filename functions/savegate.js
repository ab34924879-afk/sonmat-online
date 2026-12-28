/* 손맛 온라인 · 저장을 받기 전에 서버가 하는 검사 (순수 함수. 시험 단계라 index.js 에 올리지 않았다)
   지금 정식: 게임이 저장 문서에 직접 쓰고, 서버는 쓰인 뒤에 훑어 의심 기록만 남긴다. 그래서 고친 게임이 만든 직업, 장비, 금화도 일단 저장된다.
   여기: 저장은 서버 함수만 쓰고(savecall.js), 함수가 앞의 저장과 견주어 말이 안 되면 쓰지 않는다.
   견주는 것
     고유 번호: 캐릭터의 번호는 바뀌거나 사라지지 않는다. 지운 캐릭터의 번호를 이용자가 되살릴 수 없다(운영자의 복구만). 두 칸이 같은 번호일 수 없다
     신원: 이름과 성별은 바뀌지 않는다. 직업은 견습에서 한 번만, 10레벨부터, 되돌릴 수 없다
     레벨과 경험치, 금화, 장비, 강화: 늘어난 만큼을 "사람이 낼 수 있는 가장 빠른 속도"의 허용량(양동이)에서 뺀다. 앞 저장과의 차이만 보면 자주 저장해서 조금씩 올릴 수 있으므로 양동이를 서버 문서에 두고 이어서 쓴다
   한계: 사냥은 각자의 기기에서 셈하므로, 가장 빠른 속도 안에서 조금씩 부풀린 것과 그 속도로 얻을 수 있는 장비를 흉내 낸 것은 여기서 알 수 없다. 그것은 전투와 드롭을 서버가 정할 때 막힌다
   등록부 문서 saveregs/{uid} = { c:{ cn:{nm, g, slot, at, xp, au, it, en, gone?} } }  xp 처치, au 금화, it 장비, en 강화 허용량 */
'use strict';
const PACE = require('./savepace'), ITEMS = require('./duelstat')({ hpA: [], lv: 1, cls: 'knight' }, { eq: {}, bag: [] }, false).ITEMS, CN = /^[0-9a-f]{32}$/;
const KPM = 25;                       // 1분 처치 수의 위쪽 한계. 자동 시험의 가장 빠른 값(시간당 556마리)의 약 세 배
const CAP = 12 * 60;                  // 접속하지 않은 동안 쌓이는 허용량은 12시간치까지 (끊긴 채 오래 사냥하고 한꺼번에 올리는 경우)
const FREE = { xp: 200, au: 3000, it: 12, en: 6 }, IPM = .5, EPM = .3;   // 처음 허용량, 1분마다 장비 0.5개와 강화 0.3번
const CLASSES = ['knight', 'elf', 'mage'], GIFT = { elf: 'bw_hunt', mage: 'st_oak' };
const n = v => typeof v == 'number' && isFinite(v) ? v : 0, base = k => String(k).split('+')[0], plus = k => Math.floor(+String(k).split('+')[1]) || 0;
function slots(raw) { let o; try { o = JSON.parse(raw); } catch (e) { return null; } if (!o || typeof o != 'object') return null; const A = Array.isArray(o.slots) ? o.slots : [o.lv ? o : null]; return [0, 1, 2].map(i => A[i] && A[i].lv ? A[i] : null); }
const store = s => (Array.isArray(s.store) ? s.store : []).filter(k => typeof k == 'string'), bank = s => { const x = store(s).find(k => k.startsWith('gold:')); return x ? n(+x.slice(5)) : 0; };
const gear = s => [...(s.inv && Array.isArray(s.inv.bag) ? s.inv.bag : []), ...Object.values(s.inv && s.inv.eq || {}), ...store(s).filter(k => !k.includes(':'))].filter(k => typeof k == 'string' && k);
const count = L => { const m = new Map(); for (const k of L) { const b = base(k), x = m.get(b) || { n: 0, e: 0 }; x.n++; x.e += plus(k); m.set(b, x); } return m; };
/* 1레벨부터 센 "필요 처치 수"의 합. 레벨과 채운 비율을 하나의 수로 만든다 */
function kills(s, pack) { const K = pack ? PACE.PACK : PACE.FORMAL, N = pack ? PACE.NEED_PACK : PACE.NEED_FORMAL, L = Math.min(39, Math.floor(n(s.lv))); let t = 0; for (let i = 1; i < L; i++) t += K[i - 1]; return t + Math.max(0, Math.min(1, n(s.xp) / N[L - 1])) * K[L - 1]; }
const fill = (r, lv, now) => { const m = Math.max(0, Math.min(CAP, (now - r.at) / 6e4)), g = PACE.GOLD[Math.min(39, Math.max(1, lv)) - 1]; r.xp = Math.min(FREE.xp + CAP * KPM, r.xp + m * KPM); r.au = Math.min(FREE.au + CAP * g * 8, r.au + m * g * 8); r.it = Math.min(FREE.it + CAP * IPM, r.it + m * IPM); r.en = Math.min(FREE.en + CAP * EPM, r.en + m * EPM); r.at = now; };
const enrol = (s, slot, now) => ({ nm: String(s.nm || ''), g: s.gender || 'm', slot, at: now, ...FREE });
/* before, after: 저장 글자. reg: 등록부(없으면 null). now: 서버 시각. o.pack: 견습 패키지의 성장표를 쓰는가. o.since: 앞 저장이 서버에 쓰인 시각(등록부가 없던 캐릭터는 그때부터 허용량이 쌓인 것으로 본다)
   반환 { ok, why:[까닭], reg } 거절이면 reg 는 쓰지 않는다 */
function judge(before, after, reg, now, o = {}) {
  const A = slots(after), B = before ? slots(before) : [null, null, null], R = { c: JSON.parse(JSON.stringify(reg && reg.c || {})) }, why = [], bad = (i, w) => why.push(`${i + 1}:${w}`);
  if (!A || !A.some(Boolean) && JSON.stringify(A) !== '[null,null,null]') return { ok: false, why: ['broken'] }; if (!B) return { ok: true, why: [], reg: { c: Object.fromEntries(A.flatMap((s, i) => s && s.cn ? [[s.cn, enrol(s, i, now)]] : [])) } };
  // 처음 보는 계정: 지금 저장에 있는 캐릭터를 그대로 인정하고 등록한다 (기존 캐릭터는 건드리지 않는다)
  B.forEach((b, i) => { if (b && CN.test(b.cn) && !R.c[b.cn]) R.c[b.cn] = enrol(b, i, Math.min(now, o.since || now)); });
  const seen = new Set();
  A.forEach((a, i) => {
    if (!a) return; if (a.cn != null && !CN.test(a.cn)) return bad(i, 'cn-bad'); if (a.cn) { if (seen.has(a.cn)) return bad(i, 'cn-dup'); seen.add(a.cn); }
    const lv = a.lv, gold = n(a.gold) + bank(a); if (!Number.isInteger(lv) || lv < 1) return bad(i, 'lv-bad'); if (!(n(a.gold) >= 0) || a.gold != null && typeof a.gold != 'number') return bad(i, 'gold-bad');
    // 이 캐릭터의 앞 모습: 번호로 찾는다. 번호가 없던 저장은 같은 칸의 같은 이름(이번에 번호를 받는 때 한 번뿐)
    let b = a.cn ? B.find(x => x && x.cn === a.cn) : null; if (!b && B[i] && !B[i].cn && B[i].nm === a.nm) b = B[i];
    if (!b && !a.cn && B[i] && B[i].cn && B[i].nm === a.nm) return bad(i, 'cn-lost');
    if (!b && a.cn && B[i] && B[i].cn && B[i].nm === a.nm && a.lv >= B[i].lv && a.lv > 1) return bad(i, 'cn-change');
    if (!b && a.cn && R.c[a.cn]) return bad(i, 'cn-back');   // 지운 캐릭터가 이용자의 저장으로 돌아옴
    const born = !b; if (born) { b = { lv: 1, xp: 0, gold: 0, cls: 'squire', nm: a.nm, gender: a.gender, inv: { bag: [], eq: {} } }; if (a.cls && a.cls !== 'squire' && lv < 10) bad(i, 'cls-new'); }
    const r = a.cn ? R.c[a.cn] || (R.c[a.cn] = enrol(a, i, born ? now : Math.min(now, o.since || now))) : enrol(a, i, born ? now : Math.min(now, o.since || now)); if (a.cn) r.slot = i; fill(r, n(b.lv), now);
    if (String(a.nm || '') !== String(b.nm || '')) bad(i, 'name'); if ((a.gender || 'm') !== (b.gender || 'm')) bad(i, 'gender');
    const c0 = b.cls || 'squire', c1 = a.cls || 'squire', turn = c0 === 'squire' && c1 !== 'squire'; if (c0 !== c1 && !turn) bad(i, 'cls-back'); if (turn && (!CLASSES.includes(c1) || lv < 10)) bad(i, 'cls-low');
    if (lv < b.lv) bad(i, 'lv-down');
    if (lv >= 40 && lv > b.lv) bad(i, 'lv-cap');
    const dk = kills(a, o.pack) - kills(b, o.pack); if (dk > 0) { if (dk > r.xp) bad(i, 'lv-fast'); else r.xp -= dk; }
    // 장비: 종류마다 늘어난 수와 강화 합
    const g0 = count(gear(b)), g1 = count(gear(a)); let more = 0, up = 0, sold = 0, cost = 0; if (turn && GIFT[c1]) { const x = g0.get(GIFT[c1]) || { n: 0, e: 0 }; g0.set(GIFT[c1], { n: x.n + 1, e: x.e }); }
    for (const [k, x] of g1) { const w = g0.get(k) || { n: 0, e: 0 }, d = x.n - w.n; if (d > 0 || x.e > w.e) { if (!Object.hasOwn(ITEMS, k)) { if (d > 0) bad(i, 'gear-odd'); continue; } } if (d > 0) { more += born && d <= 1 ? 0 : d; cost += (ITEMS[k].price || 0) * d; } if (x.e > w.e) up += x.e - w.e; }
    for (const [k, w] of g0) { const x = g1.get(k) || { n: 0 }, d = w.n - x.n; if (d > 0 && ITEMS[k]) sold += ((ITEMS[k].price || 0) * .4 + 25 * Math.ceil(w.e / w.n)) * d; }
    // 상점에서 산 것: 쓴 금화로 살 수 있는 만큼은 장비 허용량에서 빼지 않는다
    const spent = Math.max(0, n(b.gold) + bank(b) + sold - gold), bought = cost > 0 ? Math.min(more, Math.floor(more * Math.min(1, spent / cost))) : 0; more -= bought;
    if (more > r.it) bad(i, 'gear-fast'); else r.it -= more; if (up > r.en) bad(i, 'enh-fast'); else r.en -= up;
    const dg = gold - n(b.gold) - bank(b) - sold; if (dg > 0) { if (dg > r.au) bad(i, 'gold-fast'); else r.au -= dg; }
  });
  // 저장에서 사라진 캐릭터: 지운 것으로 적어 둔다. 번호는 다시 쓰지 못한다
  for (const c in R.c) if (seen.has(c)) delete R.c[c].gone; else if (!R.c[c].gone) R.c[c].gone = now;
  for (const c in R.c) for (const k of ['xp', 'au', 'it', 'en']) R.c[c][k] = Math.round(R.c[c][k] * 100) / 100;
  return { ok: !why.length, why, reg: R };
}
module.exports = { judge, slots, gear, kills, KPM, CAP, FREE };
