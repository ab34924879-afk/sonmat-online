/* 손맛 온라인 · 무기 숙련 기록 규칙 (순수 함수. 서버, 시험, 시험판 게임이 같은 파일을 쓴다)
   시험 단계라 functions/index.js 에 올리지 않았다. 정식 Firebase에는 아무것도 쓰지 않는다.
   문서 하나(계정마다) = { v:1, s:{ '0'|'1'|'2': 캐릭터 기록 }, old:[이전 캐릭터 기록], ar:별도 보관 문서로 옮긴 이전 기록 수 }
   캐릭터 기록 = { id:서버가 만든 고유 캐릭터 ID, born:만든 시각(ms), on:이 칸에 앉은 시각(되살렸으면 그때), nm, lv, k:[단검,한손검,양손검,활,지팡이], sel:고른 칭호 ID(0 없음), tk:남은 허용량, at:마지막 시각(ms), q:{접속ID:[마지막 번호,시각]} }
   같은 칸에 다른 캐릭터가 들어오면 ID가 새로 생기고 이전 기록은 old 로 옮긴다. 게임은 묶음마다 ID, 이름, 레벨을 함께 보내고, 하나라도 다른 캐릭터의 것이면 더하지 않는다.
   한계: 전투를 각자의 기기에서 계산하므로 서버는 처치가 진짜인지 알 수 없다. 여기서 막는 것은 중복, 다른 캐릭터로 섞임, 시간당 너무 많은 수뿐이다.
   그래서 이 기록에는 능력치, 경험치, 금화, 아이템 보상을 잇지 않고 거래할 수도 없다.
   캐릭터 저장(saves)에는 아무 항목도 더하지 않는다. 기록이 없으면 0에서 시작한다. 능력치와 이어지는 값은 없다. */
