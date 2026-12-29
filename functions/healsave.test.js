/* node healsave.test.js : HP와 받은 회복(hld)이 서버까지 함께 가는지. index.html의 CLOUD, NET, readBox, writeBox, save를 그대로 꺼내 가짜 Firestore(updateTime 조건부 쓰기)로 돌림.
   3차 독립 재검수의 cloud-party-edge.cjs를 바탕으로 결과를 자동 판정하게 바꾼 것 */
const fs = require('fs'), vm = require('vm'), path = require('path');
let pass = 0, fail = 0;
const ok = (n, c, x) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); };
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '../index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a); return html.slice(i, j); };
const code = ["const BANKK='gold:';const isBank=x=>typeof x=='string'&&x.startsWith(BANKK);", cut('function readBox(', '\n/* '), cut('function writeBox(', '\n'), cut('const CLOUD=(()=>{', '\nif(CLOUD.S&&'), cut('const NET=(()=>{', '/* party popups'), cut('function save(){', '\n')].join('\n') + '\n;globalThis.api={CLOUD,NET,readBox,writeBox,save};';
const key = 'save:qa', baseKey = 'af-cbase:qa', clone = x => JSON.parse(JSON.stringify(x));
let clock = Date.now(); class FD extends Date { constructor(...a) { a.length ? super(...a) : super(clock); } static now() { return clock; } }
const store = m => ({ getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) });
const res = (status, j) => ({ ok: status < 300, status, json: async () => clone(j) });
const server = () => ({ raw: null, ut: null, seq: 0, writes: 0, mode: '', async fetch(url, o = {}) {
  if (url.startsWith('https://rtdb.invalid')) return res(200, {});
  if (url.includes('/growth/')) return res(200, { fields: { seed: { stringValue: 'x' } } });
  if (o.method === 'PATCH') { if (this.mode === 'down') throw new TypeError('offline'); const q = new URL(url).searchParams;
    if (!(this.ut ? q.get('currentDocument.updateTime') === this.ut : q.get('currentDocument.exists') === 'false')) return res(400, { error: { status: 'FAILED_PRECONDITION', message: 'stale' } });
    this.raw = JSON.parse(o.body).fields.data.stringValue; this.ut = 'v' + (++this.seq); this.writes++;
    if (this.mode === 'lose') throw new TypeError('answer lost'); return res(200, { updateTime: this.ut }); }
  return this.raw ? res(200, { fields: { data: { stringValue: this.raw } }, updateTime: this.ut }) : res(404, {}); } });
