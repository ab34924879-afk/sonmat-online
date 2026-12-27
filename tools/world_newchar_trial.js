/* 세계지도 4차: "서버가 레벨 1 캐릭터를 직접 만든다"를 밖에서 깨뜨려 보는 시험.
   node tools/world_newchar_trial.js <서버 폴더>   서버 파일은 고치지 않고, 임시 저장소로 진짜 서버를 띄워 진짜 연결로 시험한다 */
'use strict';
const path = require('path'), S = path.resolve(process.argv[2] || 'server'), R = m => require(require.resolve(m, { paths: [S] }));
const start = require(S + '/server'), Store = require(S + '/store'), { Auth } = require(S + '/auth'), W = require(S + '/world'), WS = R('ws'), http = require('http'), C = require('crypto');
let ok = 0, bad = 0; const T = (n, v, x) => { v ? ok++ : bad++; console.log(v ? 'ok  ' : 'FAIL', n, v || x === undefined ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
const open = (port, hello) => new Promise(r => { const w = new WS('ws://127.0.0.1:' + port), q = { me: {}, ev: [], code: 0, hi: null, send: o => w.send(typeof o === 'string' ? o : JSON.stringify(o)), close() { w.close(); } };
  const beat = setInterval(() => { if (w.readyState === 1 && q.hi) w.send('{"t":"ping","c":1}'); }, 500); w.on('error', () => {}); w.on('open', () => w.send(typeof hello === 'string' ? hello : JSON.stringify(Object.assign({ t: 'hello', ver: 1, slot: 0, c: {}, v: {} }, hello))));
  w.on('message', (d, bin) => { if (bin) return; const j = JSON.parse(d); if (j.k === 'hi') { q.hi = j; Object.assign(q.me, j.me); r(q); } else if (j.k === 'e') for (const e of j.e) { q.ev.push(e); if (e.k === 'me') Object.assign(q.me, e.v); } }); w.on('close', c => { clearInterval(beat); q.code = c; r(q); }); });
const get = (port, p, body) => new Promise(r => { const q = http.request({ port, path: p, method: body ? 'POST' : 'GET' }, a => { a.resume(); a.on('end', () => r(a.statusCode)); }); q.end(body ? JSON.stringify(body) : undefined); });
(async () => {
  const st = new Store(), A = new Auth(st), s = await start({ port: 0, host: '127.0.0.1', store: st }), port = s.port;
  const acc = n => { const pw = C.randomBytes(9).toString('hex'); A.create('usr' + n, pw); return A.login('usr' + n, pw); };
  const strip = d => { const o = JSON.parse(JSON.stringify(d)); for (const k of ['nm', 'gender', 'seed', 'pos', 'tx', 'hp', 'mp', 'cds', 'buffs']) delete o[k]; /* 지금 HP와 MP는 나갈 때 적힌다: 처음 최대치(20, 10)를 넘거나 버프가 있으면 다른 것으로 본다 */ if (d.hp > 20 || d.mp > 10 || (d.buffs || []).length || Object.keys(d.cds || {}).length) o.over = [d.hp, d.mp, d.buffs, d.cds]; return JSON.stringify(o); };
  const saved = (u, k = 0) => { s.room.persist(); return st.load('t_usr' + u, k); };
  const BIG = { lv: 45, xp: 9e12, gold: 99999999, cls: 'knight', clsLv: 40, hpA: Array(44).fill(99), hp: 99999, mp: 9999, atk: 9999, eq: { w: 'w_knight+9', a: 'a_plate+9' }, bag: ['w_knight+9', 'st_star+9'], cons: { hp2: 9999 }, store: ['gold:99999999', 'w_knight+9'], bank: 99999999, sc: { enh: 99 }, enh: 99, learn: ['sk:whirl'], seed: 'mine', pos: { x: 468, y: 154, lay: 0 }, x: 468, y: 154, lay: 4 };
  /* 기준: 아무것도 부풀리지 않은 새 캐릭터 */
  let q = await open(port, { tok: acc('base'), make: { nm: '기준이', g: 'm' } }); await wait(80); const base = saved('base'), B = strip(base); q.close();
  T('기준 새 캐릭터는 레벨 1, 경험치 0, 직업 없음', base.lv === 1 && base.xp === 0 && base.cls === 'squire', base);
  console.log('     처음 모습', JSON.stringify({ lv: base.lv, gold: base.gold, bag: base.bag, eq: base.eq, cons: base.cons, store: base.store, bank: base.bank, learn: base.learn }));
  const same = async (name, u, hello, after) => { const c = await open(port, Object.assign({ tok: acc(u) }, hello)); if (after) { await after(c); } await wait(120); const d = saved(u); T(name, !!d && strip(d) === B, d ? { lv: d.lv, gold: d.gold, bag: d.bag, eq: d.eq, code: c.code } : { code: c.code }); return c; };
  (await same('만들기 요청에 레벨, 금화, 장비, 창고, 스킬을 넣어도 기준과 같음', 'a1', { make: Object.assign({ nm: '부풀림' }, BIG) })).close();
  T('넣은 씨앗(능력치 난수)도 쓰지 않음', saved('a1').seed !== 'mine');
  (await same('기기 능력(c)을 부풀려 보내도 같음', 'a2', { make: { nm: '능력치' }, c: BIG })).close();
  (await same('겉모습(v)에 레벨과 장비를 부풀려도 같음', 'a3', { make: { nm: '겉모습' }, v: { l: 45, c: 'knight', eq: BIG.eq, h: 9999, g: 1 } })).close();
  (await same('예전 저장 묶음을 함께 올려도 같음', 'a4', { make: { nm: '옛저장' }, box: { v: 2, slots: [BIG, BIG, BIG] }, slots: [BIG], save: BIG, data: BIG, char: BIG })).close();
  (await same('접속한 뒤 능력 바꾸기(c)를 여러 번 보내도 같음', 'a5', { make: { nm: '나중에' } }, async c => { for (let i = 0; i < 5; i++) c.send({ t: 'c', c: BIG }); })).close();
  (await same('__proto__ 를 넣은 원문도 같음', 'a6', { make: { nm: '프로토' } }, async c => { c.send('{"t":"c","c":{"__proto__":{"lv":45,"gold":9999999}}}'); c.send('{"t":"tr","n":"x1","op":"__proto__","__proto__":{"gold":1}}'); })).close();
  T('다른 객체가 더럽혀지지 않음', ({}).lv === undefined && ({}).gold === undefined);
  { const c = await same('만든 직후 전직, 스킬 배우기, 없는 장비 끼기, 물건 팔기를 보내도 같음', 'a7', { make: { nm: '바로전직' } }, async c => { c.send({ t: 'cls', n: 'knight' }); c.send({ t: 'study', n: 'sk:whirl' }); c.send({ t: 'eq', i: 0, n: 'w_knight+9' }); c.send({ t: 'eq', i: -1, n: 'w_knight+9' }); for (const op of ['sell', 'bank', 'take', 'put', 'enh', 'buy']) c.send({ t: 'tr', n: 'z' + op, op, i: 0, k: 'w_knight+9', it: 'w_knight+9', q: 99, c: 99, g: 9999999, v: 9999999 }); }); c.close(); }
  /* 자리: 처음 자리는 서버가 정한다 */
  { const c = await open(port, { tok: acc('p1'), make: { nm: '자리' }, c: BIG }), d = Math.hypot(c.hi.x - W.start[0], c.hi.y - W.start[1]); T('처음 자리는 서버가 정한 시작 마을 (서리 왕국을 불러도)', c.hi.l === 0 && d < 14, [c.hi.x, c.hi.y, c.hi.l]);
    c.send({ t: 'jump', x: 468.5, y: 154.6, l: 0 }); await wait(150); const h = [...s.room.heroes.values()].find(h => h.uid === 't_usrp1'); T('만든 직후 서리 왕국으로 이동 요청을 거절', Math.hypot(h.P.x - W.start[0], h.P.y - W.start[1]) < 14, [h.P.x, h.P.y]); c.close(); }
  /* 이미 있는 칸 */
  { const t = acc('e1'); let c = await open(port, { tok: t, make: { nm: '처음이름' } }); await wait(80); s.room.heroes.get('t_usre1').ch.d.gold = 777; s.room.dirty.add(s.room.heroes.get('t_usre1')); await wait(150); const c2 = await open(port, { tok: t, make: Object.assign({ nm: '덮어쓰기' }, BIG) }); await wait(120); let d = saved('e1'); T('접속 중인 칸에 다시 만들어도 덮어쓰지 않음', d.nm === '처음이름' && d.gold === 777 && d.lv === 1, d); c.close(); c2.close(); await wait(200);
    c = await open(port, { tok: t, make: Object.assign({ nm: '덮어쓰기' }, BIG), c: BIG }); await wait(120); d = saved('e1'); T('나갔다가 다시 만들어도 덮어쓰지 않음 (금화를 다시 받지 못함)', d.nm === '처음이름' && d.gold === 777, d); T('처음 만든 기록은 한 번뿐', st.ledger('t_usre1').filter(l => l.kind === 'new').length === 1); c.close(); await wait(100); }
  /* 칸 번호 */
  { const t = acc('s1'); for (const slot of [7, -1, '1', null, { a: 1 }, 1.5]) { const c = await open(port, { tok: t, slot, make: Object.assign({ nm: '칸장난' }, BIG) }); await wait(60); c.close(); await wait(60); } const n = [0, 1, 2, 3, 7, -1].filter(k => { try { return st.load('t_usrs1', k); } catch (e) { return false; } }); T('이상한 칸 번호 6가지로 만들어진 것은 첫 칸 하나뿐', n.join() === '0', n); T('그 캐릭터도 기준과 같음', strip(saved('s1')) === B); }
  /* 남의 이름과 로그인 */
  { const c = await open(port, { tok: 'x.y', make: { nm: '도둑' } }); T('가짜 로그인으로는 못 만듦', c.code === 4003, c.code); const d = await open(port, { uid: 't_usrbase', make: { nm: '도둑' } }); T('로그인 없이 남의 번호를 말해도 못 만듦', d.code === 4003 || d.code === 4002, d.code); const e = await open(port, { tok: acc('l1') }); T('만들기 요청이 없으면 만들지 않음', e.code === 4005 && !st.load('t_usrl1', 0), e.code); }
  /* 이름 */
  { let i = 0; for (const nm of ['<img src=x onerror=alert(1)>', 'a\u0000b', '\u202e이름', '   ', '', 'ㄱㄴㄷ', { toString: 1 }, ['이름'], 5, '가'.repeat(5000), '운영자\u200b']) { const u = 'n' + i++, c = await open(port, { tok: acc(u), make: { nm } }); await wait(20); const d = st.load('t_usr' + u, 0); T('쓸 수 없는 이름 거절: ' + JSON.stringify(nm).slice(0, 30), !d, d && d.nm); c.close(); } }
  { const a = await open(port, { tok: acc('d1'), make: { nm: '같은이름' } }), b = await open(port, { tok: acc('d2'), make: { nm: '같은이름' } }); await wait(80); const two = !!st.load('t_usrd1', 0) && !!st.load('t_usrd2', 0); console.log('참고', '같은 이름을 두 계정이', two ? '함께 쓸 수 있음' : '함께 쓸 수 없음'); const g = await open(port, { tok: acc('d3'), make: { nm: '운영자' } }); await wait(60); console.log('참고', '이름 "운영자"는', st.load('t_usrd3', 0) ? '만들 수 있음' : '만들 수 없음'); a.close(); b.close(); g.close(); }
  /* 정식처럼 시험 명령을 끈 서버 */
  { const r = []; for (const [p, b] of [['/account', { id: 'hack', pw: 'hackhack12', char: BIG }], ['/login', { id: 'base', pw: 'x' }], ['/warp?u=t_usrbase&x=1&y=1', null], ['/place?x=1&y=1&type=orc', null], ['/state', null], ['/reset', { a: 1 }]]) r.push(await get(port, p, b)); T('시험 명령을 끈 서버에서는 계정 만들기, 순간이동, 몬스터 놓기 명령이 모두 닫힘', r.every(c => c === 404), r); }
  /* 120명이 한꺼번에 */
  { const L = await Promise.all([...Array(120)].map((_, i) => open(port, { tok: acc('m' + i), make: { nm: '한꺼번' + i } }))); await wait(300); const P = L.filter(c => c.hi).map(c => [c.hi.x, c.hi.y]); let g = 99; for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) g = Math.min(g, Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1])); let eq = 0; for (let i = 0; i < 120; i++) if (strip(saved('m' + i)) === B) eq++; T('120명이 한꺼번에 만들어도 모두 레벨 1 기준과 같음', eq === 120, eq); T('120명의 처음 자리 간격 0.6칸 이상 (가장 가까운 거리 ' + g.toFixed(2) + '칸)', P.length === 120 && g >= .6, [P.length, g]); for (const c of L) c.close(); }
  await wait(300); await s.close(); if (st.close) st.close(); console.log(ok + '/' + (ok + bad)); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
