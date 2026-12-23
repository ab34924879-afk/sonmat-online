/* 손맛 온라인 · 결투장 1대1 결투 심판 (순수 함수, 서버와 시험에서 같이 씀) · B-062
   기기는 "이 기술로 때렸다"만 보내고, 거리·간격·MP·피해·승패는 모두 여기서 정한다.
   피해 식은 게임의 hit()과 같고(능력치 식은 duelstat.js가 게임에서 그대로 옮김) 마지막에 DMG를 곱한다. */
'use strict';
const stat = require('./duelstat');

const DMG = 0.5;                 // 결투 피해·회복은 사냥의 절반
const LEN = 180000;              // 최대 3분
const READY = 4500;              // 수락 → 시작 (3초 세기 + 전송 여유)
const ASK_MS = 27000;            // 신청 유효 시간 (화면에는 25초)
const GONE = 10000, STALE = 13000; // 접속 끊김 판정: 접속 정보가 사라짐 / 있지만 갱신이 멈춤 (게임은 5초마다 보냄)
const BAN_N = 3, BAN_MS = 600000;  // 하루 3번 끊기면 10분 신청 제한
/* 새 여명의 마을 결투장 (world/newtown.js). 바닥은 네 벽 안, 북쪽 문과 남쪽 계단은 x+y로 자른다. world/duel.js의 RING과 같아야 한다 */
const RING = { x: 317.9, y: 325.6, s: 6.5, d: 11.2, near: 12.1 };
const inRing = p => { const a = p.x - RING.x, b = p.y - RING.y; return Math.abs(a) <= RING.s && Math.abs(b) <= RING.s && Math.abs(a + b) <= RING.d; };
const nearRing = p => Math.hypot(p.x - RING.x, p.y - RING.y) <= RING.near;

/* m 배수, d 주문 주사위, cd 재사용(초), n 한 번 쓸 때 최대 명중 수, mp, r 거리(w 무기 사거리에 더함, 숫자만 있으면 그 값), w 무기, c 직업, L 배운 기술, stun/leech */
const HITS = {
  atk: { m: 1, wr: 0 },
  chop: { m: 1.25, cd: 3, mp: 3, wr: .6, notBow: 1, c: ['squire', 'knight', 'elf'] },
  multi: { m: .9, cd: 3, n: 3, mp: 10, wr: 0, w: 'bow', c: ['squire', 'knight', 'elf'] },
  fire: { m: 1, d: 'bolt', cd: .96, mp: 3, r: 7.6, c: ['mage'] },
  dash: { m: 1.6, cd: 5, mp: 4, r: 1.6, c: ['knight'] },
  whirl: { m: .9, cd: 7, mp: 6, r: 2, c: ['knight'], L: 'sk:whirl' },
  whirl2: { m: .7, cd: 7, r: 2, c: ['knight'], L: 'sk:whirl' },
  rain: { m: .6, cd: 6, n: 3, mp: 20, wr: 3.1, w: 'bow', c: ['elf'], L: 'sk:rain' },
  farrow: { m: .6, d: 'farrow', cd: 4, n: 3, mp: 18, r: 7.6, w: 'staff', c: ['mage'], L: 'sk:farrow' },
  thunder: { m: .7, d: 'thunder', cd: 6, n: 3, mp: 25, r: 9.8, w: 'staff', c: ['mage'], L: 'sk:thunder' },
  brain: { m: .42, d: 'brain', cd: 12, n: 8, mp: 45, r: 11, w: 'staff', c: ['mage'], L: 'sk:brain' },
  kl2: { m: 1, cd: 7, mp: 12, r: 1.9, j: 'kl', stun: 800 },
  kd1: { m: 1.4, cd: 5, mp: 14, r: 2.6, j: 'kd', leech: .2 },
  el1: { m: 1.5, cd: 6, mp: 22, wr: 2.5, w: 'bow', j: 'el' },
  ed1: { m: .6, cd: 9, mp: 24, wr: 3, j: 'ed', stun: 1200 },
  ed1b: { m: .3, cd: 9, n: 3, wr: 3.3, j: 'ed', after: 'ed1' },
  ml2: { m: 1, d: [22, 44], cd: 2.5, mp: 16, r: 7.6, w: 'staff', j: 'ml' },
  md1: { m: 1, d: [34, 68], cd: 11, mp: 50, r: 10.4, w: 'staff', j: 'md' }
};
const BUFFS = {
  dawn: { mp: 8, c: 'knight', L: 'sk:dawn' }, star: { mp: 20, c: 'mage', L: 'sk:star' },
  edge: { mp: 25, c: 'elf', L: 'sk:edge' }, sight: { mp: 20, c: 'elf', L: 'sk:sight' }, gale: { mp: 15, c: 'elf', L: 'sk:gale' },
  j2wall: { mp: 18, j: 'kl' }, j2pact: { mp: 20, j: 'kd' }, j2eye: { mp: 20, j: 'el' }, j2mist: { mp: 22, j: 'ed' }, j2void: { mp: 28, j: 'md' }
};
const HEALS = { heal: { mp: 14, cd: 2, L: 'sk:heal' }, heal2: { mp: 42, cd: 9, L: 'sk:heal2' } };

