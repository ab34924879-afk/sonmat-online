/* node party.test.js : 파티 회복 중복과 계정별 파티 분리 시험. 정식 파일(index.html)의 NET을 그대로 꺼내 가짜 통신으로 돌림 */
const fs = require('fs'), path = require('path'), vm = require('vm');
let pass = 0, fail = 0;
const ok = (n, c, x) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), a = html.indexOf('const NET=(()=>{'), b = html.indexOf('/* party popups', a);
if (a < 0 || b < 0) throw new Error('NET not found in index.html');
const code = html.slice(a, b) + '\n;globalThis.NET_TEST=NET;';
const flush = () => new Promise(setImmediate);
const store = m => ({ getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) });
/* 한 번 불러온 게임 화면. session은 같은 탭, local은 같은 기기의 저장 칸 */
async function page(uid, session, local) {
  const g = { heals: [], fx: 0, sent: [], stream: null };
  class ES { constructor(url) { this.url = url; this.readyState = 1; this.on = {}; g.stream = this; } addEventListener(n, f) { this.on[n] = f; } close() { this.readyState = 2; } }
  g.P = { x: 0, y: 0, fx: 1, fy: 0, nm: 'me', cls: 'knight', gender: 'm', lv: 15, hp: 10 };
  const ctx = { window: {}, CLOUD: { on: true, S: uid ? { uid, tok: 't' } : null, tok: async () => 't' }, ACCT: uid, started: true, SLOT: 0, RTDB: 'https://offline.invalid', P: g.P, INV: { eq: {} },
    sessionStorage: store(session), localStorage: store(local), document: { addEventListener() {} }, addEventListener() {}, EventSource: ES,
    fetch: async (url, o) => { g.sent.push({ url, method: o.method, body: o.body ? JSON.parse(o.body) : null }); return { ok: true }; },
    performance, setTimeout, clearTimeout, AbortSignal, Date, srvOf: () => ({ id: 'room' }), SERVERS: [{ id: 'room' }], DLAY: 0, SAFE: { blocked: () => false, onChat() {} }, log() {}, toast() {},
    maxHp: () => 1000, healSelf: n => { g.heals.push(n); g.P.hp += n; }, healFx: () => { g.fx++; }, WALK_REF: 1, BASE_SPEED: 1, time: 0 };
  vm.createContext(ctx); vm.runInContext(code, ctx); g.net = ctx.NET_TEST;
  g.tick = async () => { g.net.tick(.016); await flush(); };
  g.ev = (type, p, data) => g.stream.on[type]({ type, data: JSON.stringify({ path: p, data }) });
  g.again = async () => { g.net.leave(); await g.tick(); };
  if (uid) await g.tick();
  return g;
}
(async () => {
  const now = Date.now(), peer = (o = {}) => Object.assign({ n: 'healer', pa: 'lead', h: 80, c: 'mage', g: 'm', l: 15, eq: {}, x: 1, y: 1, t: now }, o), hl = (n, t, u = 'me') => ({ u, n, t });
  const inParty = () => new Map([['af-party', 'lead'], ['af-party-u', 'me']]), S = inParty(), L = new Map();
  let g = await page('me', S, L);
  g.ev('put', '/', { healer: peer() }); g.ev('patch', '/healer', { hl: hl(20, now), t: now });
  ok('normal heal once', g.heals.join() === '20', g.heals);
  g.ev('patch', '/healer', { hl: hl(20, now), t: now }); ok('same event again', g.heals.length === 1, g.heals);
  await g.again(); g.ev('put', '/', { healer: peer({ hl: hl(20, now) }) }); ok('fresh connection, same heal', g.heals.length === 1, g.heals);
  g.ev('put', '/healer', peer({ hl: hl(20, now) })); ok('healer entry sent whole', g.heals.length === 1, g.heals);
  await g.again(); g.ev('put', '/', { healer: peer({ hl: hl(30, now + 5) }) }); ok('new heal cast while away', g.heals.join() === '20,30', g.heals);
  g = await page('me', S, L); g.ev('put', '/', { healer: peer({ hl: hl(30, now + 5) }) }); ok('page reloaded, same heal', g.heals.length === 0, g.heals);
  g.ev('patch', '/healer', { hl: hl(7, now + 9) }); ok('page reloaded, new heal', g.heals.join() === '7', g.heals);
  g = await page('me', new Map(S), new Map());
  g.ev('put', '/', { healer: peer(), other: peer({ n: 'other' }) });
  for (let i = 0; i < 5; i++) g.ev('patch', '/healer', { hl: hl(i + 1, now + i) }); ok('5 quick heals', g.heals.join() === '1,2,3,4,5', g.heals);
  g.ev('patch', '/other', { hl: hl(9, now) }); ok('two healers at the same moment', g.heals.length === 6, g.heals);
  g.ev('patch', '/healer', { hl: hl(50, now + 20, 'other') }); g.ev('patch', '/healer', { hl: hl(25, now + 20) }); ok('group heal: mine after another member\'s, same moment', g.heals.length === 7, g.heals);
  g.ev('patch', '/healer', { hl: hl(3, now + 2) }); ok('older heal arriving late is not given twice', g.heals.length === 7, g.heals);
  g.ev('patch', '/healer', { hl: hl(8, now - 20000) }); ok('heal older than 15 s', g.heals.length === 7, g.heals);
  g.ev('put', '/stranger', peer({ pa: 'elsewhere', hl: hl(99, now) })); ok('heal from another party', g.heals.length === 7, g.heals);
  g.P.dead = true; g.ev('patch', '/healer', { hl: hl(40, now + 30) }); g.P.dead = false; await g.again(); g.ev('put', '/', { healer: peer({ hl: hl(40, now + 30) }) }); ok('heal while down is not given after reviving', g.heals.length === 7, g.heals);
  // 계정별 파티
  const first = p => (p.sent.find(q => q.method === 'PUT' && q.url.includes('/pres/')) || { body: {} }).body.pa;
  let T = inParty(); g = await page('me', T, new Map()); ok('same account keeps the party', g.net.partyId === 'lead' && first(g) === 'lead', first(g));
  g = await page('', T, new Map()); ok('sign-in screen shows no party', g.net.partyId === '', g.net.partyId);
  g = await page('me', T, new Map()); ok('same account signs in again', g.net.partyId === 'lead' && first(g) === 'lead', first(g));
  g = await page('b', T, new Map()); ok('another account starts without a party', g.net.partyId === '' && first(g) === '', first(g));
  g.ev('put', '/', { healer: peer({ hl: hl(20, now, 'b') }) }); ok('and gets no heal from the old party', g.heals.length === 0 && g.net.party().length === 0, g.heals);
  g = await page('me', T, new Map()); ok('the first account afterwards: party gone too', g.net.partyId === '', g.net.partyId);
  g = await page('b', new Map([['af-party', 'lead']]), new Map()); ok('party kept by an older build (no owner)', g.net.partyId === '' && first(g) === '', first(g));
  T = new Map(); g = await page('b', T, new Map()); g.ev('put', '/', { lead: peer({ pa: 'lead' }) }); g.net.accept(g.net.list()[0]); ok('invite accepted', g.net.partyId === 'lead', g.net.partyId);
  g = await page('b', T, new Map()); ok('kept after a reload', g.net.partyId === 'lead', g.net.partyId);
  g.net.quit(); g = await page('b', T, new Map()); ok('quit stays quit', g.net.partyId === '' && first(g) === '', first(g));
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
