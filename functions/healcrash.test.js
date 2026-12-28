/* node healcrash.test.js : 파티 회복 시전의 MP가 어느 순간에 게임이 꺼져도 정확히 한 번만 움직이는지 (B-238 7차).
   index.html의 CLOUD, NET(HB), save, doHeal과 저장을 읽는 줄을 그대로 꺼내 돌린다. 기기 저장(setItem, removeItem)과 통신(보내는 순간, 서버가 처리한 순간, 답이 온 순간)마다
   번호를 붙이고, 그 번호 하나하나의 앞과 뒤에서 게임을 끈 다음 다시 열어 결과를 본다. 서버 쪽 함수는 답 규칙만 같은 흉내다(진짜 함수는 firebase/heal.test.mjs가 시험) */
const fs = require('fs'), vm = require('vm'), path = require('path');
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; if (!c || process.env.V) console.log(c ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); return c; };
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '../index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a); return html.slice(i, j); };
const load = cut('P.hq=Array.isArray(s.hq)', ':[];') + ':[];';
const code = ["const BANKK='gold:';const isBank=x=>typeof x=='string'&&x.startsWith(BANKK);", cut('function readBox(', '\n/* '), cut('function writeBox(', '\n'), cut('const CLOUD=(()=>{', '\nif(CLOUD.S&&'),
  'var LOADS=s=>{' + load + '};{const s=readBox().slots[SLOT];if(s)LOADS(s)}', cut('const NET=(()=>{', '/* party popups'), cut('function save(){', '\n'), cut('function doHeal(', '\n/* ')].join('\n') + '\n;globalThis.api={CLOUD,NET,readBox,writeBox,save,doHeal};';
const key = 'save:qa', baseKey = 'af-cbase:qa', clone = x => JSON.parse(JSON.stringify(x)), turn = () => new Promise(setImmediate);
let clock = 1.8e12; class FD extends Date { constructor(...a) { a.length ? super(...a) : super(clock); } static now() { return clock; } }
const res = (status, j) => ({ ok: status < 300, status, json: async () => clone(j === undefined ? null : j) });