/* 저장된 캐릭터 → 결투에 쓰는 값만 */
function fighter(uid, slot, email) {
  const lv = Math.max(1, Math.min(50, slot.lv | 0)), eq = {}, inv = slot.inv && slot.inv.eq || {}, IT = stat({ lv, cls: 'squire', buffs: [], learn: [] }, { eq: {} }, () => false).ITEMS;
  for (const s in inv) if (typeof inv[s] == 'string' && Object.prototype.hasOwnProperty.call(IT, inv[s].split('+')[0])) eq[s] = inv[s];
  const cls = ['squire', 'knight', 'elf', 'mage'].includes(slot.cls) ? slot.cls : 'squire';
  const hpA = (Array.isArray(slot.hpA) ? slot.hpA : []).slice(0, lv - 1).map(v => Math.max(0, Math.min(15, +v || 0)));
  while (hpA.length < lv - 1) hpA.push(cls == 'mage' && hpA.length > 8 ? 7 : 10);
  return { u: uid, n: String(slot.nm || '모험가').slice(0, 24), lv, cls, clsLv: slot.clsLv | 0, hpA, eq,
    learn: (Array.isArray(slot.learn) ? slot.learn : []).filter(s => typeof s == 'string').slice(0, 60),
    op: email === 'peaceofage@sonmat-online.game' && slot.nm === '대충이' };
}
const S = (f, side) => stat({ lv: f.lv, cls: f.cls, clsLv: f.clsLv, hpA: f.hpA || [], learn: f.learn || [], spdMul: 1, buffs: Object.keys(side && side.bf || {}).map(kind => ({ kind, t: 1 })) }, { eq: f.eq || {} }, () => !!f.op);

function create(id, fa, fb, now) {
  const mk = f => { const s = S(f), hp = s.maxHp(); return { u: f.u, n: f.n, l: f.lv, c: f.cls, hp, mx: hp, mp: s.maxMp(), mm: s.maxMp(), mt: now, v: 0, vt: now }; };
  return { id, st: 'fight', t0: now + READY, end: now + READY + LEN, a: mk(fa), b: mk(fb) };
}
const live = (d, now) => !!(d && d.st == 'fight' && now < d.end + 20000);
const sideOf = (d, uid) => d.a.u === uid ? 'a' : d.b.u === uid ? 'b' : null;
const other = s => s == 'a' ? 'b' : 'a';
const finish = (d, w, why, now) => { d.st = 'done'; d.res = { w, why, t: now }; return d; };

