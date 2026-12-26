/* 손맛 온라인 · 파티 회복 확인 규칙 (순수 함수, 서버와 시험에서 같이 씀) · B-238
   게임은 "누구에게 무슨 회복을 썼다"만 보내고, 권한·MP·대기시간·회복량은 여기서 정한다.
   회복량 식은 게임의 healAmt와 같고, 능력치 식은 duelstat.js가 게임에서 그대로 옮긴 것이다.
   HP와 다른 스킬에 쓴 MP는 게임만 알기 때문에, MP는 "가질 수 있는 최대치"로 센다. */
'use strict';
const stat = require('./duelstat');

const LIFE = 15000;      // 회복의 유효 시간
const KEEP = 16;         // 결과를 기억하는 최근 요청 수. 이보다 오래된 순번은 새 시전으로 받지 않는다
const MAX_PARTY = 4;     // 정식 오픈 기준. 명단 구조는 8명까지 그대로 쓸 수 있다
const INV_MS = 30000;    // 파티 신청 유효 시간
const SLACK = 350;       // 통신이 몰려 도착할 때 대기시간에서 봐주는 시간
const REACH = 9, AREA = 5, MOVE = 1.5; // 게임의 거리 + 위치가 늦게 오는 만큼
const SKILLS = {
  heal: { mp: 14, cd: 2000, can: s => s.learn.includes('sk:heal') },
  heal2: { mp: 42, cd: 9000, can: s => s.learn.includes('sk:heal2') },
  sanc: { mp: 40, cd: 20000, can: s => s.br === 'ml', zone: { R: 2.4, n: 10 } }
};

/* 저장된 캐릭터 → 회복에 쓰는 값만 (hstate에 함께 둔다) */
function sheet(f) {
  const A = stat({ lv: f.lv, cls: f.cls, clsLv: f.clsLv, hpA: f.hpA || [], learn: f.learn || [], spdMul: 1, buffs: [] }, { eq: f.eq || {} }, () => false);
  const mage = f.cls === 'mage', star = mage && f.learn.includes('sk:star');
  /* 자연 회복이 가장 빠른 경우: 마을에 서서 마나 물약을 마신 상태로 16초에 한 번 (게임의 regenTick, 별술사 WIS 18) */
  const tick = Math.ceil((3 + 1 + 7) * (1 + A.gearSum('mpr') / 100) * (star ? 1.5 : 1));
  return { cls: f.cls, lv: f.lv, staff: A.wKind() === 'staff', br: A.br() || '', learn: f.learn.filter(k => /^sk:(heal2?|star)$/.test(k)), star,
    sp: A.spellBonus(), mm: A.maxMp(), hp: A.maxHp(), tick, rate: tick / 16 + A.gearSum('mpf') + (mage && f.lv >= 20 ? 4 : 0) /* 마력 순환: 처치마다 4, 1초에 하나로 본다 */ };
}
const amount = (s, k, star, rnd) => {
  const sp = s.sp + (star && s.star ? 3 : 0), [a, b] = k === 'heal2' ? [60 + s.lv * 2 + sp * 2, 90 + s.lv * 3 + sp * 3] : [18 + Math.floor(s.lv * .8) + sp, 30 + s.lv + sp * 2];
  return a + Math.floor(rnd() * (b - a + 1));
};
const mpNow = (h, now) => Math.min(h.s.mm, h.mp + Math.max(0, now - h.mt) / 1000 * h.s.rate);

/* 캐릭터로 들어올 때. 나갔다 들어와서 MP나 대기시간을 되돌리지 못하게 앞의 상태를 이어받는다 */
function open(prev, o, now) {
  const s = o.s, saved = Math.max(0, Math.min(s.mm, +o.mp || 0)), same = prev && prev.slot === o.slot && prev.s.lv === s.lv && prev.s.cls === s.cls && prev.s.br === s.br;
  return { ses: o.ses, slot: o.slot, sn: 0, res: {}, s, sv: o.sv, mp: same ? Math.min(Math.min(s.mm, saved + s.tick), mpNow(Object.assign({}, prev, { s }), now)) : Math.min(s.mm, saved + s.tick), mt: now, cd: prev && prev.cd || {}, pid: prev && prev.pid || '' };
}
/* 능력치만 새로 읽음 (장비를 바꿨거나 레벨이 올랐을 때). 레벨 업과 전직은 게임에서 MP가 가득 찬다 */
function refresh(h, s, sv, now) { const up = s.lv > h.s.lv || s.br !== h.s.br || s.cls !== h.s.cls; return Object.assign({}, h, { mp: up ? s.mm : Math.min(s.mm, mpNow(h, now)), mt: now, s, sv }); }