/* 저장 서버와 회복 함수. mode: 회복 함수가 새 시전을 어떻게 다루는지 */
function world(mode) {
  const w = { raw: null, ut: null, seq: 0, casts: {}, done: {}, recv: 0, ses: '', no: 0, mode, asks: 0, mail: {}, deleted: [], at: 0, now: () => clock };
  w.heal = m => { const id = m.ses + '-' + m.sn, end = r => (w.done[id] = r);
    if (m.a === 'open') { w.ses = 's' + ++w.no; return { ok: true, ses: w.ses, no: w.no, pid: 'good', mp: 100 }; } if (m.a === 'refresh') return { ok: true };
    if (m.a === 'ask') { w.asks++; return w.done[id] || end({ ok: false, why: 'void' }); }
    if (w.done[id]) return Object.assign({ again: 1 }, w.done[id]); if (m.ses !== w.ses) return end({ ok: false, why: 'session' });
    if (w.mode === 'refuse') return end({ ok: false, why: 'far' });
    if (w.at && w.now() - w.at < 1650) return end({ ok: false, why: 'wait' }); w.at = w.now(); w.recv++; const r = { ok: true, id, to: { b: 47 } }; if (m.pid !== 'good') r.pid = 'good'; return end(r); };
  w.fetch = (url, o = {}) => {
    if (url.includes('cloudfunctions')) return res(200, { result: w.heal(JSON.parse(o.body).data) });
    if (url.startsWith('https://t-default')) { if (o.method === 'DELETE') w.deleted.push(decodeURIComponent(url.split('?')[0])); return res(200, /online/.test(url) ? clock : {}); }
    if (url.includes('/growth/')) return res(200, { fields: { seed: { stringValue: 'x' } } });
    if (o.method === 'PATCH') { const q = new URL(url).searchParams; if (!(w.ut ? q.get('currentDocument.updateTime') === w.ut : q.get('currentDocument.exists') === 'false')) return res(400, { error: { status: 'FAILED_PRECONDITION', message: 'stale' } });
      w.raw = JSON.parse(o.body).fields.data.stringValue; w.ut = 'v' + ++w.seq; return res(200, { updateTime: w.ut }); }
    return w.raw ? res(200, { fields: { data: { stringValue: w.raw } }, updateTime: w.ut }) : res(404, {}); };
  return w;
}
/* 게임 한 번 열기. stop: 이 번호의 일을 하기 직전에 꺼진다(그 뒤로는 아무것도 저장되거나 보내지지 않는다). drop: 회복 함수의 답을 잃는다. full: 기기 저장이 거절된다 */
function page(w, L, { stop = 1e9, slot = 0, duel = null, S0 } = {}) {
  const g = { n: 0, stop, ops: [], dead: false, drop: false, full: false, cut: false, timers: [], pt: 1e6, says: [], conflicts: 0 };
  const op = name => { if (g.dead) return false; if (g.n >= g.stop) { g.dead = true; return false; } g.n++; g.ops.push(name); return true; }, never = new Promise(() => { });
  const LS = { getItem: k => L.has(k) ? L.get(k) : null, setItem(k, v) { if (g.dead) return; if (g.full && k === key) throw new Error('QuotaExceededError'); if (!op('저장 ' + k.split(':')[0])) throw new Error('꺼짐'); L.set(k, String(v)); }, removeItem(k) { if (!g.dead && op('지움 ' + k.split(':')[0])) L.delete(k); } };
  const T = new Map(S0 || [['af-cloud', JSON.stringify({ id: 'qa', uid: 'me', tok: 't', exp: 9e15 })], ['af-party', 'good'], ['af-party-u', 'me']]); g.T = T;
  const old = (JSON.parse(L.get(key) || '{}').slots || [])[slot] || {}, P = { x: 0, y: 0, fx: 1, fy: 0, nm: 'me', cls: 'mage', gender: 'm', lv: 28, mp: old.mp ?? 100, hp: old.hp ?? 40, gold: 5, hpP: [], hpA: [], buffs: [], learn: ['sk:heal'], cds: {}, dead: false, pot: 0, tp: 0 };
  class ES { constructor(u) { this.u = u; this.readyState = 1; this.on = {}; if (u.includes('/pres/')) g.pres = this; else g.box = this; } addEventListener(e, f) { this.on[e] = f; } close() { this.readyState = 2; } }
  const nof = () => { }, ctx = { window: {}, FB: { apiKey: 'x', projectId: 'x' }, SKEY0: 'save', SKEY: key, ACCT: 'qa', SLOT: slot, started: true, localStorage: LS, sessionStorage: { getItem: k => T.has(k) ? T.get(k) : null, setItem: (k, v) => T.set(k, String(v)), removeItem: k => T.delete(k) },
    RTDB: 'https://t-default-rtdb.asia-southeast1.firebasedatabase.app', HEAL_FN: 'https://asia-northeast3-t.cloudfunctions.net/heal', P, INV: { eq: {} }, DLAY: 0, DK: { x: 1, y: 1 }, PSEL: 'b', document: { addEventListener: nof, hidden: false }, addEventListener: nof, EventSource: ES, Date: FD, performance: { now: () => g.pt }, AbortSignal,
    setTimeout: (f, ms) => { g.timers.push([g.pt + (ms || 0), f]); return g.timers.length; }, clearTimeout: i => { if (g.timers[i - 1]) g.timers[i - 1][1] = null; }, setInterval: () => 1, clearInterval: nof,
    fetch: async (u, o = {}) => { const h = u.includes('cloudfunctions'), what = h ? '회복 함수 ' + JSON.parse(o.body).data.a : u.includes('/saves/') ? '서버 저장 ' + (o.method || 'GET') : ''; /* 위치 알림은 셈에서 뺌 */
      if (g.dead) return never; if (h && g.cut) throw new TypeError('offline'); if (what && !op(what + ' 보냄')) return never; if (h && g.lag) { const ms = g.lag; g.lag = 0; await new Promise(f => g.timers.push([g.pt + ms, f])); } const r = w.fetch(u, o); await turn(); if (g.dead) return never; if (what && !op(what + ' 답')) return never; if (h && g.drop) throw new TypeError('answer lost'); return r; },
    srvOf: () => ({ id: 'yeomyeong' }), SERVERS: [{ id: 'yeomyeong' }], SAFE: { blocked: () => false, onChat() { } }, log: t => g.says.push(t), toast: t => g.says.push(t), maxHp: () => 300, maxMp: () => 200, healSelf: v => { P.hp += v; }, healFx: nof, WALK_REF: 1, BASE_SPEED: 1, time: 0, GROW: { save: (l, x) => x, load: (l, x) => x }, storeOut: () => [],
    knows: () => true, wKind: () => 'staff', float: nof, healAmt: () => [47, 47], SND: { play: nof }, skfx: [], faceTo: nof, ptyAsk: nof, lvBurst: nof, console };
  if (duel) ctx.window.DUEL = ctx.DUEL = duel; vm.createContext(ctx); vm.runInContext(code, ctx); Object.assign(g, ctx.api, { P, ctx }); g.CLOUD.hooks.conflict = () => g.conflicts++;
  g.see = () => g.pres && g.pres.on.put && g.pres.on.put({ type: 'put', data: JSON.stringify({ path: '/b', data: { n: 'b', pa: 'good', h: 40, c: 'knight', g: 'm', l: 15, eq: {}, x: 1, y: 1, t: clock } }) });
  g.run = async ms => { for (let e = g.pt + ms; g.pt < e && !g.dead;) { g.pt += 250; clock += 250; try { g.NET.tick(.016); } catch (e) { if (!g.dead) throw e; } for (const t of g.timers) if (t[1] && t[0] <= g.pt) { const f = t[1]; t[1] = null; try { f(); } catch (e) { if (!g.dead) throw e; } } for (let i = 0; i < 12; i++) await turn(); } };
  g.tap = () => { try { g.doHeal(0); } catch (e) { if (!g.dead) throw e; } };
  return g;
}
const slotOf = (raw, k = 0) => JSON.parse(raw).slots[k];
async function base(mode) { const w = world(mode), L = new Map(), g = page(w, L); g.save(); await g.CLOUD.push(false, true); return { w, L }; }