/* 끊김, 밖으로 나감, 시간 끝. pos = {a:{x,y,t}|null, b:...} 접속 정보 그대로 */
function check(d, pos, now) {
  for (const s of ['a', 'b']) {
    const q = d[s], p = pos[s];
    if (p && p.t !== q.v) { if (q.off) { d.end += Math.max(0, now - q.off); q.off = null; } q.v = p.t; q.vt = now; }
    else if (!p && !q.off) q.off = now;
    if (p && q.off) { d.end += Math.max(0, now - q.off); q.off = null; }
    if (q.off && now - q.off >= GONE || p && now - q.vt >= STALE) { finish(d, '', 'cut', now); d.res.cut = s; return d; }
  }
  if (now < d.t0) return d;
  for (const s of ['a', 'b']) if (pos[s] && !inRing(pos[s])) return finish(d, other(s), 'out', now);
  if (now >= d.end) { const x = d.a.hp / d.a.mx, y = d.b.hp / d.b.mx; return finish(d, Math.abs(x - y) < .005 ? '' : x > y ? 'a' : 'b', 'time', now); }
  return d;
}
/* MP는 게임 화면의 자연 회복보다 넉넉하게 채운다 (모자라서 정상 공격이 거절되지 않게) */
const mpFill = (q, now) => { q.mp = Math.min(q.mm, q.mp + (now - q.mt) / 1000 * (1 + q.mm * .02)); q.mt = now; };
const sanc = (q, now) => { const c = q.sc; if (!c) return; const n = Math.min(10, Math.floor((now - c.t) / 1000)); if (n > c.n) { if (Math.hypot(q.px - c.x, q.py - c.y) < 2.4) q.hp = Math.min(q.mx, q.hp + Math.round(q.mx * .04 * DMG) * (n - c.n)); c.n = n; } if (n >= 10) q.sc = null; };
/* 간격 검사: 평균 간격을 지키면 전송이 조금 몰려도 통과, 계속 빠르면 거절 */
function pace(q, k, cd, n, now) {
  q.cd = q.cd || {}; const w = q.cd[k];
  if (w && w.n < n && now - w.t < 5000) { w.n++; return 2; }
  if (w && now < w.x - 350) return 0;
  q.cd[k] = { t: now, n: 1, x: Math.max(now, w ? w.x : 0) + cd * 950 }; return 1;
}
const event = (d, e, now) => { d.ev = Object.assign({ s: (d.ev ? d.ev.s : 0) + 1, t: now }, e); };

