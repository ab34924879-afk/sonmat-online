/* node mastery.fuzz.js [판 수] [씨앗] : 저장 소식이 늦게, 두 번, 거꾸로 와도 처치 수가 사라지거나 섞이지 않는지 무작위로 확인
   LAG=날 수: 소식이 가장 늦게 오는 때(기본 1일. Firebase가 다시 보내 주는 한도). 그보다 길게 잡으면 7일 복구 기간과 엇갈리는 극단까지 본다
   CORE=다른 mastery.js 로 옛 규칙을 같은 시험에 넣어 견준다. 게임과 서버에는 쓰지 않는다 */
const path = require('path'), M = require(process.env.CORE ? path.resolve(process.env.CORE) : './mastery');
const N = +process.argv[2] || 20000, HOUR = 36e5, DAY = 864e5, LAG = (+process.env.LAG || 1) * DAY; let sd = +process.argv[3] || 7; const R = () => (sd = Math.imul(sd ^ sd >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, ((sd ^ sd >>> 13) >>> 0) / 2 ** 32), I = n => Math.floor(R() * n), cp = o => JSON.parse(JSON.stringify(o));
const bad = {}, ex = {}; let lost = 0, idn = 0; const nid = () => 'id' + ++idn;
for (let g = 0; g < N; g++) { const same = g % 4 === 3;   // 네 판에 한 판은 이름이 모두 같다
  let doc = null, now = 1.8e12, slots = [null, null, null], ev = [], log = [], cn = 0; const C = [], hv = h => h && { nm: h.nm, lv: h.lv }, no = w => { bad[w] = (bad[w] || 0) + 1; ex[w] = ex[w] || { g, log }; };
  const save = f => { const b = slots.map(hv); f(); const a = slots.map(hv); if (b.some((x, i) => JSON.stringify(x) !== JSON.stringify(a[i]))) ev.push({ b, a, at: now, n: 1 + (R() < .35 ? 1 + I(2) : 0) }); };
  const say = e => { log.push(['소식', e.at - 1.8e12]); if (doc) doc = M.saved(doc, e.b, e.a, e.at, slots.map(hv), nid) || doc; };
  const ask = (s, op, add) => { const h = slots[s]; const r = M.handle(doc, hv(h), { op, slot: s, nm: h.nm, lv: h.lv, id: '', sid: 'fuzzfuzz1', seq: ++cn, add }, now, nid, null, slots.map(hv)); if (r.doc) doc = cp(r.doc); if (!r.out.ok) return no('요청 거절 ' + r.out.why); if (add) { h.k += r.out.got; } h.rec = r.out.id; };
  for (let step = 0; step < 14; step++) { const to = now + 1 + (R() < .5 ? I(6e4) : I(2 * DAY));
    for (;;) { const i = ev.findIndex(e => e.at + LAG <= to); if (i < 0) break; const e = ev[i]; now = Math.max(now, e.at + LAG); say(e); if (!--e.n) ev.splice(i, 1); } now = Math.max(now + 1, to); const s = I(3), h = slots[s], q = R();
    if (!h) { const back = C.filter(c => c.del && !c.live && now - c.del < M.BACK && c.lv >= 2 && (!same || C.filter(o => o !== c && o.del > 0).length === 0)); if (back.length && q < .6) { const c = back[I(back.length)]; log.push(['복구', c.nm, s, now - 1.8e12]); save(() => { slots[s] = c; c.live = true; }); } else { const c = { nm: same ? '같은이름' : '캐릭' + C.length, lv: 1, k: 0, live: true }; C.push(c); log.push(['새로', c.nm, s, now - 1.8e12]); save(() => { slots[s] = c; }); } }
    else if (q < .4) { const n = 1 + I(50); if (h.lv < 2 || R() < .4) save(() => { h.lv += 1 + I(3); }); log.push(['처치', h.nm, n, now - 1.8e12]); ask(s, 'add', [0, n, 0, 0, 0]); }
    else if (q < .5) ask(s, 'seat'); else if (q < .9) { log.push(['지움', h.nm, s, now - 1.8e12]); save(() => { slots[s] = null; h.live = false; h.del = now; }); }
    while (ev.length && R() < .45) { const i = I(ev.length), e = ev[i]; now += 1; say(e); if (!--e.n) ev.splice(i, 1); } }
  while (ev.length) { const i = I(ev.length), e = ev[i]; now += 1; say(e); if (!--e.n) ev.splice(i, 1); }
  const d = M.read(doc), all = [...Object.values(d.s), ...d.old], sum = all.reduce((a, r) => a + r.k[1], 0), want = C.reduce((a, c) => a + c.k, 0); const dead = C.some(c => !c.live && now - c.del >= M.BACK);
  if (all.length !== new Set(all.map(r => r.id)).size) no('같은 기록이 둘'); if (!dead && sum !== want) { lost += want - sum; no('처치 수 합이 다름'); }
  if (!same) for (const c of C) { if (!c.k) continue; const r = all.find(o => o.id === c.rec || o.nm === c.nm); if (!c.live && now - c.del >= M.BACK) continue; if (!r) { no('기록이 사라짐'); continue; } if (r.k[1] !== c.k) no('기록의 처치 수가 다름'); const i = d.old.indexOf(r); if (c.live) { if (i >= 0) no('살아 있는 캐릭터의 기록이 이전 기록에 있음'); } else if (i < 0) no('지운 캐릭터의 기록이 칸에 남음'); else if (r.end < c.del) no('지운 시각이 마지막 삭제보다 이름'); } }
console.log(JSON.stringify({ 판: N, 어긋남: bad })); for (const w in ex) console.log(w, JSON.stringify(ex[w]).slice(0, 900)); process.exit(Object.keys(bad).length ? 1 : 0);