const slot = (s, k = 0) => JSON.parse(s.raw).slots[k], n = o => Object.keys(o.hld || {}).length, st = s => ({ hp: slot(s).hp, hld: n(slot(s)), ut: s.ut });
const device = s => new Map([[key, s.raw], [baseKey, s.ut]]);
async function page(s, L, k = 0) {
  const S = new Map([['af-cloud', JSON.stringify({ id: 'qa', uid: 'me', tok: 't', exp: clock + 36e5 })], ['af-party', 'me'], ['af-party-u', 'me']]), g = { stream: null, heals: [], conflicts: 0, L };
  const old = (JSON.parse(L.get(key) || '{}').slots || [])[k] || { hp: 10, lv: 15, gold: 10 };
  class ES { constructor() { this.readyState = 1; this.on = {}; g.stream = this; } addEventListener(e, f) { this.on[e] = f; } close() { this.readyState = 2; } }
  const P = { x: 0, y: 0, fx: 1, fy: 0, nm: 'me', cls: 'knight', gender: 'm', lv: 15, mp: 10, hp: old.hp, gold: old.gold, hpP: [], hpA: [], buffs: [], dead: false, pot: 0 };
  const ctx = { window: {}, FB: { apiKey: 'x', projectId: 'x' }, SKEY0: 'save', SKEY: key, ACCT: 'qa', SLOT: k, started: true, localStorage: store(L), sessionStorage: store(S), RTDB: 'https://rtdb.invalid', HEAL_FN: '', P, INV: { eq: {} }, DLAY: 0,
    document: { addEventListener() {}, hidden: false }, addEventListener() {}, EventSource: ES, fetch: (u, o) => s.fetch(u, o), performance, Date: FD, AbortSignal, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    srvOf: () => ({ id: 'r' }), SERVERS: [{ id: 'r' }], SAFE: { blocked: () => false, onChat() {} }, log() {}, toast() {}, maxHp: () => 100, healSelf: v => { g.heals.push(v); P.hp = Math.min(100, P.hp + v); }, healFx() {}, WALK_REF: 1, BASE_SPEED: 1, time: 0, GROW: { save: (l, x) => x, load: (l, x) => x }, storeOut: () => [] };
  vm.createContext(ctx); vm.runInContext(code, ctx); Object.assign(g, ctx.api, { P }); g.CLOUD.hooks.conflict = () => g.conflicts++;
  g.NET.tick(.016); await new Promise(setImmediate);
  g.heal = (t = clock, v = 20, who = 'healer') => g.stream.on.put({ type: 'put', data: JSON.stringify({ path: '/' + who, data: { n: who, pa: 'me', h: 80, c: 'mage', g: 'm', l: 15, eq: {}, x: 1, y: 1, t: clock, hl: { u: 'me', n: v, t } } }) });
  g.commit = async f => { g.save(); return g.CLOUD.push(false, f); };
  return g;
}
const seed = async (hp, k = 0) => { const s = server(), g = await page(s, new Map(), k); g.P.hp = hp; await g.commit(true); return s; };
(async () => {
  let s = await seed(10), L = device(s), A = await page(s, L), B = await page(s, L), T = clock;
  A.heal(); const a = await A.commit(); ok('two tabs: first tab saves its heal', a && st(s).hp === 30 && st(s).hld === 1, { a, ...st(s) });
  B.P.hp = 8; B.P.gold++; let b = await B.commit(); ok('two tabs: the other tab cannot save its older HP over it', !b && st(s).hp === 30 && st(s).hld === 1 && s.ut === 'v2' && B.conflicts === 1, { b, ...st(s), conflicts: B.conflicts });
  await B.CLOUD.grab(); B = await page(s, L); B.heal(T); ok('two tabs: after loading the newest save the heal is not repeated', B.P.hp === 30 && !B.heals.length, { hp: B.P.hp });
  s = await seed(10); L = device(s); A = await page(s, L); B = await page(s, L); B.P.gold += 5; b = await B.commit(); A.heal(); const a2 = await A.commit(); ok('two tabs: reverse order, only the first save stands', b && !a2 && st(s).hp === 10 && st(s).hld === 0 && slot(s).gold === 15, { b, a2, ...st(s) });
  s = await seed(10); L = device(s); A = await page(s, L); B = await page(s, L); A.heal(); s.mode = 'lose'; await A.commit(); s.mode = ''; B.P.hp = 8; b = await B.commit(); ok('two tabs: first tab\'s answer lost, the other still cannot overwrite', !b && st(s).hp === 30 && st(s).hld === 1, { b, ...st(s) });
  s = await seed(10); A = await page(s, device(s)); A.heal(); s.mode = 'lose'; const l1 = await A.commit(); s.mode = ''; A.P.hp = 25; const l2 = await A.commit(); ok('own answer lost: next save goes through', !l1 && l2 && st(s).hp === 25 && st(s).hld === 1, { l1, l2, ...st(s) });
  s = await seed(10); L = device(s); A = await page(s, L); A.heal(); s.mode = 'down'; const d1 = await A.commit(); s.mode = ''; ok('save failed: server keeps HP and list together as before', !d1 && st(s).hp === 10 && st(s).hld === 0, { d1, ...st(s) });
  let C = await page(s, device(s)); C.heal(T); ok('save failed, other device: heal given once', C.P.hp === 30 && C.heals.length === 1, { hp: C.P.hp }); C.P.gold += 2; const c1 = await C.commit(); A.P.gold++; const c2 = await A.commit(); ok('and the first device\'s late save is refused', c1 && !c2 && st(s).hp === 30 && st(s).hld === 1, { c1, c2, ...st(s) });
  s = await seed(100); A = await page(s, device(s)); A.heal(); b = await A.commit(); C = await page(s, device(s)); C.P.hp = 80; C.heal(T); ok('healed at full HP: list reaches the server, not repeated', b && st(s).hld === 1 && C.P.hp === 80, { sent: b, ...st(s), otherDevice: C.P.hp });
  s = await seed(10); A = await page(s, device(s)); A.heal(); A.P.hp = 10; b = await A.commit(); C = await page(s, device(s)); C.heal(T); ok('heal undone by damage: not repeated', b && st(s).hld === 1 && C.P.hp === 10, { sent: b, ...st(s), otherDevice: C.P.hp });
  C.heal(T + 1); ok('a new heal still comes in', C.P.hp === 30, { hp: C.P.hp });
  const w = s.writes; clock += 61000; b = await A.commit(); ok('a list that only expired is no reason to send', !b && s.writes === w && !n(A.readBox().slots[0]), { sent: b, onDevice: n(A.readBox().slots[0]), onServer: st(s).hld });
  A.P.gold++; b = await A.commit(); ok('and is gone from the server with the next save', b && st(s).hld === 0, { sent: b, ...st(s) });
  s = await seed(50); L = device(s); A = await page(s, L); A.heal(); await A.commit(); const t0 = clock; C = await page(s, L, 1); C.P.hp = 40; C.heal(t0); C.save(); b = await C.CLOUD.push(); ok('other character: not repeated, one list for the account', b && C.P.hp === 40 && n(slot(s, 0)) === 0 && n(slot(s, 1)) === 1, { hp: C.P.hp, list: [n(slot(s, 0)), n(slot(s, 1))] });
  clock += 61000; C.P.gold++; C.save(); await C.CLOUD.push(); ok('old lists of every character leave the server', !n(slot(s, 0)) && !n(slot(s, 1)), { list: [n(slot(s, 0)), n(slot(s, 1))] });
  for (const [age, want] of [[0, 1], [5000, 1], [10000, 1], [14000, 1], [14900, 1], [15100, 0]]) { s = await seed(10); A = await page(s, device(s)); A.heal(clock - age); ok(`first sight of a heal ${age / 1000} s old`, A.heals.length === want, { calls: A.heals.length }); }
  for (const age of [0, 5000, 10000, 14000, 14900]) { s = await seed(10); A = await page(s, device(s)); const t = clock; A.heal(t); await A.commit(); clock += age; C = await page(s, device(s)); C.heal(t); ok(`device change ${age / 1000} s after the heal`, C.P.hp === 30 && !C.heals.length, { hp: C.P.hp }); }
  s = await seed(10); A = await page(s, device(s)); T = clock; A.heal(T, 20, 'h1'); A.heal(T, 15, 'h2'); A.heal(T, 15, 'h2'); await A.commit(); C = await page(s, device(s)); C.heal(T, 20, 'h1'); C.heal(T, 15, 'h2'); ok('two healers at once', A.P.hp === 45 && st(s).hld === 2 && C.P.hp === 45, { hp: A.P.hp, ...st(s), otherDevice: C.P.hp });
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
