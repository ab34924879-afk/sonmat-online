// 캐릭터를 지웠다가 되살린 뒤의 무기 숙련과 전직: 실제 게임 화면 + 가상 Firestore + 실제 숙련 함수(onSave 포함)
// 쓰기: ADMIN=firebase-admin이 깔린 node_modules node revive.js   (가상 서버를 먼저 켠다. 정식 규칙에는 없는 숙련 읽기는 시험하지 않는다)
const X = require('./mastery'), { L, db, H, MC } = X, DAY = 864e5, ID = '00112233445566aa', K = [300, 250, 40, 7, 12];
const raw = h => JSON.stringify({ v: 2, slots: [h, null, null] });
// 저장을 바꾸고, 정식에서 저장 검사 자리가 할 일(onSave)을 그 시각으로 부른다
async function put(uid, before, after, at) { await db.doc('saves/' + uid).set({ data: raw(after), id: 'x', t: at }, { merge: true }); await MC.onSave(db, uid, raw(before), raw(after), at); }
async function scene({ ago, others = 0, keep = true }) {
  const a = await L.account(H), now = Date.now(), at = now - ago * DAY, bad = [], no = (c, t) => { if (!c) bad.push(t); };
  await db.doc('mastery/' + a.uid).set({ v: 1, s: { 0: { id: ID, born: 1, nm: H.nm, lv: H.lv, k: K, sel: 0, tk: 6000, at: at - 1000, q: {} } }, old: [], ar: 0 });
  await put(a.uid, H, null, at);
  no(!(await db.doc('mastery/' + a.uid).get()).data().s[0], '지웠는데 기록이 칸에 남음');
  // 그 뒤로 다른 캐릭터를 여러 번 만들고 지워, 기록이 별도 보관으로 밀려나게 한다
  for (let i = 0; i < others; i++) {
    const h = { ...H, nm: '도배' + i, lv: 3 }, t = at + 1000 * (i + 1); await db.doc('saves/' + a.uid).set({ data: raw(h), id: 'x', t }, { merge: true });
    await MC.run(db, a.uid, { op: 'add', slot: 0, nm: h.nm, lv: 3, id: '', sid: 'phoneeeee', seq: 1, add: [1, 0, 0, 0, 0] }, t); await put(a.uid, h, null, t + 500);
  }
  const far = (await db.collection(`mastery/${a.uid}/old`).doc(ID).get()).exists; no(far === others > 100, '별도 보관 ' + far);
  await put(a.uid, null, H, now);                       // 운영자가 지우기 전 저장을 되돌려 준 상황
  const c = await L.ctx(), p = await L.enter(c, a, `${L.Q}&jobsrv=1&sqpack=1&sqmst=1&msturl=${encodeURIComponent(L.base + '/mst?u=' + a.uid)}`); await L.watch(p);
  const w = await X.ask(p, 'elf'), shown = await X.ev(p, 'MASTERY.count().join()'); no(w === 'none', '안내 ' + w); await X.press(p); await L.sleep(12000);
  const s = (await a.get()).s, r = (await db.doc('mastery/' + a.uid).get()).data().s[0], want = keep ? K.join() : '0,0,0,0,0';
  no(s.cls === 'elf', '직업 ' + s.cls); no(r && r.k.join() === want && shown === want, `처치 서버 ${r && r.k}, 화면 ${shown}`); no(r && (r.id === ID) === keep, '고유 ID ' + (r && r.id)); no(!p.errs.length, '오류 ' + p.errs[0]);
  await c.close(); return { bad, cls: s.cls, k: r && r.k, far };
}
(async () => { await L.up(); let n = 0;
  for (const [t, o] of [['지운 직후 되살리고 전직', { ago: 0.01 }], ['6일 23시간 뒤 되살리고 전직', { ago: 6.96 }], ['130번 더 지워 별도 보관으로 밀린 기록을 6일 뒤 되살리고 전직', { ago: 6, others: 130 }], ['7일이 지난 기록은 되살아나지 않고 새로 시작', { ago: 7.01, keep: false }]]) {
    let r; try { r = await scene(o); } catch (e) { r = { bad: [String(e.stack).slice(0, 300)] }; } if (r.bad.length) n++; console.log(r.bad.length ? '실패' : '통과', t, '|', r.cls, JSON.stringify(r.k), r.far ? '별도 보관에서 찾음' : '', r.bad.join(' / ')); }
  console.log('바깥 차단', [...L.blocked].join()); await L.down(); process.exit(n ? 1 : 0); })();
