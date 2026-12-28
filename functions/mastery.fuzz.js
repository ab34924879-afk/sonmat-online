/* node mastery.fuzz.js [판 수] [씨앗] : 숙련 기록이 두 번 더해지거나, 섞이거나, 사라지지 않는지 무작위로 확인. 게임과 서버에는 쓰지 않는다
   한 판에 섞는 것: 기기 여러 대와 접속 ID 수십 개, 답을 잃은 요청, 예전 요청을 아무 때나 다시 보냄, 같은 이름으로 다시 만들기(1레벨과 2레벨 이상), 다른 칸과 예전 레벨로 복구,
     삭제와 복구 소식이 늦게, 두 번, 거꾸로 옴, 7일이 넘은 뒤의 복구, 도중에 도는 정리, 같은 캐릭터가 두 칸에 있음, 문서가 저장소를 다녀옴
   늘 지켜야 할 것: 서버의 수 <= 그 캐릭터로 실제 잡은 수(중복과 섞임 0). 끝에 모두 보내면, 7일 안에만 되살린 캐릭터는 서버의 수 = 실제 수(소실 0) */
const M = require('./mastery'), N = +process.argv[2] || 20000; let sd = +process.argv[3] || 7;
const R = () => (sd = Math.imul(sd ^ sd >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, ((sd ^ sd >>> 13) >>> 0) / 2 ** 32), I = n => Math.floor(R() * n), cp = o => o == null ? o : JSON.parse(JSON.stringify(o)), DAY = 864e5;
const bad = {}, ex = {}, seen = {}; const hit = k => seen[k] = (seen[k] || 0) + 1; let idn = 0; const sum = a => a.reduce((x, y) => x + y, 0);
for (let g = 0; g < N; g++) {
  let now = 1.8e12, upd = now, slots = [null, null, null]; const rec = new Map(), runs = new Map(), C = [], ev = [], sent = [], log = [];
  const no = w => { bad[w] = (bad[w] || 0) + 1; ex[w] = ex[w] || { g, log: log.slice(-40) }; };
  const raw = () => JSON.stringify({ v: 2, slots }), L = (...a) => log.push([...a, now - 1.8e12]);
  const write = f => { const b = raw(); f(); const a = raw(); now++; upd = now; if (a !== b) ev.push({ b, a, at: now, n: 1 + (R() < .3 ? 1 + I(2) : 0) }); };
  const say = e => { const d = M.diff(e.b, e.a); for (const [K, k] of [[d.gone, 'gone'], [d.back, 'back']]) for (const c of K) { const n = rec.get(c) && M.note(cp(rec.get(c)), k, e.at); if (n) rec.set(c, cp(n)); } };
  const srv = m => { now += 1 + I(50); const k = m.cn + '/' + m.sid, x = M.handle(raw(), upd, cp(rec.get(m.cn)), cp(runs.get(k)), cp(m), now); if (x.doc) rec.set(m.cn, cp(x.doc)); if (x.run) runs.set(k, cp(x.run)); return cp(x.out); };
  const make = lv => { const c = { cn: (++idn).toString(16).padStart(32, '0'), nm: R() < .7 ? '같은이름' : '캐릭' + I(3), lv, K: [0, 0, 0, 0, 0], late: false, del: 0, dev: [] }; C.push(c); return c; };
  // 기기: 캐릭터마다 자기 접속 ID, 누적 수, 서버가 받았다고 아는 수
  const dev = c => { if (!c.dev.length || R() < (g % 5 ? .25 : .9)) { c.dev.push({ sid: 'dev' + String(++idn).padStart(9, '0'), ep: 0, c: [0, 0, 0, 0, 0] }); } return c.dev[I(c.dev.length)]; };
  const send = (c, d, lose) => { const s = slots.findIndex(h => h && h.cn === c.cn); if (s < 0) return; const m = { op: 'add', slot: s, cn: c.cn, sid: d.sid, ep: d.ep, c: d.c.slice() }; sent.push(m); const o = srv(m); L('보냄', c.cn.slice(-3), d.sid.slice(-3), m.c.join(), o.ok ? o.k.join() : o.why, lose ? '답 잃음' : '');
    if (o.why === 'ep') { if (!lose) { c.drop = true; d.c = [0, 0, 0, 0, 0]; d.sid = 'dev' + String(++idn).padStart(9, '0'); d.ep = o.ep; } return; } if (o.ok && !lose) { d.ep = o.ep; if (o.ack.some((v, i) => v > d.c[i])) no('보낸 것보다 많이 받았다고 함'); } };
  const check = () => { for (const c of C) { const r = rec.get(c.cn); if (r && r.k.some((v, i) => v > c.K[i])) return no('실제보다 많음'); } };
  for (let step = 0; step < 24; step++) { now += R() < .7 ? I(6e5) : I(3 * DAY); const s = I(3), h = slots[s], c = h && C.find(x => x.cn === h.cn), q = g % 5 ? R() : R() * .6;
    if (!h) { const dead = C.filter(x => x.snap && !slots.some(y => y && y.cn === x.cn));
      if (dead.length && q < .55) { const x = dead[I(dead.length)]; if (now + 1 - x.del >= M.BACK) { x.late = true; hit('7일 넘은 복구'); } else hit('7일 안의 복구'); const old = R() < .3 ? { ...x.snap, lv: 1 + I(x.snap.lv) } : x.snap; L('복구', x.cn.slice(-3), s, old.lv); write(() => slots[s] = cp(old)); }
      else { const x = make(R() < .5 ? 1 : 2 + I(8)); if (C.some(y => y !== x && y.nm === x.nm && y.del)) hit('같은 이름으로 다시 만듦'); L('새로', x.cn.slice(-3), x.nm, s, x.lv); write(() => slots[s] = { cn: x.cn, nm: x.nm, lv: x.lv }); } }
    else if (q < .5) { const d = dev(c), n = 1 + I(9), w = I(5); if (R() < .3) write(() => slots[s].lv++); c.K[w] += n; d.c[w] += n; if (c.late) c.after = (c.after || 0) + n; if (R() < .8) { const lose = R() < .3; if (lose) hit('답 잃음'); send(c, d, lose); if (lose && R() < .5) send(c, d); } }
    else if (q < .58) srv({ op: 'get', slot: s, cn: c.cn, sid: 'reader0001' });
    else if (q < .8) { L('지움', c.cn.slice(-3), s); write(() => { c.snap = cp(slots[s]); slots[s] = null; }); c.del = now; c.after = 0; }
    else if (q < .84) { const e = slots.findIndex(x => !x); if (e >= 0) { L('두 칸', c.cn.slice(-3)); write(() => slots[e] = cp(slots[s])); hit('같은 캐릭터가 두 칸'); const o = srv({ op: 'add', slot: e, cn: c.cn, sid: 'copy000001', ep: 0, c: [1, 0, 0, 0, 0] }); if (o.ok && rec.get(c.cn).slot !== e) no('두 칸 모두 받음'); if (o.ok) c.K[0] += o.got; write(() => slots[e] = null); } }
    while (sent.length && R() < .4) { hit('예전 요청을 다시 보냄'); const m = sent[I(sent.length)], s2 = R() < .5 ? slots.findIndex(x => x && x.cn === m.cn) : m.slot; const o = srv({ ...m, slot: s2 < 0 ? m.slot : s2 }); L('다시', m.cn.slice(-3), m.sid.slice(-3), m.c.join(), o.ok ? o.k.join() : o.why); }
    while (ev.length && R() < .4) { const i = I(ev.length), e = ev[i]; if (i) hit('소식 순서가 바뀜'); now++; say(e); if (!--e.n) ev.splice(i, 1); else hit('소식이 두 번'); }
    if (R() < .15) for (const [cn, r] of rec) { if (ev.some(e => now - e.at > DAY && (e.a + e.b).includes(cn))) continue; /* 하루가 지난 소식은 이미 대기 표에 있다: 정리가 건너뛴다 */ const w = M.wipe(cp(r), now, slots.some(x => x && x.cn === cn)); if (w) { hit('정리'); rec.set(cn, cp(w)); if (w.clean && R() < .7) for (const k of [...runs.keys()]) if (k.startsWith(cn) && runs.get(k).ep !== w.ep) runs.delete(k); } }
    check(); }
  while (ev.length) { const i = I(ev.length), e = ev[i]; now++; say(e); if (!--e.n) ev.splice(i, 1); }
  for (const c of C) { if (!slots.some(x => x && x.cn === c.cn)) { const r = rec.get(c.cn); if (r && sum(r.k) && !(r.due > 0)) no('지운 캐릭터에 치울 때가 없음'); continue; } for (let i = 0; i < 3; i++) for (const d of c.dev) send(c, d); const r = rec.get(c.cn), k = r ? r.k : [0, 0, 0, 0, 0];
    if (r && r.due) no('살아 있는 캐릭터에 치울 때가 있음'); if (r && r.nm !== c.nm) no('다른 이름의 기록');
    if (!c.late) { if (k.join() !== c.K.join()) no('처치 수가 다름'); } else if (sum(k) < (c.after || 0) && !c.drop) no('되살린 뒤의 처치가 사라짐'); }
  for (const m of sent) srv(m); check();
  if (new Set(C.map(c => c.dev.length)).size && C.some(c => c.dev.length > 6)) hit('접속 ID 일곱 개 이상'); }
console.log(JSON.stringify({ 판: N, 어긋남: bad, 겪은_상황: seen })); for (const w in ex) console.log(w, ex[w].g, ex[w].log.map(x => x.join(' ')).join('\n  ')); process.exit(Object.keys(bad).length ? 1 : 0);
