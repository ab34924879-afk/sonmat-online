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
const BURST = 20;         // 광역 스킬로 여러 마리를 한꺼번에 잡아 마력 순환이 몰릴 때 봐주는 MP. 나중 회복에서 갚으므로 길게 보면 늘지 않는다
const REVIVE_MS = 60000; // 부활로 MP를 채워 주는 최소 간격
const RATE = 4;          // 계정마다 1초에 받는 요청 수 (모든 인스턴스가 함께 센다)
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

/* 부활: 게임이 MP를 최대치의 1/3로 맞춘다. 서버는 부활을 볼 수 없으므로, 1분에 한 번까지 그만큼은 있을 수 있다고 본다 */
const revive = (h, now) => h.s.lv < 10 /* 10레벨 전에는 부활해도 MP가 늘지 않는다 */ || now - (h.rv || -1e15) < REVIVE_MS ? h : Object.assign({}, h, { mp: Math.max(mpNow(h, now), Math.ceil(h.s.mm / 3)), mt: now, rv: now });
const alike = (a, b) => a.lv === b.lv && a.cls === b.cls && a.br === b.br;
/* 캐릭터로 들어올 때. 나갔다 들어오거나 다른 칸에 다녀와서 MP, 대기시간, 부활 간격을 되돌리지 못하게 앞의 상태를 이어받는다.
   칸마다 마지막 MP를 old에 남긴다 */
/* MP 장부. 확정한 시전마다 [세션 순서, 순번, 캐릭터 칸, 쓴 MP]. 게임은 저장 기록에 "여기까지의 시전은 이 MP에 들어 있다"는 자리표(hc: [세션 순서, 순번])를 MP와 함께 적는다.
   시전하고 저장이 서버에 가기 전에 꺼진 뒤 다른 기기로 들어오면, 자리표보다 뒤에 있는 시전의 MP를 그때 뺀다(게임이 open의 답을 보고). 서버에 있는 저장의 자리표까지는 장부에서 지운다 */
const after = (e, c) => e[0] > c[0] || e[0] === c[0] && e[1] > c[1], mark = c => Array.isArray(c) && Number.isInteger(c[0]) && Number.isInteger(c[1]) ? [c[0], c[1]] : [0, 0];
/* led는 Firestore가 배열 안의 배열을 받지 않아 '순서,순번,칸,MP' 글자로 둔다 */
const rows = h => (h && h.led || []).map(x => x.split(',').map(Number)), prune = (h, slot, c) => rows(h).filter(e => e[2] !== slot || after(e, mark(c))).map(e => e.join(','));
const owed = (h, slot, c) => rows(h).filter(e => e[2] === slot && after(e, mark(c))).map(e => ({ no: e[0], sn: e[1], mp: e[3] }));
function open(prev, o, now) {
  const s = o.s, saved = Math.min(s.mm, Math.max(0, Math.min(s.mm, +o.mp || 0)) + s.tick), old = Object.assign({}, prev && prev.old);
  if (prev) old[prev.slot] = { mp: prev.mp, mt: prev.mt, s: { lv: prev.s.lv, cls: prev.s.cls, br: prev.s.br }, rv: prev.rv || 0 };
  const q = old[o.slot], same = q && alike(q.s, s); delete old[o.slot];
  const h = { ses: o.ses, no: (prev && prev.no || 0) + 1, slot: o.slot, sn: 0, res: {}, s, sv: o.sv, mp: same ? Math.min(saved, mpNow({ mp: q.mp, mt: q.mt, s }, now)) : saved, mt: now, rv: q && q.rv || 0, cd: prev && prev.cd || {}, pid: prev && prev.pid || '', rt: prev && prev.rt || [0, 0], old, led: prune(prev, o.slot, o.hc),
    /* 같은 기기의 같은 캐릭터가 이어서 들어온 것이면 앞 세션부터 이어진 시각, 아니면 지금. 그보다 먼저 확정된 회복 가운데 아무도 받지 않은 것은 이 기기가 받지 않는다: 앞 기기가 버렸는지 알 수 없다 */
    dv: o.dv || '', from: prev && o.dv && prev.dv === o.dv && prev.slot === o.slot ? prev.from || now : now };
  return o.dead ? revive(h, now) : h;
}
/* 능력치만 새로 읽음 (장비를 바꿨거나 레벨이 올랐을 때). 레벨 업과 전직은 게임에서 MP가 가득 찬다 */
function refresh(h, s, sv, now) { const up = s.lv > h.s.lv || s.br !== h.s.br || s.cls !== h.s.cls; return Object.assign({}, h, { mp: up ? s.mm : Math.min(s.mm, mpNow(h, now)), mt: now, s, sv }); }
/* 초당 횟수. 넘으면 null */
function tally(h, now) { const sec = Math.floor(now / 1000), rt = h.rt || [0, 0]; return rt[0] === sec ? rt[1] >= RATE ? null : [sec, rt[1] + 1] : [sec, 1]; }

