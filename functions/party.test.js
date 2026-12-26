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
let slow = null, off = 0;/* slow: 서버 시각의 답이 늦게 오는 밀리초, off: 이 기기 시계가 서버보다 빠른 밀리초 */
async function page(uid, session, local, box = { slots: [{ lv: 15, hp: 10 }, null, null] }, slot = 0) {
  const g = { heals: [], fx: 0, sent: [], stream: null, adv: 0, opens: 0 };
  class ES { constructor(url) { this.url = url; this.readyState = 1; this.on = {}; if (/\/L99\//.test(url)) g.mark = this; else { g.stream = this; g.opens++; } } addEventListener(n, f) { this.on[n] = f; } close() { this.readyState = 2; } }
  g.P = { x: 0, y: 0, fx: 1, fy: 0, nm: 'me', cls: 'knight', gender: 'm', lv: 15, hp: box.slots[slot].hp };
  const ctx = { window: { TABLOCK: { away() { g.away = (g.away || 0) + 1; } } }, CLOUD: { on: true, S: uid ? { uid, tok: 't' } : null, tok: async () => 't' }, ACCT: uid, started: true, SLOT: slot, readBox: () => JSON.parse(JSON.stringify(box)), RTDB: 'https://offline.invalid', HEAL_FN: '', P: g.P, INV: { eq: {} },
    sessionStorage: store(session), localStorage: store(local), document: { addEventListener() {} }, addEventListener() {}, EventSource: ES,
    fetch: async (url, o) => { if (g.hold) await new Promise(r => g.hold.push(r)); g.sent.push({ url, method: o.method, body: o.body ? JSON.parse(o.body) : null });
      if (slow != null && /\/online\//.test(url) && o.method === 'PUT') { const v = Date.now() + g.adv; g.adv += slow; return { ok: true, json: async () => v }; } return { ok: true }; },
    performance: { now: () => performance.now() + g.adv }, setTimeout, clearTimeout, AbortSignal, Date: { now: () => Date.now() + g.adv + off }, srvOf: () => ({ id: 'room' }), SERVERS: [{ id: 'room' }], DLAY: 0, SAFE: { blocked: () => false, onChat() {} }, log() {}, toast() {},
    maxHp: () => 1000, healSelf: n => { g.heals.push(n); g.P.hp += n; }, healFx: () => { g.fx++; }, WALK_REF: 1, BASE_SPEED: 1, time: 0 };
  vm.createContext(ctx); vm.runInContext(code, ctx); g.net = ctx.NET_TEST;
  g.tick = async () => { g.net.tick(.016); await flush(); };
  g.ev = (type, p, data) => g.stream.on[type]({ type, data: JSON.stringify({ path: p, data }) });
  g.again = async () => { g.net.leave(); await g.tick(); };
  /* 게임의 save()처럼 HP와 받은 회복을 같은 기록에 씀 */
  g.save = () => { box.slots[slot] = JSON.parse(JSON.stringify({ lv: 15, hp: g.P.hp, hld: g.net.given })); };
  if (uid) await g.tick();
  return g;
}
(async () => {
  const now = Date.now(), peer = (o = {}) => Object.assign({ n: 'healer', pa: 'lead', h: 80, c: 'mage', g: 'm', l: 15, eq: {}, x: 1, y: 1, t: now }, o), hl = (n, t, u = 'me') => ({ u, n, t });
  const inParty = () => new Map([['af-party', 'lead'], ['af-party-u', 'me']]), S = inParty(), L = new Map(), X = { slots: [{ lv: 15, hp: 10 }, null, null] };
  let g = await page('me', S, L, X);
  g.ev('put', '/', { healer: peer() }); g.ev('patch', '/healer', { hl: hl(20, now), t: now });
  ok('normal heal once', g.heals.join() === '20', g.heals);
  g.ev('patch', '/healer', { hl: hl(20, now), t: now }); ok('same event again', g.heals.length === 1, g.heals);
  await g.again(); g.ev('put', '/', { healer: peer({ hl: hl(20, now) }) }); ok('fresh connection, same heal', g.heals.length === 1, g.heals);
  g.ev('put', '/healer', peer({ hl: hl(20, now) })); ok('healer entry sent whole', g.heals.length === 1, g.heals);
  await g.again(); g.ev('put', '/', { healer: peer({ hl: hl(30, now + 5) }) }); ok('new heal cast while away', g.heals.join() === '20,30', g.heals);
  g.save(); g = await page('me', S, L, X); g.ev('put', '/', { healer: peer({ hl: hl(30, now + 5) }) }); ok('page reloaded, same heal', g.heals.length === 0, g.heals);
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
  // 다른 기기에서 접속: 접속 표시(L99)는 서버 시각이 가장 늦은 기기가 플레이함
  { const srv = { d: null, t: 100, on: [] }, tell = () => { for (const h of srv.on) if (!h.away) h.mark.on.put({ data: JSON.stringify({ path: '/', data: srv.d }) }); };
    const pump = async () => { for (let i = 0; i < 8; i++) { await flush(); for (const h of srv.on) { const w = h.sent.filter(q => /\/L99\//.test(q.url)); h.k = h.k || 0; for (; h.k < w.length; h.k++) { const b = w[h.k].body; srv.d = { si: b.si, st: typeof b.st === 'number' ? b.st : ++srv.t }; tell(); } } } };
    const join = async () => { const h = await page('me', inParty(), new Map()); await flush(); srv.on.push(h); h.mark.on.put({ data: JSON.stringify({ path: '/', data: srv.d }) }); await pump(); return h; };
    const a = await join(); ok('one device plays on', !a.away && srv.d && srv.d.st === 101, srv.d); const b = await join(); ok('entering on a second device stops the first, not the second', a.away === 1 && !b.away, [a.away, b.away]);
    const late = srv.d; srv.d = { si: 'older', st: 50 }; tell(); await pump(); ok('a mark written back by an older device does not stop the newer one', !b.away && srv.d.si === late.si && srv.d.st === late.st, srv.d);
    const c = await join(); ok('and back again on a third entry', b.away === 1 && !c.away, [b.away, c.away]); }
  // 이전 빌드가 저장한 기록에는 hld 칸이 없음
  { const old = { slots: [{ lv: 15, hp: 30 }, null, null] }, h = await page('me', inParty(), new Map(), old); h.ev('put', '/', { healer: peer({ hl: hl(20, Date.now() - 5000) }) }); ok('saved by an older build: a heal from before coming in is not given again', !h.heals.length, h.heals);
    h.ev('patch', '/healer', { hl: hl(9, Date.now() + 5) }); ok('and a new heal is given', h.heals.join() === '9', h.heals);
    const n = await page('me', inParty(), new Map(), { slots: [{ lv: 15, hp: 10, hld: {} }, null, null] }); n.ev('put', '/', { healer: peer({ hl: hl(20, Date.now() - 5000) }) }); ok('saved by this build before the heal: given once', n.heals.join() === '20', n.heals); }
  // 서버 시각 확인: 답이 늦으면 그 시간의 절반까지 틀릴 수 있으므로 시계 차이로 보지 않음
  { const wait = async h => { for (let i = 0; i < 6; i++) await flush(); return h; }, stamp = async h => { h.net.heal('x', 1); await flush(); return h.sent.filter(q => q.body && q.body.hl).pop().body.hl.t - (Date.now() + h.adv); }; const o = [];
    slow = 5000; off = 0; let h = await wait(await page('me', inParty(), new Map())); o.push(h.opens === 1, Math.abs(await stamp(h)) < 500); ok('clock check answered 5 s late: no reconnect, clock left alone', o.every(Boolean), o);
    slow = 100; off = 15000; h = await wait(await page('me', inParty(), new Map())); ok('clock 15 s ahead is still corrected', h.opens === 2 && Math.abs(await stamp(h)) < 500, h.opens); slow = null; off = 0; }
  // 보내기가 밀렸을 때: 먼저 간 3개의 답이 오기 전
  { const h = await page('me', inParty(), new Map()); h.hold = []; for (let i = 0; i < 5; i++) h.net.heal('m' + i, 10 + i); h.P.nm = 'renamed'; h.net.tick(.016); for (let i = 0; i < 40; i++) { await flush(); const f = h.hold.shift(); if (f) f(); }
    const ts = h.sent.filter(q => q.body && q.body.hl).map(q => q.body.hl.t); ok('heals sent in the same millisecond carry different times', new Set(ts).size === 5, ts);
    const to = h.sent.filter(q => q.body && q.body.hl).map(q => q.body.hl.u); ok('5 heals and a new entry while the line is busy: every heal goes out', to.sort().join() === 'm0,m1,m2,m3,m4' && h.sent.some(q => q.method === 'PUT' && q.body && q.body.n === 'renamed'), to); }
  // 다른 기기, 다른 탭, 다른 캐릭터. 기록(box)은 서버 저장과 같음: 기기를 옮기면 그대로 내려받음
  const own = p => new Map([['af-party', p], ['af-party-u', 'me']]), copy = o => JSON.parse(JSON.stringify(o)), box = () => ({ slots: [{ lv: 15, hp: 10 }, { lv: 15, hp: 50 }, null] });
  for (const lead of ['me', 'lead']) { const n = lead === 'me' ? 'leader' : 'member', B = box(), snap = t => ({ healer: peer({ pa: lead, hl: hl(20, t) }) });
    const d1 = await page('me', own(lead), new Map(), B); d1.ev('put', '/', snap(now)); d1.save();
    const d2 = await page('me', lead === 'me' ? new Map() : own(lead), new Map(), copy(B)); d2.ev('put', '/', snap(now)); ok(n + ': other device after the save arrived', d1.P.hp === 30 && d2.P.hp === 30 && !d2.heals.length, d2.P.hp);
    d2.ev('patch', '/healer', { hl: hl(20, now + 50) }); ok(n + ': and a new heal there', d2.P.hp === 50, d2.P.hp); }
  { const B = box(), old = copy(B), d1 = await page('me', own('me'), new Map(), B); d1.ev('put', '/', { healer: peer({ pa: 'me', hl: hl(20, now) }) });
    const d2 = await page('me', new Map(), new Map(), old); d2.ev('put', '/', { healer: peer({ pa: 'me', hl: hl(20, now) }) }); ok('closed before the save arrived: heal not lost, given once', d2.P.hp === 30, d2.P.hp); }
  { const B = box(), Lo = new Map(), t1 = await page('me', own('lead'), Lo, B), t2 = await page('me', own('lead'), Lo, B), ev = { healer: peer({ hl: hl(20, now) }) };
    t1.ev('put', '/', ev); t1.save(); t2.ev('put', '/', ev); t2.save(); ok('two tabs open: saved HP rose once', B.slots[0].hp === 30, B.slots[0].hp);
    const t3 = await page('me', own('lead'), Lo, B); t3.ev('put', '/', ev); ok('two tabs, then a reload', t3.P.hp === 30, t3.P.hp);
    t3.save(); const c2 = await page('me', own('lead'), Lo, B, 1); c2.ev('put', '/', ev); ok('another character of the account', c2.P.hp === 50, c2.P.hp); }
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
