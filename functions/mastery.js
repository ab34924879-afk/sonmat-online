/* 손맛 온라인 · 무기 숙련 기록 규칙 (순수 함수. 서버, 시험, 시험판 게임이 같은 파일을 쓴다)
   시험 단계라 functions/index.js 에 올리지 않았다. 정식 Firebase에는 아무것도 쓰지 않는다.
   문서 하나(계정마다) = { v:1, s:{ '0'|'1'|'2': 캐릭터 기록 }, old:[이전 캐릭터 기록] }
   캐릭터 기록 = { nm, lv, k:[단검,한손검,양손검,활,지팡이], sel:고른 칭호 ID(0 없음), tk:남은 허용량, at:마지막 시각(ms), q:{접속ID:[마지막 번호,시각]} }
   캐릭터 저장(saves)에는 아무 항목도 더하지 않는다. 기록이 없으면 0에서 시작한다. 능력치와 이어지는 값은 없다. */
(function (root, make) { if (typeof module == 'object' && module.exports) module.exports = make(); else root.MASTERYCORE = make(); })(typeof self != 'undefined' ? self : this, function () {
  'use strict';
  const V = 1, N = 5, WN = ['단검', '한손검', '양손검', '활', '지팡이'], STEP = [300, 3000];
  const PER_MIN = 60, START = 600, CAP = 6000;   // 1분에 60마리까지(10레벨 전 실측 평균은 분당 4~6마리), 끊겼다 모아 보내도 6,000마리까지
  const SIDS = 6, OLD = 10;
  // 칭호 ID: 11~15 한 무기 300, 21~25 한 무기 3,000, 90 다섯 무기 모두 300. 이름은 여기서만 바꾸면 되고 저장은 숫자뿐이다
  const has = w => (w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? '을' : '를';
  const TITLES = {};
  WN.forEach((w, i) => { TITLES[11 + i] = `${w}${has(w)} 쥔 모험가`; TITLES[21 + i] = `손에 익은 ${w}`; });
  TITLES[90] = '다섯 무기를 쥐어 본 모험가';
  const titles = k => { const o = []; for (let i = 0; i < N; i++) { if (k[i] >= STEP[0]) o.push(11 + i); if (k[i] >= STEP[1]) o.push(21 + i); } if (k.every(v => v >= STEP[0])) o.push(90); return o; };

  const int = v => Number.isSafeInteger(v) && v >= 0, copy = o => JSON.parse(JSON.stringify(o));
  const fresh = (hero, now) => ({ nm: hero.nm, lv: hero.lv, k: [0, 0, 0, 0, 0], sel: 0, tk: START, at: now, q: {} });
  // 망가진 기록이 와도 접속을 막지 않는다. 읽을 수 있는 숫자만 살린다
  function read(doc) {
    const d = doc && typeof doc == 'object' ? copy(doc) : {}, s = {};
    for (const x of ['0', '1', '2']) { const r = d.s && d.s[x]; if (!r || typeof r.nm != 'string') continue;
      const k = Array.from({ length: N }, (_, i) => int(r.k && r.k[i]) ? r.k[i] : 0);
      s[x] = Object.assign({}, r, { k, lv: int(r.lv) ? r.lv : 1, sel: titles(k).includes(r.sel) ? r.sel : 0, tk: int(r.tk) ? r.tk : START, at: int(r.at) ? r.at : 0, q: r.q && typeof r.q == 'object' ? r.q : {} }); }
    return Object.assign({}, d, { v: V, s, old: Array.isArray(d.old) ? d.old : [] });
  }
  // 그 칸의 캐릭터 기록을 찾는다. 이름이 다르거나 1레벨로 새로 만든 캐릭터면 이전 기록은 old로 옮겨 보존한다
  function seat(doc, slot, hero, now) {
    const r = doc.s[slot];
    if (r && r.nm === hero.nm && !(hero.lv === 1 && r.lv >= 3)) { r.lv = Math.max(r.lv, hero.lv); return r; }
    if (r && r.k.some(v => v)) { doc.old.push({ nm: r.nm, lv: r.lv, k: r.k, sel: r.sel, at: r.at }); if (doc.old.length > OLD) doc.old.shift(); }
    return doc.s[slot] = fresh(hero, now);
  }
  const view = r => ({ k: r.k.slice(), sel: r.sel, titles: titles(r.k) });

  /* 요청 하나를 처리한다. doc: 지금 문서(없으면 null), hero: 서버가 saves에서 직접 읽은 그 칸의 캐릭터 {nm, lv}
     m = { slot, op:'get' } | { slot, op:'add', sid, seq, add:[5] } | { slot, op:'title', sel }
     반환 { doc: 바뀐 문서 또는 null(쓸 것 없음), out: 돌려줄 값 } */
  function handle(doc, hero, m, now) {
    const no = why => ({ doc: null, out: { ok: false, why } });
    if (!m || ![0, 1, 2].includes(m.slot)) return no('slot');
    if (!hero || typeof hero.nm != 'string' || !(hero.lv >= 1)) return no('nosave');
    const d = read(doc), had = d.s[m.slot], r = seat(d, m.slot, hero, now), isNew = r !== had;
    if (m.op == 'get') return { doc: null, out: { ok: true, ...view(r) } };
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
  return { V, N, WN, STEP, PER_MIN, START, CAP, TITLES, titles, read, handle };
});