const key = m => JSON.stringify([m.k, m.to || '', (m.near || []).slice().sort(), m.l | 0]);
/* 한 시전 ID(세션-순번)의 답은 확정 성공이든 확정 거절이든 하나로 정해지고 바뀌지 않는다. 'rate'와 'later'만 미확정이라 다시 물어야 한다.
   이미 정해진 답을 돌려준다. null이면 아직 정하지 않은 새 요청. c: casts에 남은 원본 (세션이 바뀌었거나 최근 목록에서 빠진 순번일 때만 읽어 넘긴다) */
const again = (q, m, r) => q === key(m) ? Object.assign({ again: true }, r) : { ok: false, why: 'changed' };
const recent = (h, m) => m.ses === h.ses && (!!h.res[m.sn] || m.sn > h.sn - KEEP);
function seen(h, m, c) {
  const r = m.ses === h.ses && h.res[m.sn]; if (r) return again(r.q, m, r.r);
  if (c) return again(c.q, m, answer(c));
  if (m.ses !== h.ses) return { ok: false, why: 'session' };
  if (m.sn <= h.sn - KEEP || m.sn > h.sn + 1000) return { ok: false, why: 'old' };
  return null;
}
/* 답을 기억한다. 거절도 남겨야 늦게 도착한 같은 요청이 나중에 확정되지 않는다 (게임은 거절을 받고 MP를 이미 돌려줬다) */
function settle(h, m, r, pv) { const sn = Math.max(h.sn, m.sn), res = Object.assign({}, h.res, { [m.sn]: pv ? { q: key(m), r, pv } : { q: key(m), r } }); for (const k in res) if (+k <= sn - KEEP) delete res[k]; return { sn, res }; }
/* 임시 시전 가운데 끝을 아직 모를 수 있는 것 (새 세션을 열기 전에 끝을 확인한다) */
const pend = (h, now) => h ? Object.keys(h.res).filter(k => h.res[k].pv && h.res[k].r.ok && now - h.res[k].pv < 600000).map(k => h.res[k].r.id) : [];
/* 임시 시전이 전달하는 순간에 거절됨: 쓴 MP, 대기시간, 장부를 시전 전으로 되돌리고 답을 거절로 바꾼다. c: casts 원본. 원본의 st가 new일 때 같은 트랜잭션에서 한 번만 부른다 */
function undo(h, c, why, now) {
  const o = { led: (h.led || []).filter(x => !x.startsWith(`${c.no},${c.sn},${c.sl},`)) }, r = c.ses === h.ses && h.res[c.sn];
  if (r) o.res = Object.assign({}, h.res, { [c.sn]: { q: r.q, r: { ok: false, why } } });
  if (h.slot === c.sl && h.mp === c.was[2] && h.mt === c.t) { o.mp = c.was[0]; o.mt = c.was[1]; } /* 그 뒤로 아무 일도 없었으면 시전 전과 글자까지 같게 */
  else if (h.slot === c.sl) { o.mp = Math.min(h.s.mm, mpNow(h, now) + c.mp); o.mt = now; } else if (h.old && h.old[c.sl]) o.old = Object.assign({}, h.old, { [c.sl]: Object.assign({}, h.old[c.sl], { mp: h.old[c.sl].mp + c.mp }) });
  if (h.cd[c.k] === c.cd[1]) o.cd = Object.assign({}, h.cd, { [c.k]: c.cd[0] });
  return o;
}
/* 확정하고 전달까지 했지만 상대가 끝내 받지 않은 회복의 MP를 되돌린다. 시전은 확정으로 남는다(장부 led도 그대로): 게임에는 회복함의 b/{시전 ID}로 따로 돌려준다. casts의 st를 sent에서 back으로 바꾸는 트랜잭션에서 한 번만 부른다 */
function repay(h, c, now) { return h.slot === c.sl ? { mp: Math.min(h.s.mm, mpNow(h, now) + c.mp), mt: now } : h.old && h.old[c.sl] ? { old: Object.assign({}, h.old, { [c.sl]: Object.assign({}, h.old[c.sl], { mp: h.old[c.sl].mp + c.mp }) }) } : null; }
const answer = c => { if (c.st === 'no') return { ok: false, why: c.why }; const r = { ok: true, id: c.id, to: c.to, v: c.v, l: c.l }; if (c.zone) r.zone = c.zone; return r; };
/* 한 번의 시전. pos = {uid: {x,y}|null}. 거절이면 {ok:false, why}이고 상태는 그대로다.
   pos가 null이면 위치를 여기서 보지 않는다: 회복함에 쓰는 바로 그 순간에 데이터베이스 규칙이 두 사람의 위치를 확인한다 (한 사람에게 쓰는 새벽빛 치유). 그때까지 이 시전은 임시(pv)다 */
