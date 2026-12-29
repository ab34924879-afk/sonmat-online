/* 손맛 온라인 · 무기 숙련 기록 규칙 2판 (순수 함수. 서버, 시험, 시험판 게임이 같은 파일을 쓴다)
   시험 단계라 functions/index.js 에 올리지 않았다. 정식 Firebase에는 아무것도 쓰지 않는다.

   1판은 계정마다 문서 하나에 칸 번호로 기록을 두고, 이름과 레벨로 같은 캐릭터인지 짐작하고, 최근 접속 여섯 개의 번호만 기억했다.
   그래서 짐작이 틀리거나 잊은 번호가 다시 오면 기록이 섞이거나 두 번 더해졌다. 2판은 짐작하고 잊는 부분을 없앤다:
     캐릭터 고유 번호 cn: 캐릭터를 만들 때 한 번 정해져 저장 칸에 함께 다니는 32자리 수. 복구한 저장에도 같은 번호가 들어 있다. 기록은 칸이 아니라 이 번호에 붙는다.
       서버는 번호를 저장(saves)에서 직접 읽고, 처음 본 번호를 이름과 함께 등록한다. 이름, 칸, 레벨로 이어 붙이는 일은 없다
     누적 수: 게임은 "이번에 몇 마리"가 아니라 "이 접속에서 지금까지 몇 마리"를 보낸다. 서버는 접속마다 받은 누적 수를 적어 두고 늘어난 만큼만 더한다.
       같은 요청이 몇 번, 어떤 순서로, 얼마나 늦게 와도 늘어난 만큼은 0이다. 접속 기록은 캐릭터가 있는 동안 지우지 않는다
     삭제와 복구: 기록을 옮기지 않는다. 가장 늦은 삭제 시각과 가장 늦은 복구 시각만 적으므로 소식의 순서가 바뀌거나 두 번 와도 결과가 같다

   mastery/{uid}/chars/{cn} = { v:2, ep:기록의 차수, nm, lv, slot:마지막으로 앉은 칸, born, k:[단검,한손검,양손검,활,지팡이], sel:고른 칭호 ID(0 없음), tk:남은 허용량, at,
                                gone:마지막 삭제, back:살아 있던 것을 마지막으로 안 때(저장이 쓰인 시각), due:치워도 되는 시각(0 없음), rev:바뀐 횟수, prev:7일이 지나 떼어 둔 기록 }
   mastery/{uid}/chars/{cn}/runs/{sid} = { ep, c:[받은 누적 수 다섯], at }
   한계: 전투를 각자의 기기에서 계산하므로 서버는 처치가 진짜인지 알 수 없다. 시간당 너무 많은 수만 막는다.
   그래서 이 기록에는 능력치, 경험치, 금화, 아이템 보상을 잇지 않고 거래할 수도 없다. 저장에 번호가 없으면 0에서 시작한다. */