const key = m => JSON.stringify([m.k, m.to || '', (m.near || []).slice().sort(), m.l | 0]);
/* 이미 처리한 요청인지: null이면 새 요청 */
function seen(h, m) {
  if (m.ses !== h.ses) return { ok: false, why: 'session' };
  const r = h.res[m.sn]; if (r) return r.q === key(m) ? Object.assign({ again: true }, r.r) : { ok: false, why: 'changed' };
  if (m.sn <= h.sn - KEEP || m.sn > h.sn + 1000) return { ok: false, why: 'old' };
  return null;
}
/* 한 번의 시전. pos = {uid: {x,y}|null}. 거절이면 {ok:false, why}이고 상태는 그대로다 */
function cast(h, party, uid, m, pos, now, rnd = Math.random) {
  const no = why => ({ ok: false, why }), K = Object.prototype.hasOwnProperty.call(SKILLS, m.k) ? SKILLS[m.k] : null; if (!K) return no('skill');
  const s = h.s; if (s.cls !== 'mage' || !s.staff || !K.can(s)) return no('skill');
  if (!h.pid || !party || !party.m[uid]) return no('party');
  const me = pos[uid]; if (!me) return no('place');
  if (now < (h.cd[m.k] || 0) - SLACK) return no('wait');
  const mp = mpNow(h, now); if (mp < K.mp) return no('mp');
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), to = {}; let zone = null;
  if (K.zone) { zone = { x: me.x, y: me.y, R: K.zone.R, c: K.zone.n, v: Math.round(s.hp * .03) }; for (const u in party.m) if (u !== uid) to[u] = zone.v; }
  else {
    const n = amount(s, m.k, m.star, rnd); let c = me;
    if (m.to && m.to !== uid) { if (!party.m[m.to]) return no('party'); c = pos[m.to]; if (!c) return no('place'); if (D(me, c) > REACH + MOVE) return no('far'); to[m.to] = n; }
    if (m.k === 'heal2') { for (const u of m.near || []) if (u !== uid && u !== m.to && party.m[u] && pos[u] && D(pos[u], c) < AREA + MOVE) to[u] = Math.round(n / 2); if (m.to && m.to !== uid && D(me, c) < AREA + MOVE) to[uid] = Math.round(n / 2); }
    if (!Object.keys(to).length) return no('place');
  }
  const id = `${h.ses}-${m.sn}`, r = { ok: true, id, to }; if (zone) r.zone = zone;
  const res = Object.assign({}, h.res, { [m.sn]: { q: key(m), r: Object.assign({}, r) } }), sn = Math.max(h.sn, m.sn); for (const k in res) if (+k <= sn - KEEP) delete res[k];
  /* 대기시간은 앞 시전의 끝에 이어 붙인다: 조금 일찍 온 요청을 봐줘도 계속 빨라지지는 않는다 */
  r.h = Object.assign({}, h, { sn, res, mp: mp - K.mp, mt: now, cd: Object.assign({}, h.cd, { [m.k]: Math.max(now, h.cd[m.k] || 0) + K.cd }) });
  return r;
}
/* 회복함에 쓸 내용. 자리 이름이 시전 ID로 정해져 다시 써도 하나다 */
const mail = (c, u) => { const o = { n: c.to[u], t: c.t, by: c.by, pid: c.pid, k: c.k }; if (c.zone) o.z = c.zone; return o; };

module.exports = { SKILLS, LIFE, KEEP, MAX_PARTY, INV_MS, sheet, amount, mpNow, open, refresh, seen, cast, mail };