function cast(h, party, uid, m, pos, now, rnd = Math.random) {
  const no = why => ({ ok: false, why }), K = Object.prototype.hasOwnProperty.call(SKILLS, m.k) ? SKILLS[m.k] : null; if (!K) return no('skill');
  const s = h.s; if (s.cls !== 'mage' || !s.staff || !K.can(s)) return no('skill');
  if (!h.pid || !party || !party.m[uid]) return no('party');
  const me = pos && pos[uid]; if (pos && !me) return no('place');
  if (now < (h.cd[m.k] || 0) - SLACK) return no('wait');
  const mp = mpNow(h, now); if (mp + BURST < K.mp) return no('mp');
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), to = {}; let zone = null;
  if (K.zone) { zone = { x: me.x, y: me.y, R: K.zone.R, c: K.zone.n, v: Math.round(s.hp * .03) }; for (const u in party.m) if (u !== uid) to[u] = zone.v; }
  else {
    const n = amount(s, m.k, m.star, rnd); let c = me;
    if (m.to && m.to !== uid) { if (!party.m[m.to]) return no('party'); if (pos) { c = pos[m.to]; if (!c) return no('place'); if (D(me, c) > REACH + MOVE) return no('far'); } to[m.to] = n; }
    if (m.k === 'heal2') { for (const u of m.near || []) if (u !== uid && u !== m.to && party.m[u] && pos[u] && D(pos[u], c) < AREA + MOVE) to[u] = Math.round(n / 2); if (m.to && m.to !== uid && D(me, c) < AREA + MOVE) to[uid] = Math.round(n / 2); }
    if (!Object.keys(to).length) return no('place');
  }
  const id = `${h.ses}-${m.sn}`, r = answer({ id, to, v: party.v, l: m.l, zone });
  /* 대기시간은 앞 시전의 끝에 이어 붙인다: 조금 일찍 온 요청을 봐줘도 계속 빨라지지는 않는다 */
  r.h = Object.assign({}, h, settle(h, m, Object.assign({}, r), pos ? 0 : now), { led: m.ak ? [...prune(h, h.slot, m.ak), [h.no || 0, m.sn, h.slot, K.mp].join(',')].slice(-2000) /* 저장이 1시간 넘게 서버에 못 가도 남는 길이 */ : h.led || [] /* 자리표를 모르는 앞 판의 게임 */, mp: mp - K.mp, mt: now, cd: Object.assign({}, h.cd, { [m.k]: Math.max(now, h.cd[m.k] || 0) + K.cd }) });
  return r;
}
/* 회복함에 쓸 내용. 자리 이름이 시전 ID로 정해져 다시 써도 하나다. 보호 구역은 받는 게임이 "시전 ID#회차"를 회차마다의 고유 ID로 쓴다.
   srv, l: 서버가 확정한 서버와 층. 받는 게임은 지금 그 층에 있을 때만 받는다 (좌표는 층마다 겹친다) */
const mail = (c, u) => { const o = { n: c.to[u], t: c.t, by: c.by, pid: c.pid, k: c.k, srv: c.srv, l: c.l }; if (c.zone) o.z = c.zone; if (c.pv) o.f = 'L' + c.l; /* 규칙이 두 사람의 위치를 찾을 층 */ if (c.pv && c.p) { o.x = c.p[0]; o.y = c.p[1]; o.pt = c.pt; if (c.ps) o.ps = c.ps; } /* 누른 순간 시전자의 자리와 시각 */ return o; };

module.exports = { REACH: REACH + MOVE, pend, undo, repay, owed, pruned: prune, SKILLS, BURST, RATE, revive, tally, LIFE, KEEP, MAX_PARTY, INV_MS, sheet, amount, mpNow, open, refresh, key, recent, seen, settle, cast, mail };