(function (root, make) { if (typeof module == 'object' && module.exports) module.exports = make(); else root.MASTERYCORE = make(); })(typeof self != 'undefined' ? self : this, function () {
  'use strict';
  const V = 1, N = 5, WN = ['단검', '한손검', '양손검', '활', '지팡이'], STEP = [300, 3000];
  const PER_MIN = 60, START = 600, CAP = 6000;   // 1분에 60마리까지(10레벨 전 실측 평균은 분당 4~6마리), 끊겼다 모아 보내도 6,000마리까지
  const SIDS = 6, OLD = 10, BACK_LV = 2, BACK = 7 * 864e5, GRACE = 36e5, KEEP = 100;
  /* 지운 캐릭터의 기록(old): 지운 지 7일이 안 된 것은 개수나 처치 수와 관계없이 버리지 않는다. 7일이 지난 것만 오래된 순서로 10개까지 줄인다.
     한 문서가 끝없이 커지지 않도록, KEEP 개를 넘으면 오래된 것부터 spill() 이 떼어 내 주고 서버가 별도 보관 문서(mastery/{uid}/old/{ID})로 옮긴다. ar: 그렇게 옮긴 수
     되찾을 수 있는 기간은 꼭 7일(BACK)이고, 치우는 것은 한 시간(GRACE) 더 지난 뒤다. 두 서버의 시계가 조금 달라도 7일 직전의 복구보다 정리가 먼저 지우는 일이 없게 */
  function trim(old, now) {
    while (old.length > OLD) { const i = old.findIndex(o => now - (o.end || 0) >= BACK + GRACE); if (i < 0) break; old.splice(i, 1); }
  }
  function spill(doc, now) {
    if (doc.old.length > KEEP) trim(doc.old, now);
    const n = doc.old.length - KEEP; if (n <= 0) return [];
    doc.old.sort((a, b) => a.end - b.end); doc.ar = (doc.ar || 0) + n; return doc.old.splice(0, n);
  }
  // 칭호 ID: 11~15 한 무기 300, 21~25 한 무기 3,000, 90 다섯 무기 모두 300. 이름은 여기서만 바꾸면 되고 저장은 숫자뿐이다
  const end = w => (w.charCodeAt(w.length - 1) - 0xAC00) % 28, has = w => end(w) ? '을' : '를', is = w => end(w) ? '이' : '가';
  const TITLES = {};
  WN.forEach((w, i) => { TITLES[11 + i] = `${w}${has(w)} 든 모험가`; TITLES[21 + i] = `${w}${is(w)} 손에 익은 모험가`; });
  TITLES[90] = '다섯 무기를 경험한 모험가';
  const titles = k => { const o = []; for (let i = 0; i < N; i++) { if (k[i] >= STEP[0]) o.push(11 + i); if (k[i] >= STEP[1]) o.push(21 + i); } if (k.every(v => v >= STEP[0])) o.push(90); return o; };

  const int = v => Number.isSafeInteger(v) && v >= 0, copy = o => JSON.parse(JSON.stringify(o));
  const fresh = (hero, now, id) => ({ id, born: now, on: now, nm: hero.nm, lv: hero.lv, k: [0, 0, 0, 0, 0], sel: 0, tk: START, at: now, q: {} });
  // 망가진 기록이 와도 접속을 막지 않는다. 읽을 수 있는 숫자만 살린다
  function read(doc) {
    const d = doc && typeof doc == 'object' ? copy(doc) : {}, s = {};
    for (const x of ['0', '1', '2']) { const r = d.s && d.s[x]; if (!r || typeof r.nm != 'string') continue;
      const k = Array.from({ length: N }, (_, i) => int(r.k && r.k[i]) ? r.k[i] : 0);
      s[x] = Object.assign({}, r, { id: typeof r.id == 'string' ? r.id : '', born: int(r.born) ? r.born : 0, on: int(r.on) ? r.on : int(r.born) ? r.born : 0, k, lv: int(r.lv) ? r.lv : 1, sel: titles(k).includes(r.sel) ? r.sel : 0, tk: int(r.tk) ? r.tk : START, at: int(r.at) ? r.at : 0, q: r.q && typeof r.q == 'object' ? r.q : {} }); }
    return Object.assign({}, d, { v: V, s, old: Array.isArray(d.old) ? d.old : [], ar: int(d.ar) ? d.ar : 0 });
  }
  // 이 게임은 레벨이 내려가지 않고 이름을 바꿀 수 없다. 이름이 다르거나 1레벨로 돌아갔으면 지우고 새로 만든 캐릭터다
  const same = (a, b) => a.nm === b.nm && !(b.lv === 1 && a.lv >= 2);
  function shelve(doc, slot, now) {
    const r = doc.s[slot]; delete doc.s[slot];
    if (r && r.k.some(v => v)) { doc.old.push({ id: r.id, born: r.born, nm: r.nm, lv: r.lv, k: r.k, sel: r.sel, at: r.at, end: now }); trim(doc.old, now); }
  }
  const bring = (doc, slot, hero, now, i) => { const o = doc.old.splice(i, 1)[0]; return doc.s[slot] = Object.assign(fresh(hero, now, o.id), { born: o.born || now, k: o.k, sel: o.sel }); };
  /* 운영자가 저장을 복구해 줄 때 쓰는 되돌리기(서버에서만). 자동으로 알아볼 수 없는 경우(1레벨, 더 낮은 레벨로 복구)도 고유 ID로 되찾는다 */
  function revive(doc, slot, hero, id, now) {
    const d = read(doc), i = d.old.findIndex(o => o.id === id && now - o.end < BACK); if (i < 0 || !hero || d.old[i].nm !== hero.nm) return null;
    const o = d.old.splice(i, 1)[0]; if (d.s[slot]) shelve(d, slot, now); d.old.push(o); bring(d, slot, hero, now, d.old.length - 1); return d;
  }
  // 새 캐릭터는 늘 1레벨에서 시작하므로, 빈 칸에 그 레벨 이상의 같은 이름이 나타나면 저장이 복구된 것이다
  const fits = (o, hero, now) => o.nm === hero.nm && o.lv >= BACK_LV && hero.lv >= o.lv && now - o.end < BACK;
  // 이 문서 안에서는 맞는 기록을 찾지 못해 별도 보관 문서까지 찾아봐야 하는가
  function lost(doc, slot, hero, now) { const d = read(doc), r = d.s[slot]; return d.ar > 0 && !(r && same(r, hero)) && !d.old.some(o => fits(o, hero, now)); }
  /* heroes: 지금 저장의 세 칸(없으면 생략). 운영자가 다른 칸에 복구했는데 지운 소식이 아직 오지 않았으면, 옛 칸에 남아 있는 그 캐릭터의 기록을 데려온다 */
  function seat(doc, slot, hero, now, newId, arc, heroes) {
    const r = doc.s[slot];
    if (r && same(r, hero)) { r.lv = Math.max(r.lv, hero.lv); if (!r.id) r.id = newId(); return r; }
    if (r) shelve(doc, slot, now);
    if (heroes) for (const x of ['0', '1', '2']) { const o = doc.s[x]; if (x == slot || !o || heroes[x] && same(o, heroes[x]) || !fits({ nm: o.nm, lv: o.lv, end: now }, hero, now)) continue;
      delete doc.s[x]; o.on = now; o.lv = hero.lv; if (!o.id) o.id = newId(); return doc.s[slot] = o; }
    // 가장 최근에 지운 것을 되돌린다. 별도 보관 문서에는 늘 더 오래된 것만 있으므로 나중에 본다
    for (let i = doc.old.length - 1; i >= 0; i--) if (fits(doc.old[i], hero, now)) return bring(doc, slot, hero, now, i);
    if (arc && fits(arc, hero, now)) { doc.old.push(arc); doc.ar = Math.max(0, doc.ar - 1); return bring(doc, slot, hero, now, doc.old.length - 1); }
    return doc.s[slot] = fresh(hero, now, newId());
  }
  /* 캐릭터 저장이 바뀔 때 서버가 부른다. 지워진 캐릭터의 기록을 떼어 내고 되살아난 캐릭터의 기록은 돌려놓는다. 바뀐 것이 없으면 null
     소식은 늦게, 두 번, 거꾸로 올 수 있고 되살린 칸이 지운 칸과 다를 수도 있다. 그래서 온 순서나 칸 번호가 아니라 시각과 지금 저장으로 정한다:
       at: 그 저장이 쓰인 시각(서버 시계). 그보다 나중에 앉았거나 그 뒤에도 처치를 센 기록(새 캐릭터이거나 되살린 캐릭터)은 건드리지 않는다
       cur: 지금 저장의 세 칸(없으면 생략). 살아 있는 캐릭터의 기록은 어느 소식이 와도 옮기지 않는다
     이미 옮겨진 기록에 더 늦은 삭제의 소식이 오면 지운 시각만 뒤로 고친다(7일은 마지막으로 지운 때부터). 앞으로 당기지는 않는다 */
  function saved(doc, before, after, at, cur, newId) {
    const d = read(doc), X = [0, 1, 2]; let ch = false;
    const mine = (r, h) => !!(r && h && same(r, h)), live = o => cur && cur.some(c => c && fits({ nm: o.nm, lv: o.lv, end: at }, c, at));
    for (const x of X) { const b = before[x]; if (!b || after[x] && same(b, after[x])) continue;
      const y = [x, ...X].find(y => d.s[y] && d.s[y].nm === b.nm && (y === x || !(cur && mine(d.s[y], cur[y])))), r = d.s[y];
      if (r) { if (r.on >= at || r.at > at || live(r)) continue; r.lv = Math.max(r.lv, b.lv); /* 마지막 묶음 뒤에 오른 레벨: 1로 남으면 복구한 캐릭터로 알아보지 못한다 */ shelve(d, y, at); ch = true; if (r.k.some(v => v)) continue; }
      const o = last(d.old, b); if (o && o.end < at) { o.end = at; ch = true; } }
    for (const x of X) { const a = after[x], c = cur && cur[x]; if (!a || before[x] && same(before[x], a) || !c || !same(a, c)) continue;
      const now = d.s[x], got = mine(now, c); if (got && (now.born <= at || c.lv < BACK_LV)) continue;
      if (c.lv < BACK_LV) { /* 새로 만든 캐릭터: 같은 이름의 이전 기록이 있으면 나중에 잘못 이어지지 않게 빈 기록을 미리 앉힌다 */
        if (newId && !now && last(d.old, { nm: c.nm, lv: Infinity })) { d.s[x] = fresh(c, at, newId()); ch = true; } continue; }
      /* 되살아남: 접속할 때까지 미루면 그사이 7일이 지나 못 찾을 수 있어 그 자리에서 돌려놓는다. 옛 칸에 남아 있으면 그대로 옮긴다 */
      const y = X.find(y => y !== x && d.s[y] && d.s[y].nm === c.nm && !mine(d.s[y], cur[y]) && fits({ nm: c.nm, lv: d.s[y].lv, end: at }, c, at)), o = last(d.old, c); if (y == null && !(o && fits(o, c, at))) continue;
      const r = y != null && d.s[y]; if (r) delete d.s[y]; if (now && !got) shelve(d, x, at); if (r) { r.on = at; d.s[x] = r; } else bring(d, x, c, at, d.old.indexOf(o)); ch = true;
      /* 이 소식보다 먼저 접속해 이미 새 기록으로 세고 있었으면 두 기록을 하나로 더한다. 게임이 아는 새 ID(was)로 온 묶음도 계속 받는다 */
      if (got) { const n = d.s[x]; n.k = n.k.map((v, i) => v + now.k[i]); n.q = now.q; n.tk = now.tk; n.at = now.at; n.was = now.id; if (!n.sel) n.sel = now.sel; } }
    return ch ? d : null;
  }
  // 저장 b 의 캐릭터로 보이는 이전 기록 가운데 가장 최근 것
  const last = (old, b) => old.filter(o => o.nm === b.nm && o.lv <= b.lv).sort((p, q) => q.end - p.end)[0];
  const view = r => ({ id: r.id, k: r.k.slice(), sel: r.sel, titles: titles(r.k) });

  /* 요청 하나를 처리한다. doc: 지금 문서(없으면 null), hero: 서버가 saves에서 직접 읽은 그 칸의 캐릭터 {nm, lv}
     m = { slot, op:'get' } | { slot, op:'add', sid, seq, add:[5] } | { slot, op:'title', sel }. 모두 id(아는 경우), nm, lv 를 함께 보낸다
     newId: 새 캐릭터 ID를 만드는 함수(서버의 난수). arc: 별도 보관 문서에서 찾은 기록(없으면 생략)
     op:'seat' 은 기록을 읽되, 고유 ID가 아직 없으면 만들어 적는다(전직 직전 확인용)
     반환 { doc: 바뀐 문서 또는 null(쓸 것 없음), out: 돌려줄 값 } */
  function handle(doc, hero, m, now, newId, arc, heroes) {
    const no = why => ({ doc: null, out: { ok: false, why } });
    if (!m || ![0, 1, 2].includes(m.slot)) return no('slot');
    if (!hero || typeof hero.nm != 'string' || !(hero.lv >= 1)) return no('nosave');
    // 클라우드 저장이 아직 이 캐릭터로 바뀌지 않았다(방금 만든 캐릭터). 게임은 묶음을 들고 있다가 다시 보낸다
    if (m.nm !== hero.nm || !int(m.lv) || m.lv < hero.lv) return no('wait');
    const d = read(doc), had = d.s[m.slot], hid = had && had.id, r = seat(d, m.slot, hero, now, newId, arc, heroes), isNew = r !== had;
    // 지운 캐릭터가 남긴 묶음(다른 기기에 있던 것)은 새 캐릭터에 더하지 않는다
    if (m.op != 'get' && m.id && m.id !== r.id && m.id !== r.was) return no('other');
    if (m.op == 'get') return { doc: null, out: { ok: true, ...view(r), id: isNew ? '' : r.id } };
    if (m.op == 'seat') return { doc: isNew || !hid ? d : null, out: { ok: true, ...view(r) } };
    if (m.op == 'title') {
      if (m.sel !== 0 && !titles(r.k).includes(m.sel)) return no('locked');
      if (r.sel === m.sel && !isNew) return { doc: null, out: { ok: true, ...view(r) } };
      r.sel = m.sel; return { doc: d, out: { ok: true, ...view(r) } };
    }
    if (m.op != 'add') return no('op');
    if (typeof m.sid != 'string' || !/^[a-z0-9]{8,24}$/.test(m.sid) || !int(m.seq) || m.seq < 1) return no('id');
    if (!Array.isArray(m.add) || m.add.length !== N || !m.add.every(int)) return no('add');
    const sum = m.add.reduce((a, b) => a + b, 0); if (!sum || sum > CAP) return no('add');
    const last = r.q[m.sid] ? r.q[m.sid][0] : 0;
    // 이미 받은 묶음을 다시 보낸 것: 더하지 않고 지금 값만 돌려준다
    if (m.seq <= last) return { doc: null, out: { ok: true, dup: true, got: 0, ...view(r) } };
    r.tk = Math.min(CAP, r.tk + Math.floor(Math.max(0, now - r.at) / 60000 * PER_MIN)); r.at = now;
    let left = Math.min(sum, r.tk), got = 0;
    for (let i = 0; i < N; i++) { const n = Math.min(m.add[i], left); r.k[i] += n; left -= n; got += n; }
    r.tk -= got; r.q[m.sid] = [m.seq, now];
    const ks = Object.keys(r.q); if (ks.length > SIDS) { ks.sort((a, b) => r.q[a][1] - r.q[b][1]); delete r.q[ks[0]]; }
    return { doc: d, out: { ok: true, got, cut: sum - got, ...view(r) } };
  }
  const size = doc => new TextEncoder().encode(JSON.stringify(doc)).length;   // 문서 크기 어림(바이트)
  return { V, N, WN, STEP, PER_MIN, START, CAP, TITLES, OLD, KEEP, BACK, GRACE, titles, read, handle, saved, last, revive, lost, fits, spill, size };
});