const again = (w, L, other) => other ? new Map([[key, w.raw], [baseKey, w.ut]]) : L;
const box = (g, path, data) => g.box.on.put({ type: 'put', data: JSON.stringify({ path, data }) });

(async () => {
  const scen = {
    '확정': { want: 86 }, '확정, 게임이 아는 파티 번호가 늦음': { want: 86, pa: 'late' }, '거절': { mode: 'refuse', want: 100 },
    '확정, 답을 잃음': { drop: true, want: 86 }, '거절, 답을 잃음': { mode: 'refuse', drop: true, want: 100 }, '서버에 닿지 못함': { cut: true, want: 100 },
    '능력치 새로 고침부터 하는 시전': { lv: true, want: 86 } };
  /* 들어와서 자리를 잡고, 회복을 누르기 직전까지 */
  const ready = async s => { const w = world(s.mode || 'ok'), L = new Map(), a = page(w, L); a.save(); await a.CLOUD.push(false, true); const g = page(w, L); await g.run(3000); if (s.pa) { box(g, '/p', s.pa); await g.run(500); }
    g.see(); for (const r of g.NET.list()) r.v.pa = g.NET.partyId; if (s.lv) g.P.lv++; g.drop = !!s.drop; g.cut = !!s.cut; g.ops.length = 0; return { w, L, g }; };
  const play = async g => { g.tap(); await g.run(14000); g.drop = g.cut = false; await g.run(20000); };
  const total = {};
  for (const [name, s] of Object.entries(scen)) { const { w, L, g } = await ready(s); await play(g); total[name] = g.ops.length; if (process.env.V) console.log(g.ops.join(' | '));
    ok(`${name}: 끄지 않음`, g.P.mp === s.want && slotOf(L.get(key)).mp === s.want && slotOf(w.raw).mp === s.want && !slotOf(w.raw).hq && w.recv === (s.want === 86 ? 1 : 0) && g.NET.partyId === 'good', { mp: g.P.mp, dv: slotOf(L.get(key)).mp, sv: slotOf(w.raw).mp, recv: w.recv, says: g.says }); }
  for (const other of [false, true]) for (const [name, s] of Object.entries(scen)) {
    let bad = 0, kept = 0;
    for (let k = 0; k <= total[name]; k++) {
      const { w, L, g } = await ready(s); g.stop = g.n + k; await play(g); const at = g.ops[g.ops.length - 1] || '누르기 전';
      const L2 = again(w, L, other), noted = slotOf(L2.get(key)), h = page(w, L2); await h.run(20000); h.save(); await h.CLOUD.push(false, true);
      const mp = h.P.mp, dv = slotOf(L2.get(key)).mp, sv = slotOf(w.raw).mp, left = !!slotOf(w.raw).hq;
      /* 다른 기기는 꺼지기 전 저장이 서버에 못 갔으면 그 전 저장에서 이어 간다(게임 전체의 저장 방식). 회복에 쓰는 서버의 MP는 이미 줄어 있다 */
      const behind = other && w.recv && noted.mp === 100 && !noted.hq; if (behind) kept++;
      if (!ok(`${name} · ${other ? '다른' : '같은'} 기기 · ${k}번째 일 뒤에 꺼짐 (${at})`, mp === (behind ? 100 : w.recv ? 86 : 100) && dv === mp && sv === mp && !left && w.recv <= 1, { mp, dv, sv, left, recv: w.recv })) bad++;
    }
    console.log(bad ? 'FAIL' : 'ok  ', `${name} · 다시 연 곳: ${other ? '다른' : '같은'} 기기 · 끈 순간 ${total[name] + 1}곳, 어긋남 ${bad}곳${kept ? ` (저장이 서버에 가기 전에 꺼져 그 전 저장에서 이어 간 것 ${kept}곳)` : ''}`);
  }
  /* 돌려주는 중에 한 번 더 꺼짐 */
  for (const [name, s] of [['거절', { mode: 'refuse', drop: true, want: 100 }], ['확정', { drop: true, want: 86 }]]) { let bad = 0, n = 0;
    for (let k = 0; k <= 40; k++) { const { w, L, g } = await ready(s); g.tap(); await g.run(2000); g.dead = true; const h = page(w, L, { stop: k }); await h.run(20000); if (h.n < k) break; n++; const i = page(w, L); await i.run(20000); i.save(); await i.CLOUD.push(false, true); if (!ok(`${name}: 정산 중 ${k}번째 일 뒤에 다시 꺼짐`, i.P.mp === s.want && slotOf(w.raw).mp === s.want && !slotOf(w.raw).hq, { mp: i.P.mp, sv: slotOf(w.raw).mp })) bad++; }
    ok(`${name}: 정산 중 끈 곳이 충분함`, n > 8, { n }); console.log(bad ? 'FAIL' : 'ok  ', `답을 잃고 꺼진 뒤 ${name} 정산 중 한 번 더 꺼짐 · 끈 순간 ${n}곳, 어긋남 ${bad}곳`); }
  /* 두 기기가 같은 기록을 함께 정산 */
  { const { w, L, g } = await ready({ mode: 'refuse', drop: true }); g.tap(); await g.run(9000); g.NET.mute(); const L2 = again(w, L, true), had = slotOf(w.raw); const h = page(w, L2); await h.run(20000); h.save(); await h.CLOUD.push(false, true); g.dead = true; const i = page(w, L); await i.run(20000); i.save(); await i.CLOUD.push(false, true);
    ok('두 기기가 같은 시전을 정산해도 서버에는 100', had.hq && had.mp === 86 && slotOf(w.raw).mp === 100 && !slotOf(w.raw).hq, { before: [had.mp, (had.hq || []).length], after: slotOf(w.raw).mp, second: i.P.mp, conflicts: i.conflicts }); }
  /* 저장이 안 되는 기기, 아직 연결 전, 다른 캐릭터, 대결 */
  { const { w, L, g } = await ready({}); g.full = true; g.tap(); await g.run(3000); ok('기기에 저장하지 못하면 MP도 안 쓰고 보내지도 않음', g.P.mp === 100 && !w.recv && !w.asks && !g.P.cds['sk:heal'] && !(g.P.hq || []).length && g.says.some(x => x.includes('저장하지 못해')), { mp: g.P.mp, recv: w.recv, says: g.says }); g.full = false; g.tap(); await g.run(3000); ok('저장이 다시 되면 바로 쓸 수 있음', g.P.mp === 86 && w.recv === 1, { mp: g.P.mp, recv: w.recv }); }
  { const w = world('ok'), L = new Map(), g = page(w, L); g.save(); g.cut = true; await g.run(1500); g.see(); g.tap(); await g.run(1500); ok('서버에 연결되기 전에는 MP를 쓰지 않음', g.P.mp === 100 && !g.P.cds['sk:heal'] && g.says.some(x => x.includes('서버에 연결하고 있어요')), { mp: g.P.mp, says: g.says }); }
  { const { w, L, g } = await ready({ mode: 'refuse', drop: true }); g.tap(); await g.run(2000); g.dead = true; const h = page(w, L, { slot: 1 }); await h.run(20000); h.save(); ok('다른 캐릭터로 들어오면 그 캐릭터의 MP는 그대로, 기록도 그대로', h.P.mp === 100 && slotOf(L.get(key), 0).mp === 86 && slotOf(L.get(key), 0).hq.length === 1 && !slotOf(L.get(key), 1).hq, { other: h.P.mp, own: slotOf(L.get(key), 0).mp }); await h.CLOUD.push(false, true); const i = page(w, L); await i.run(20000); ok('원래 캐릭터로 돌아오면 그 캐릭터에게 돌려줌', i.P.mp === 100 && !i.P.hq.length, { mp: i.P.mp }); }
  { const { w, L, g } = await ready({ mode: 'refuse', drop: true }); g.tap(); await g.run(2000); g.dead = true; const keep = { hp: 40, mp: 86, buffs: [] }, h = page(w, L, { duel: { on: true, keep } }); h.P.mp = 30; await h.run(20000); h.save(); ok('대결 중에 정산하면 대결이 끝난 뒤 돌아갈 MP에 돌려줌', keep.mp === 100 && h.P.mp === 30 && slotOf(L.get(key)).mp === 100, { keep: keep.mp, inDuel: h.P.mp, saved: slotOf(L.get(key)).mp }); }
  { const { w, L, g } = await ready({ drop: true }); g.tap(); await g.run(2000); g.dead = true; clock += 6.5 * 864e5; const h = page(w, L); await h.run(3000); ok('6일이 지난 기록은 돌려주지 않고 지움', h.P.mp === 86 && !h.P.hq.length && !w.asks, { mp: h.P.mp }); }
  /* D: 다른 층에서 버린 회복. 게임이 어느 순간에 꺼져도, 층을 돌아와도 HP는 그대로 */
  const mail = (l, id = 'm1') => ({ n: 47, t: clock, by: 'b', pid: 'good', k: 'heal', srv: 'yeomyeong', l });
  { let bad = 0, n = 0; for (let k = 0; k <= 12; k++) { const { w, L, g } = await ready({}); const m = mail(0); g.ctx.DLAY = 1; g.stop = g.n + k; try { box(g, '/m/m1', m); } catch (e) { if (!g.dead) throw e; } await g.run(4000); const hp0 = g.P.hp, gone = w.deleted.some(u => u.includes('/m/m1')), safe = !!(slotOf(w.raw).hld || {}).m1; n++;
      /* 회복함에서 지운 것은 서버 저장에 남아 있어야 한다. 안 지워졌으면 다시 온다 */
      const h = page(w, L); await h.run(1000); const known = !!(slotOf(L.get(key)).hld || {}).m1; if (!gone) box(h, '/m/m1', m); if (!ok(`다른 층에서 버림 · ${k}번째 일 뒤에 꺼짐`, hp0 === 40 && (!gone || safe) && h.P.hp === (known || gone ? 40 : 87) && known === k > 0, { hp: hp0, back: h.P.hp, known, gone, safe })) bad++; }
    console.log(bad ? 'FAIL' : 'ok  ', `다른 층에서 버린 회복 · 끈 순간 ${n}곳, 어긋남 ${bad}곳`); }
  { const { w, g } = await ready({}); const m = mail(0); g.ctx.DLAY = 1; box(g, '/m/m1', m); ok('버린 회복은 저장이 서버에 가기 전에는 지우지 않음', !w.deleted.some(u => u.includes('/m/m1')) && slotOf(g.ctx.localStorage.getItem(key)).hld.m1, {}); await g.run(3000); const del = w.deleted.some(u => u.includes('/m/m1')); g.ctx.DLAY = 0; box(g, '/m/m1', m); ok('저장된 뒤 지우고, 원래 층에서 다시 와도 HP 40', del && g.P.hp === 40, { del, hp: g.P.hp }); box(g, '/m/m2', mail(0)); box(g, '/m/m2', mail(0)); ok('맞는 층의 회복은 한 번 받아 87', g.P.hp === 87, { hp: g.P.hp }); }
  /* 앞 시전이 서버에 늦게 닿았을 때 */
  for (const lag of [500, 1000, 1500, 3000]) { const { w, g } = await ready({}); let n = 0; for (let i = 0; i < 4; i++) { g.see(); for (const r of g.NET.list()) r.v.pa = 'good'; g.P.cds = {}; g.lag = i === 1 ? lag : 0; g.tap(); await g.run(2000); } await g.run(9000); ok(`2초마다 4번, 두 번째가 ${lag}ms 늦게 닿음: 거절 없이 모두 회복`, w.recv === 4 && g.P.mp === 44, { recv: w.recv, mp: g.P.mp, says: g.says.filter(x => /쓸 수/.test(x)) }); }
  /* 저장은 모든 층에서 된다 (지하던전 안에서 저장이 조용히 실패하던 문제) */
  { const { L, g } = await ready({}); g.ctx.TE = g.ctx.SE = g.ctx.FCE = { x: 1, y: 1 }; for (const l of [0, 1, 2, 3, 4]) { g.ctx.DLAY = l; g.P.gold = 100 + l; ok('층 ' + l + '에서 저장', g.save() === true && slotOf(L.get(key)).gold === 100 + l, { gold: slotOf(L.get(key)).gold }); } }
  /* 여러 번 이어 쓰기: MP를 채워 넣지 않는다 */
  { const { w, L, g } = await ready({}); let n = 0; for (let i = 0; i < 9; i++) { g.see(); for (const r of g.NET.list()) r.v.pa = 'good'; g.P.cds = {}; const m = g.P.mp; g.tap(); if (g.P.mp < m) n++; await g.run(2500); } await g.run(9000); ok('연속 시전: MP 100으로 7번, 화면·기기·서버가 같음', n === 7 && w.recv === 7 && g.P.mp === 2 && slotOf(L.get(key)).mp === 2 && slotOf(w.raw).mp === 2 && !slotOf(w.raw).hq, { n, recv: w.recv, mp: g.P.mp, sv: slotOf(w.raw).mp }); }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