(function (root, make) { if (typeof module == 'object' && module.exports) module.exports = make(); else root.MASTERYCORE = make(); })(typeof self != 'undefined' ? self : this, function () {
  'use strict';
  const V = 2, N = 5, WN = ['단검', '한손검', '양손검', '활', '지팡이'], STEP = [300, 3000];
  const PER_MIN = 60, START = 600, CAP = 6000;   // 1분에 60마리까지(10레벨 전 실측 평균은 분당 4~6마리), 끊겼다 모아 보내도 한 번에 6,000마리까지. 넘은 것은 버리지 않고 다음에 받는다
  const DAY = 864e5, BACK = 7 * DAY, GRACE = 2 * DAY;   // 되찾을 수 있는 기간은 꼭 7일. 치우는 것은 이틀 더 지난 뒤: Firebase가 소식을 다시 보내는 한도(하루)보다 길어야 7일째의 복구를 모르고 치우지 않는다
  const CN = /^[0-9a-f]{32}$/, SID = /^[a-z0-9]{8,24}$/;
  // 칭호 ID: 11~15 한 무기 300, 21~25 한 무기 3,000, 90 다섯 무기 모두 300. 이름은 여기서만 바꾸면 되고 저장은 숫자뿐이다
  const end = w => (w.charCodeAt(w.length - 1) - 0xAC00) % 28, has = w => end(w) ? '을' : '를', is = w => end(w) ? '이' : '가';
  const TITLES = {};
  WN.forEach((w, i) => { TITLES[11 + i] = `${w}${has(w)} 든 모험가`; TITLES[21 + i] = `${w}${is(w)} 손에 익은 모험가`; });
  TITLES[90] = '다섯 무기를 경험한 모험가';
  const titles = k => { const o = []; for (let i = 0; i < N; i++) { if (k[i] >= STEP[0]) o.push(11 + i); if (k[i] >= STEP[1]) o.push(21 + i); } if (k.every(v => v >= STEP[0])) o.push(90); return o; };


  const int = v => Number.isSafeInteger(v) && v >= 0, num = (v, d) => int(v) ? v : d, copy = o => JSON.parse(JSON.stringify(o)), zero = () => [0, 0, 0, 0, 0];
  const five = a => Array.from({ length: N }, (_, i) => num(a && a[i], 0));
  /* 저장 글자에서 세 칸의 캐릭터를 읽는다. 읽을 수 없는 저장은 빈 칸 셋 */
  function heroes(raw) {
    let o = null; try { o = typeof raw == 'string' ? JSON.parse(raw) : raw; } catch (e) { }
    return [0, 1, 2].map(i => { const c = o && (Array.isArray(o.slots) ? o.slots[i] : i === 0 ? o : null);
      return c && c.lv >= 1 ? { cn: typeof c.cn == 'string' && CN.test(c.cn) ? c.cn : '', nm: String(c.nm || '').slice(0, 24), lv: Math.floor(c.lv) } : null; });
  }
  // 망가진 문서가 와도 접속을 막지 않는다. 읽을 수 있는 숫자만 살린다
  function read(d) {
    if (!d || typeof d != 'object') return null; const k = five(d.k), p = d.prev && typeof d.prev == 'object' ? { k: five(d.prev.k), sel: num(d.prev.sel, 0), gone: num(d.prev.gone, 0), to: num(d.prev.to, 0) } : null;
    const r = { v: V, ep: Math.max(1, num(d.ep, 1)), nm: String(d.nm || ''), lv: num(d.lv, 1), slot: [0, 1, 2].includes(d.slot) ? d.slot : 0, born: num(d.born, 0), k, sel: titles(k).includes(d.sel) ? d.sel : 0, tk: num(d.tk, START), at: num(d.at, 0), gone: num(d.gone, 0), back: num(d.back, 0), due: num(d.due, 0), rev: num(d.rev, 0) };
    if (p) r.prev = p; if (d.clean) r.clean = true; return r;
  }
  const fresh = (h, slot, now) => ({ v: V, ep: 1, nm: h.nm, lv: h.lv, slot, born: now, k: zero(), sel: 0, tk: START, at: now, gone: 0, back: 0, due: 0, rev: 0 });
  /* 7일이 지나 되살아난 캐릭터는 0에서 시작한다. 떼어 둔 기록은 남겨 두고, 사실은 7일 안의 복구였다는 소식이 늦게 오면 도로 더한다 */
  function lapse(r, to) { if (r.k.some(v => v)) r.prev = { k: r.k, sel: r.sel, gone: r.gone, to }; r.k = zero(); r.sel = 0; }
  function unlapse(r) { r.k = r.k.map((v, i) => v + r.prev.k[i]); if (!r.sel) r.sel = r.prev.sel; delete r.prev; }
  const due = r => { r.due = r.gone > r.back ? r.gone + BACK + GRACE : 0; };
  /* 삭제 또는 복구 소식 하나. at: 그 저장이 쓰인 시각(서버 시계). 바뀐 것이 없으면 null */
  function note(doc, kind, at) {
    const r = read(doc); if (!r) return null; const was = JSON.stringify(r), p = r.prev;
    if (kind == 'gone') { if (p && at > p.gone && at < p.to && p.to - at < BACK) unlapse(r); if (at > r.gone) r.gone = at; }
    else { if (p && at >= p.gone && at - p.gone < BACK) unlapse(r); else if (at > r.gone && r.gone > r.back && at - r.gone >= BACK) lapse(r, at); if (at > r.back) r.back = at; }
    due(r); if (JSON.stringify(r) === was) return null; r.rev++; return r;
  }
  /* 두 저장 사이에서 사라진 번호와 나타난 번호. 칸을 옮긴 것은 바뀐 것이 아니다 */
  function diff(before, after) { const B = heroes(before).filter(h => h && h.cn).map(h => h.cn), A = heroes(after).filter(h => h && h.cn).map(h => h.cn); return { gone: [...new Set(B.filter(c => !A.includes(c)))], back: [...new Set(A.filter(c => !B.includes(c)))] }; }
  /* 치우기: 되찾을 수 있는 기간이 지난 기록. 차수를 올린 빈 기록을 남겨, 지운 접속 기록의 요청이 아주 늦게 와도 다시 더해지지 않게 한다. alive: 지금 저장에 그 번호가 있음 */
  function wipe(doc, now, alive) {
    const r = read(doc); if (!r || !r.due || r.due > now) return null;
    if (alive) { r.back = r.gone + 1; due(r); r.rev++; return r; }
    r.ep++; r.k = zero(); r.sel = 0; delete r.prev; r.due = 0; r.clean = true; r.rev++; return r;
  }
  const view = (r, run) => ({ ep: r.ep, rev: r.rev, k: r.k.slice(), sel: r.sel, titles: titles(r.k), ack: run.slice() });
  /* 요청 하나를 처리한다. raw: 서버가 직접 읽은 저장, upd: 그 저장이 쓰인 시각, doc: 기록, run: 이 접속의 기록(없으면 null)
     m = { op:'get'|'add'|'title', slot, cn, sid, ep, c:[누적 수 다섯], sel }
     반환 { doc, run: 쓸 문서(null 이면 쓸 것 없음), out: 돌려줄 값 } */
  function handle(raw, upd, doc, run, m, now) {
    const no = (why, o) => ({ doc: null, run: null, out: { ok: false, why, ...o } });
    if (!m || ![0, 1, 2].includes(m.slot)) return no('slot');
    if (typeof m.cn != 'string' || !CN.test(m.cn)) return no('cn');
    const H = heroes(raw), h = H[m.slot]; if (!h) return no('nosave');
    if (h.cn !== m.cn) return no('wait');   // 서버의 저장이 아직(또는 이제) 이 캐릭터가 아니다. 게임은 자기 수를 들고 있다가 다시 묻는다
    let r = read(doc); const was = r && JSON.stringify(r), isNew = !r; if (!r) r = fresh(h, m.slot, now);
    if (!r.nm) r.nm = h.nm; if (r.nm !== h.nm) return no('bad');    // 이름은 바꿀 수 없다. 같은 번호에 다른 이름이면 고친 저장이다
    if (H.some((x, i) => x && i !== m.slot && x.cn === h.cn) && m.slot !== (isNew ? H.findIndex(x => x && x.cn === h.cn) : r.slot)) return no('dup');   // 같은 캐릭터가 두 칸에: 원래 칸 하나만 받는다
    if (r.gone > r.back) { const t = Math.max(r.gone + 1, Math.min(upd, now)); if (t - r.gone >= BACK) lapse(r, t); r.back = t; due(r); }   // 복구 소식보다 먼저 접속함
    /* 지금 저장에 있다는 것은 그 저장이 쓰인 때(upd)에 살아 있었다는 증거다. 적어 두면 더 오래된 삭제 소식이 나중에 와도 살아 있는 캐릭터로 남는다. 읽기만 할 때는 하루에 한 번 정도만 적는다 */
    const alive = () => { if (upd > r.back) { r.back = upd; due(r); } }; if (m.op == 'add' || !isNew && upd - r.back > DAY / 2) alive();
    r.slot = m.slot; r.lv = Math.max(r.lv, h.lv); const moved = !isNew && JSON.stringify(r) !== was;
    const seen = run && run.ep === r.ep ? five(run.c) : zero(), done = (rn, extra) => { if (moved || extra) r.rev++; return { doc: moved || extra ? r : null, run: rn, out: { ok: true, ...view(r, seen) } }; };
    if (m.op == 'get') return done(null);
    if (m.op == 'title') { if (m.sel !== 0 && !titles(r.k).includes(m.sel)) return no('locked'); const c = r.sel !== m.sel; r.sel = m.sel; return done(null, c); }
    if (m.op != 'add') return no('op');
    if (typeof m.sid != 'string' || !SID.test(m.sid)) return no('id');
    if (!Array.isArray(m.c) || m.c.length !== N || !m.c.every(int)) return no('add');
    if (m.ep ? m.ep !== r.ep : r.ep > 1) return no('ep', view(r, zero()));   // 치운 기록에 보낸 옛 요청
    const d = m.c.map((v, i) => Math.max(0, v - seen[i])), sum = d.reduce((a, b) => a + b, 0); if (!sum) { const x = done(null); x.out.got = x.out.left = 0; return x; }
    r.tk = Math.min(CAP, r.tk + Math.floor(Math.max(0, now - r.at) / 60000 * PER_MIN)); r.at = now;
    let left = Math.min(sum, r.tk), got = 0; for (let i = 0; i < N; i++) { const n = Math.min(d[i], left); r.k[i] += n; seen[i] += n; left -= n; got += n; } r.tk -= got;
    const x = done(got ? { ep: r.ep, c: seen, at: now } : null, true); x.out.got = got; x.out.left = sum - got; return x;
  }
  const mint = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, '0')).join('');
  return { V, N, WN, STEP, PER_MIN, START, CAP, TITLES, BACK, GRACE, CN, titles, heroes, read, note, diff, wipe, handle, mint, copy };
});