/* act: {a:'hit'|'buff'|'heal'|'sanc', k}. 거절이면 이유 문자열, 되면 null */
function act(d, s, fs, msg, pos, now, rnd = Math.random) {
  if (d.st != 'fight') return 'over'; if (now < d.t0 - 150) return 'wait';
  const me = d[s], q = d[other(s)], p = pos[s], o = pos[other(s)]; if (!p) return 'nopos';
  me.px = p.x; me.py = p.y; if (o) { q.px = o.x; q.py = o.y; }
  sanc(me, now); sanc(q, now); mpFill(me, now);
  if (me.stn && now < me.stn - 200) return 'stun';
  const f = fs[s], A = S(f, me), can = h => (!h.c || [].concat(h.c).includes(f.cls)) && (!h.L || (f.learn || []).includes(h.L)) && (!h.j || A.br() === h.j) && (!h.w || A.wKind() == h.w) && !(h.notBow && A.wKind() == 'bow');
  const own = (o, k) => typeof k == 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null;
  if (msg.a == 'buff') {
    const b = own(BUFFS, msg.k); if (!b || !can(b)) return 'skill'; if (me.mp < b.mp) return 'mp';
    me.mp -= b.mp; (me.bf = me.bf || {})[msg.k] = 1; event(d, { by: s, k: msg.k, y: 'buff' }, now); return null;
  }
  if (msg.a == 'heal') {
    const h = own(HEALS, msg.k); if (!h || f.cls != 'mage' || A.wKind() != 'staff' || !(f.learn || []).includes(h.L)) return 'skill'; if (me.mp < h.mp) return 'mp';
    if (!pace(me, msg.k, h.cd, 1, now)) return 'fast'; me.mp -= h.mp;
    const sp = A.spellBonus(), [x, y] = msg.k == 'heal2' ? [60 + f.lv * 2 + sp * 2, 90 + f.lv * 3 + sp * 3] : [18 + Math.floor(f.lv * .8) + sp, 30 + f.lv + sp * 2];
    const v = Math.min(me.mx - me.hp, Math.round((x + Math.floor(rnd() * (y - x + 1))) * DMG)); me.hp += v; event(d, { by: s, k: msg.k, y: 'heal', d: v }, now); return null;
  }
  if (msg.a == 'sanc') {
    if (A.br() !== 'ml' || A.wKind() != 'staff') return 'skill'; if (me.mp < 40) return 'mp'; if (!pace(me, 'ml1', 20, 1, now)) return 'fast';
    me.mp -= 40; me.sc = { t: now, x: p.x, y: p.y, n: 0 }; event(d, { by: s, k: 'ml1', y: 'sanc' }, now); return null;
  }
  const h = own(HITS, msg.k); if (msg.a != 'hit' || !h || !can(h)) return 'skill'; if (!o || q.off) return 'away';
  const cast = me.cd && me.cd[msg.k], more = cast && cast.n < (h.n || 1) && now - cast.t < 5000;
  if (h.after && !(me.cd && me.cd[h.after] && now - me.cd[h.after].t < 4500)) return 'skill';
  // 위치는 조금 늦게 오므로 두 사람이 움직인 만큼(1.5칸) 넉넉하게
  const reach = (h.r != null ? h.r : (A.wKind() == 'bow' ? A.rangeP() : 1.5) + h.wr) + 1.5;
  if (Math.hypot(p.x - o.x, p.y - o.y) > reach) return 'far';
  if (!more && h.mp && me.mp < h.mp) return 'mp';
  const go = pace(me, msg.k, h.cd || A.atkCdP(), h.n || 1, now); if (!go) return 'fast';
  if (go == 1 && h.mp) me.mp -= h.mp;
  const T = S(fs[other(s)], q), def = T.defP(), dice = h.d ? (Array.isArray(h.d) ? h.d : A.SPDICE[h.d]) : A.wDice();
  if (!(h.d && f.cls == 'mage') && rnd() > A.hitChance({ t: { lv: q.l, def } })) { event(d, { by: s, k: msg.k, y: 'hit', m: 1, d: 0 }, now); return null; }
  let v = Math.round((dice[0] + Math.floor(rnd() * (dice[1] - dice[0] + 1)) + (h.d ? A.spellBonus() : A.atkBonus())) * h.m * (h.d ? 1 - T.mrCut(T.mrP()) : 1)) - (h.d ? 0 : Math.round(def / 5));
  const crit = rnd() < A.CL().crit; if (crit) v = Math.round(v * 1.5); v = Math.max(1, v);
  const e = A.enhK((f.eq || {}).w), pk = A.procKind(); let pr = null; if (pk && rnd() < A.procChance(e)) { v += Math.max(1, Math.round(v * (.5 + (e - 6) * .08))); pr = pk; }
  let g = 1; const bf = q.bf || {}; if (bf.j2wall) g *= .8; if (bf.j2mist) g *= .85; if (q.sc && Math.hypot(q.px - q.sc.x, q.py - q.sc.y) < 2.4) g *= .75;
  v = Math.max(1, Math.round(v * g * DMG));
  if (bf.j2void && q.mp > 0) { mpFill(q, now); const take = Math.min(Math.floor(v * .5), Math.floor(q.mp)); q.mp -= take; q.vd = (q.vd || 0) + take; v = Math.max(1, v - take); }
  q.hp = Math.max(0, q.hp - v); if (h.leech) me.hp = Math.min(me.mx, me.hp + Math.max(1, Math.round(v * h.leech)));
  if (h.stun && go == 1) q.stn = now + h.stun;
  const ev = { by: s, k: msg.k, y: 'hit', d: v }; if (crit) ev.c = 1; if (pr) ev.p = pr; event(d, ev, now);
  if (q.hp <= 0) finish(d, s, 'hp', now);
  return null;
}
/* 끊김 횟수: 한국 날짜로 센다 */
const dayKR = now => new Date(now + 9 * 3600000).toISOString().slice(0, 10);
function cutCount(x, now) { const day = dayKR(now), n = (x && x.d === day ? x.n : 0) + 1; return n >= BAN_N ? { d: day, n: 0, until: now + BAN_MS } : { d: day, n, until: x && x.until || 0 }; }

module.exports = { create, check, act, live, sideOf, other, fighter, cutCount, inRing, nearRing, RING, HITS, BUFFS, READY, LEN, ASK_MS, GONE, STALE, BAN_MS };
