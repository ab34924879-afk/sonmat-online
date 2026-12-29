/* 손맛 온라인 · 파티 회복 확인 함수 (B-238). 규칙은 heal.js, 여기는 저장소 읽고 쓰기만.
   Firestore (서버만 씀)
     hstate/{uid}         활성 세션, 마지막 순번과 최근 결과, MP, 대기시간, 파티 번호, 능력치, 초당 횟수
     parties/{pid}        파티원 명단과 버전
     pinv/{받는이_보낸이}  파티 신청
     casts/{시전 ID}       확정한 회복의 원본. st: new(전달 전) → sent(전달함) | late(15초 안에 못 전달) | off(비상 중단) | no(전달하는 순간 거절: why). miss: 전달했지만 받아 가지 않은 사람
                          q: 요청 내용(같은 ID로 다른 내용을 묻지 못하게), srv·l: 확정한 서버와 층
                          exp가 지나면 Firestore TTL이 지운다 (기본 7일)
   Realtime Database
     heal/{서버}/{uid}     본인만 읽는 회복함. s: 활성 세션 {i: 번호, o: 순서} (다른 기기가 보면 스스로 멈춘다), p: 파티 번호, m/{시전 ID}: 회복. 받은 게임은 HP를 저장한 뒤 m/{시전 ID}를 지운다
     heald/{서버}/{시전 ID}  그 회복이 어떻게 끝났는지. 한 번만 쓴다. 회복함과 함께 써서 같은 ID가 두 번 전달되지 않는다
     away/{서버}/{uid}     회복을 쓰자마자 화면을 떠난 시전자의 마지막 위치 {l, x, y, t(서버 시각)}. 게임이 pres를 지우는 것과 한 번에 쓴다. 본인만 쓰고 아무도 읽지 못한다
     heal 아래의 o/{시전자}: {id, l, x, y, t}  "이 회복이 곧 간다"는 예고. 시전자가 함수를 부르는 것과 함께 직접 쓴다(서버가 정한 파티가 같을 때만, 규칙). 회복이 아니다
              k/{시전 ID}: {i, s, by, t}  받는 게임의 받음 표시를 예고만 보고 미리 해 둔 것. 회복이 먼저 닿았으면 c/0과 똑같은 받음 표시다. x: 1(다른 층) 2(10.5칸 밖)는 "내 진짜 자리는 거기가 아니다". 규칙이 그 회복을 막는다.
                          d: 1은 "누른 순간 10.5칸 안에 있었다"(서버에 있는 위치가 더 옛것이거나 더 새것이어도 거리는 이것으로 본다). x: 9는 함수가 쓴 환급 표시
              b/{시전 ID}: 끝내 받지 않은 회복의 MP 환급 (시전자의 회복함)
     cfg/healOff          비상 중단
   한 사람에게 쓰는 새벽빛 치유(heal)의 순서: 권한·파티·MP·대기시간을 Firestore에서 확인해 임시로 적고(pv), 회복함에 쓰는 순간에 규칙이 두 사람의 위치·층·거리와 비상 중단을 확인한다.
       싱가포르를 두 번(읽고, 쓰고) 다녀오던 것이 한 번이 됐고, 확인과 쓰기 사이에 틈이 없다. 규칙이 막으면 이유를 읽어 거절로 닫고 MP와 대기시간을 되돌린 뒤에 답한다. 끝을 모르면 rate로 답한다.
   MP 정책: MP는 확정할 때 쓴다. back이 켜져 있으면(10차, 시험 서버) 전달하지 못했거나 상대가 끝내 받지 않은 한 사람 회복의 MP를 한 번 돌려준다. 꺼져 있으면 돌려주지 않는다. 받는 사람이 쓰러졌거나 층을 옮겨 버린 것은 어느 쪽이든 돌려주지 않는다.
   답: 시전 ID마다 하나로 정해진다. 확정 성공(ok), 확정 거절(why), 미확정(why: rate). 비상 중단·횟수 제한·세션 교체는 아직 확정하지 않은 새 시전에만 걸리고,
       이미 정해진 답은 그대로 돌려준다. 결과 조회(a: 'ask')는 회복을 만들지 않으며, 아직 없는 ID는 그 자리에서 거절로 닫아 늦게 도착한 요청이 확정되지 못하게 한다.
   비상 중단: 새 시전은 거절(MP 안 씀), 이미 확정한 것은 답은 확정 성공이고 MP도 쓴 그대로다. 스위치가 켜진 뒤의 전달은 데이터베이스 규칙이 막는다. 회복함에 이미 들어간 회복은 받고, 아직 못 들어간 회복은 보내지 않고 off로 닫는다.
   아직 index.js에 넣지 않았다: 운영자 승인 전에는 배포 목록에 들어가지 않게 한다. */
'use strict';
const { randomBytes } = require('crypto');
const H = require('./heal'), D = require('./duel');
const SRVS = ['yeomyeong'], okUid = u => typeof u == 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u), rid = n => randomBytes(n).toString('hex');
const DAY = 86400000, KEEP_CAST = 7 * DAY, KEEP_PARTY = 30 * DAY, okSes = s => typeof s == 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(s) /* 원본을 찾는 이름에 들어가므로 글자를 정해 둠 */;

/* fs: Firestore, db: Realtime Database(관리자), box: 같은 데이터베이스를 규칙이 적용되는 이름(heal-fn)으로 연 것, now: 시각, sleep: 기다리기, fault: 시험에서만 쓰는 고장 넣기 */
function make({ back: BACK = false /* 못 받은 회복의 MP를 돌려줌 */, fs, db, box = db, now = Date.now, rnd = Math.random, fault = {}, wait = [150, 600], sleep = ms => new Promise(r => setTimeout(r, ms)), log = () => { } }) {
  const SEEN = new Map(); let last = 0;
  const no = why => ({ ok: false, why }), hs = u => fs.doc('hstate/' + u), pt = p => fs.doc('parties/' + p), exp = ms => new Date(now() + ms);
  const isOff = async () => (await db.ref('cfg/healOff').get()).val() === true; /* 기억해 두지 않는다: 위치와 함께 읽어 더 걸리는 시간이 없다 */
  const spot = (v, at) => v && Number.isFinite(v.x) && Number.isFinite(v.y) && at - (v.t || 0) < 20000 ? { x: v.x, y: v.y } : null, val = async p => (await db.ref(p).get()).val();
  /* 시전자(me)는 회복을 쓰자마자 화면을 떠났을 수 있다: pres가 없으면 떠나는 순간에 남긴 위치를 본다. 같은 층, 20초 안의 것만 */
  /* p, pt: 게임이 알려 준 "누른 순간의 자리와 시각"(시전자만). 서버에 와 있는 위치가 누르기 전 것이면 누른 순간의 자리로 본다. 누른 뒤에 움직인 것이 와 있으면 그것으로 본다 */
  const posOf = async (srv, l, u, me, p, pt) => { const [v, a] = await Promise.all([val(`pres/${srv}/L${l}/${u}`), me ? val(`away/${srv}/${u}`) : null]), e = v || (a && a.l === l ? a : null), s = spot(e, now()); return s && me && p && v && !(v.t > pt) ? { x: p[0], y: p[1] } : s; };
  /* 규칙이 막은 임시 시전의 이유. 규칙과 같은 것을 본다 */
  const REF = Object.assign({ place: 'place', far: 'far', stop: 'off' }, BACK ? { late: 'late', off: 'off' } : {}), ref1 = (c, g) => c.pv && REF[g] || '' /* 되돌리는 것은 한 사람에게 쓰는 치유뿐. 여러 명 회복과 보호 구역은 받은 사람이 있을 수 있어 전과 같다 */, over = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) > H.REACH;
  const where = async c => { const u = Object.keys(c.to)[0], hb = `heal/${c.srv}/${u}`, [a, b, k, o] = await Promise.all([posOf(c.srv, c.l, c.by, true, c.p, c.pt), posOf(c.srv, c.l, u), val(`${hb}/k/${c.id}`), val(`${hb}/o/${c.by}`)]), P = c.p && { x: c.p[0], y: c.p[1] };
    c.kd = !!(k && k.d === 1 && !k.x); c.kn = !!k; if (k && k.x) return k.x === 1 ? 'place' : 'far'; if (!a || !b || o && o.id === c.id && o.l !== c.l) return 'place'; if (c.kd) return ''; return over(a, b) || P && over(P, b) || o && o.id === c.id && over(o, b) ? 'far' : ''; };
  /* 저장 기록에서 캐릭터를 읽음 */
  function hero(snap, uid, slot) { const d = snap.data(); if (!d) return null; let o; try { o = JSON.parse(d.data); } catch (e) { return null; } const c = Array.isArray(o.slots) ? o.slots[slot] : slot === 0 ? o : null; return c && c.lv ? { s: H.sheet(D.fighter(uid, c, '')), mp: +c.mp || 0, hc: c.hc, dead: +c.hp <= 0, sv: snap.updateTime.toMillis() } : null; }
  /* 회복함의 파티 번호를 고침. 실패해도 시전할 때 맞는 번호를 돌려주므로 어긋난 채 남지 않는다 */
  const tell = async (srv, m) => { const up = {}; for (const u in m) up[`heal/${srv}/${u}/p`] = m[u] || null; try { if (fault.tell) await fault.tell(); await db.ref().update(up); } catch (e) { log('tell', String(e.message)); } };

  /* 판정 자리 heald/{서버}/{시전 ID}. 한 번만 쓸 수 있고(규칙), 먼저 쓴 쪽이 그 회복의 끝을 정한다: sent(전달함), off(비상 중단), late(늦음).
     전달은 회복함과 이 자리를 한 번에 쓴다. 규칙이 비상 중단과 이미 끝난 ID를 같은 순간에 확인하므로, 확인과 쓰기 사이에 스위치가 켜지거나 받는 사람이 지운 뒤 다시 써지는 틈이 없다.
     casts의 st는 언제나 이 자리를 옮겨 적은 것이라, 여러 함수가 동시에 마감해도 서로 다른 값으로 덮어쓰지 않는다 */
  const gate = c => `heald/${c.srv}/${c.id}`, ended = async c => { const v = (await db.ref(gate(c)).get()).val(); return v && v.s || ''; };
  const mark = async (c, st) => { if (fault.done) await fault.done(); if (!ref1(c, st)) return fs.doc('casts/' + c.id).update({ st, sa: now() });
    /* 거절로 끝난 임시 시전: 되돌리기는 원본이 new일 때 한 번만 */
    await fs.runTransaction(async t => { const ref = fs.doc('casts/' + c.id), [d, h] = await t.getAll(ref, hs(c.by)); if (!d.exists || d.data().st !== 'new') return; t.update(ref, { st: 'no', why: ref1(c, st), sa: now() }); if (h.exists) t.update(hs(c.by), H.undo(h.data(), d.data(), ref1(c, st), now())); }); };
  /* 전달하지 않고 끝낸다. 그사이 전달됐으면 그 결과가 이긴다 */
  async function shut(c, s) { try { await box.ref().update({ [gate(c)]: { s, t: now() } }); return s; } catch (e) { const g = await ended(c); if (g) return g; throw e; } }
  /* 확정한 회복을 회복함에 씀. 돌려주는 값: sent, off, late, ''(아직 모름: 복구 이벤트가 잇는다) */
  async function push(c, waits, offAt) {
    const up = { [gate(c)]: { s: 'sent', t: now() } }; for (const u in c.to) up[`heal/${c.srv}/${u}/m/${c.id}`] = H.mail(c, u); let sure = false;
    for (let i = 0; ; i++) {
      if (now() - c.t > H.LIFE) return shut(c, 'late');
      if (i && await isOff()) return shut(c, 'off');
      try { if (fault.push) await fault.push(i); await box.ref().update(up); return 'sent'; }
      catch (e) { /* 규칙이 거절했거나, 썼는데 답을 못 받았거나, 연결 문제 */ const g = await ended(c); if (g) return g; if (await isOff()) return shut(c, c.pv && offAt && await offAt ? 'stop' /* 시전하기 전부터 꺼져 있었음 */ : 'off'); if (c.pv) { let w = await where(c);
          /* 서버가 아는 위치로는 멀다: 상대가 방금 걸어 들어왔고 새 위치가 아직 안 닿았을 수 있다. 예고를 본 상대 게임이 "누른 순간 나는 거기 있었다(d) / 없었다(x)"를 곧 적으므로 잠깐(최대 0.6초) 기다린다. 답이 없으면 서버가 아는 위치대로 거절한다 */
          for (let j = 0; w === 'far' && !c.kn && c.p && j < 5 && now() - c.t < H.LIFE; j++) { await sleep(120); w = await where(c); } if (w) return shut(c, w); if (c.kd && !sure) { sure = true; continue; } } if (i >= waits.length) return ''; await sleep(waits[i]); }
    }
  }
  async function deliver(c, waits, offAt) {
    let g = ''; try { g = await push(c, waits, offAt); } catch (e) { log('push', String(e.message)); }
    /* 이 표시가 실패하면 복구 이벤트가 판정 자리를 보고 다시 적는다 */
    if (g) try { await mark(c, g); } catch (e) { log('mark', String(e.message)); if (ref1(c, g)) return ''; /* 되돌리지 못했으면 아직 답하지 않는다 */ }
    return g;
  }
  /* 확정이라고 적힌 시전의 진짜 끝. 임시 시전은 전달이 끝나야 답이 정해진다. look: 조회만 (전달하지 않음. 복구 이벤트가 끝낼 때까지 기다리게 한다) */
  async function end(r, look) {
    const c = (await fs.doc('casts/' + r.id).get()).data(); if (!c) return Object.assign(r, { sent: false }); if (c.st === 'no') return Object.assign(no(c.why), { again: true });
    const g = c.st !== 'new' ? c.st : look && !(c.pv && now() - c.t > H.LIFE + 5000) ? '' : await deliver(c, wait); if (ref1(c, g)) return Object.assign(no(ref1(c, g)), { again: true });
    if (c.pv && !g) return no('rate'); return Object.assign(r, { sent: g === 'sent' });
  }
  /* casts 문서가 생기면 불림 (Firestore 이벤트). 확정한 함수가 죽었거나 전달에 실패한 회복을 시전자의 재요청 없이 전달한다.
     이벤트는 확정과 함께 생기므로 확정된 회복이 빠질 수 없다. 실패하면 던져서 이벤트가 다시 오게 한다 */
  async function recover(id) {
    const ref = fs.doc('casts/' + id); let c = (await ref.get()).data(); if (!c || c.st !== 'new') return 'done';
    /* 정상 경로가 아직 전달 중일 수 있다 */
    const left = c.t + 1500 - now(); if (left > 0) { await sleep(left); c = (await ref.get()).data(); if (!c || c.st !== 'new') return 'done'; }
    if (fault.recover) await fault.recover();
    let g = await ended(c); if (!g) { g = await push(c, [300, 700, 1500, 3000, 3000]); if (g) log(g === 'sent' ? 'recovered' : g, id); }
    if (!g) throw new Error('not delivered yet: ' + id);
    await mark(c, g); return g;
  }

  /* 확정해 회복함에 넣었지만 상대가 끝내 받지 않은(받을 수도 없게 된) 회복: 시전자에게 MP를 한 번 돌려준다. 받음과 환급은 함께 있을 수 없다(11차):
     1. 시각은 받음 표시를 읽기 "전"에 잰다. 읽은 답이 늦게 와도 그 시간이 17초를 채워 주지 않는다.
     2. 읽은 것만 믿지 않는다. 환급하기 전에 받음 표시와 같은 자리 k/{시전 ID}에 x: 9(환급함)를 먼저 쓴다. 이 자리는 규칙이 처음 쓴 하나만 받으므로, 상대의 받음 표시가 먼저면 환급이 막히고 환급이 먼저면 받음 표시(k와 c/0 모두)가 막힌다.
        이 쓰기는 규칙이 적용되는 이름(box)으로 한다.
     casts의 st를 sent에서 back으로 바꾸는 것이 한 번뿐이라 MP도 한 번이다. 자리를 쓴 뒤에 죽으면 다음 번이 이 자리를 보고 이어서 끝낸다. x 1·2: 상대가 "내 진짜 자리는 거기가 아니다"라고 되돌려 보낸 것은 바로 환급한다.
     게임에는 시전자의 회복함 b/{시전 ID}: {m: MP, s: 칸, o·n: 시전 순서, t}로 알리고, 게임은 저장이 서버에 간 뒤 지운다 */
  const seat = async (hb, id) => { const [m, k] = await Promise.all([val(`${hb}/m/${id}`), val(`${hb}/k/${id}`)]), c = m && m.c && m.c[0]; return !m ? { st: 'gone' } : c && !c.x || k && !k.x ? { st: 'took' } : { x: c && c.x || k && k.x || 0 }; };
  async function back(id, by) {
    const ref = fs.doc('casts/' + id); let c0 = (await ref.get()).data();
    /* 상대가 아주 빨리 되돌려 보내면 시전한 함수가 아직 sent로 옮겨 적기 전(new)일 수 있다. "끝난 일"이라고 답하면 게임이 더 묻지 않으므로, 잠깐 기다렸다가 그래도 new면 다시 물으라고 한다(11차) */
    for (let i = 0; c0 && c0.pv && c0.st === 'new' && i < 6; i++) { await sleep(150); c0 = (await ref.get()).data(); }
    if (!c0 || !c0.pv || by && by !== c0.by && !(by in c0.to)) return no('bad'); const u = Object.keys(c0.to)[0], hb = `heal/${c0.srv}/${u}`;
    if (c0.st === 'new') return no('early');
    if (c0.st !== 'back') { if (c0.st !== 'sent') return { ok: true, st: c0.st };
      const at = now(); let v = await seat(hb, id); if (v.st) return { ok: true, st: v.st };
      if (!v.x) { if (at - c0.t < H.LIFE + 2000) return no('early');
        try { await box.ref(`${hb}/k/${id}`).set({ i: 'heal-fn', s: -1, by: c0.by, t: { '.sv': 'timestamp' }, x: 9 }); v = { x: 9 }; } catch (e) { v = await seat(hb, id); if (v.st) return { ok: true, st: v.st }; if (!v.x) return no('early'); }
        if (fault.claim) await fault.claim(); }
      const x = v.x; if (!BACK && x === 9) { await db.ref().update({ [`${hb}/m/${id}`]: null, [`${hb}/k/${id}`]: null }); return { ok: true, st: 'miss' }; }
      const why = x === 9 ? 'miss' : x === 1 ? 'place' : 'far', won = await fs.runTransaction(async t => { const [d, h] = await t.getAll(ref, hs(c0.by)); if (d.data().st !== 'sent') return d.data().st === 'back'; t.update(ref, { st: 'back', why, sa: now(), bd: 0 }); const r = h.exists && H.repay(h.data(), c0, now()); if (r) t.update(hs(c0.by), r); return true; }); if (!won) return { ok: true, st: 'done' }; if (fault.back) await fault.back(); }
    /* 알림을 쓰기 전에 죽었으면 다음 번(조회나 5분 정리)이 잇는다. 이미 알린 것은 다시 쓰지 않는다. 같은 ID를 두 번 받아도 게임이 한 번만 더한다 */
    else if (c0.bd) return { ok: true, st: 'back' };
    await db.ref().update({ [`heal/${c0.srv}/${c0.by}/b/${id}`]: { m: c0.mp, s: c0.sl, o: c0.no, n: c0.sn, t: now() }, [`${hb}/m/${id}`]: null, [`${hb}/k/${id}`]: null }); await ref.update({ bd: 1 }); return { ok: true, st: 'back' };
  }
  const act = {
    async open(uid, m) {
      if (![0, 1, 2].includes(m.slot)) return no('bad'); const ses = rid(8), sure = new Set(); let r;
      /* 앞 세션의 마지막 시전이 아직 임시면 그 끝을 먼저 정한다. 그래야 거절된 시전의 MP를 새 기기가 빼지 않는다 */
      for (let i = 0; i < 6; i++) { r = await fs.runTransaction(async t => {
        const [a, b] = await t.getAll(hs(uid), fs.doc('saves/' + uid)), rt = H.tally(a.exists ? a.data() : {}, now()); if (!rt) return no('rate'); const c = hero(b, uid, m.slot); if (!c) return no('save'); const wt = H.pend(a.exists ? a.data() : null, now()).filter(x => !sure.has(x)); if (wt.length) return { wt }; if (typeof m.dv == 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(m.dv)) c.dv = m.dv;
        const h = H.open(a.exists ? a.data() : null, Object.assign({ ses, slot: m.slot }, c), now()); h.rt = rt;
        if (h.pid) { const p = await t.get(pt(h.pid)); if (!p.exists || !p.data().m[uid]) h.pid = ''; }
        t.set(hs(uid), h); return { ok: true, ses, no: h.no, pid: h.pid, mp: Math.floor(h.mp), from: h.from, owe: H.owed(h, m.slot) };
      }); if (!r.wt) break; for (const d of await fs.getAll(...r.wt.map(x => fs.doc('casts/' + x)))) { const c = d.data(); if (c && c.st === 'new' && !await deliver(c, wait)) return no('rate'); sure.add(d.id); } }
      if (!r.ok) return r.wt ? no('rate') : r;
      /* 거의 동시에 들어온 두 기기의 쓰기가 뒤바뀌어도 나중 세션이 남는다 */
      await db.ref(`heal/${m.srv}/${uid}/s`).transaction(c => c && c.o > r.no ? undefined : { i: ses, o: r.no }); await tell(m.srv, { [uid]: r.pid }); return r;
    },
    /* 장비를 바꾸거나 레벨이 오른 뒤(저장을 마치고), 부활한 뒤(rv) 게임이 부름 */
    async refresh(uid, m, t, h) {
      if (m.rv) { t.set(hs(uid), H.revive(h, now())); return { ok: true }; }
      const c = hero(await t.get(fs.doc('saves/' + uid)), uid, h.slot); if (!c) return no('save'); if (c.sv <= h.sv) return { ok: true, same: true };
      t.set(hs(uid), H.refresh(h, c.s, c.sv, now())); return { ok: true };
    },
    async invite(uid, m, t, h) {
      if (!okUid(m.to) || m.to === uid) return no('bad');
      const p = h.pid ? await t.get(pt(h.pid)) : null; if (p && p.exists && Object.keys(p.data().m).length >= H.MAX_PARTY) return no('full');
      t.set(fs.doc(`pinv/${m.to}_${uid}`), { t: now(), exp: exp(DAY) }); t.update(hs(uid), { rt: h.rt }); return { ok: true };
    },
    async accept(uid, m, t, h) {
      if (!okUid(m.from) || m.from === uid) return no('bad'); if (h.pid) return no('in');
      const iv = fs.doc(`pinv/${uid}_${m.from}`), [i, b] = await t.getAll(iv, hs(m.from)); if (!i.exists || now() - i.data().t > H.INV_MS || !b.exists) return no('gone');
      const had = b.data().pid, p = had ? await t.get(pt(had)) : null, live = p && p.exists && p.data().m[m.from], pid = live ? had : rid(9), d = live ? p.data() : { lead: m.from, m: { [m.from]: 1 }, v: 0 };
      if (Object.keys(d.m).length >= H.MAX_PARTY) return no('full');
      t.set(pt(pid), { lead: d.lead, m: Object.assign({}, d.m, { [uid]: 1 }), v: d.v + 1, exp: exp(KEEP_PARTY) }); t.update(hs(uid), { pid, rt: h.rt }); if (!live) t.update(hs(m.from), { pid }); t.delete(iv);
      return { ok: true, pid, tell: { [uid]: pid, [m.from]: pid } };
    },
    async leave(uid, m, t, h) {
      if (!h.pid) return { ok: true, pid: '', same: true };
      const p = await t.get(pt(h.pid)), d = p.exists ? p.data() : null, out = { [uid]: '' }; t.update(hs(uid), { pid: '', rt: h.rt }); if (!d) return { ok: true, pid: '', tell: out };
      const left = Object.assign({}, d.m); delete left[uid]; const k = Object.keys(left);
      if (k.length < 2) { t.delete(pt(h.pid)); for (const u of k) { t.update(hs(u), { pid: '' }); out[u] = ''; } } else t.set(pt(h.pid), { lead: d.lead === uid ? k[0] : d.lead, m: left, v: d.v + 1, exp: exp(KEEP_PARTY) });
      return { ok: true, pid: '', tell: out };
    }
  };
  /* 세션과 초당 횟수를 같은 트랜잭션에서 확인한다. 거절한 요청도 횟수에 넣는다 */
  const guarded = (uid, m, f) => fs.runTransaction(async t => {
    const a = await t.get(hs(uid)); if (!a.exists || a.data().ses !== m.ses) return no('session'); const rt = H.tally(a.data(), now()); if (!rt) return no('rate');
    const r = await f(t, Object.assign({}, a.data(), { rt })); if (!r.ok || r.same) t.update(hs(uid), { rt }); delete r.same; return r;
  });
  const okCast = m => { const near = Array.isArray(m.near) ? m.near : []; return Number.isInteger(m.sn) && m.sn >= 1 && (m.to == null || okUid(m.to)) && near.length <= 8 && near.every(okUid) && (m.ak == null || Array.isArray(m.ak) && m.ak.length === 2 && m.ak.every(Number.isInteger)) && (m.p == null || Array.isArray(m.p) && m.p.length === 2 && m.p.every(v => Number.isFinite(v) && Math.abs(v) < 1e5) && Number.isFinite(m.pt)) && Number.isInteger(m.l) && m.l >= 0 && m.l <= 98 && (!m.pid || /^[0-9a-f]{18}$/.test(m.pid)); };
  /* 이미 정해진 답. 세션이 바뀌었거나 오래된 순번이면 원본에서 찾는다. 남의 시전은 주지 않는다 */
  const settled = async (t, h, uid, m) => { let c = null; if (!H.recent(h, m)) { c = (await t.get(fs.doc(`casts/${m.ses}-${m.sn}`))).data(); if (c && c.by !== uid) c = null; } return H.seen(h, m, c); };
  /* 거절로 닫는다 */
  const refuse = (t, uid, h, m, rt, r) => { t.update(hs(uid), Object.assign({ rt }, H.settle(h, m, r))); return r; };
  async function cast(uid, m) {
    if (!okCast(m)) return no('bad'); if (!okSes(m.ses)) return no('session'); const tm = [Date.now()], lap = () => tm.push(Date.now()); /* tm: 단계별 걸린 시간 [준비, 확정(확인과 기록), 전달] ms, sv: [받은 시각, 이 인스턴스가 쉰 ms (-1: 처음)]. 답에만 싣는다 */ const sv = [tm[0], last ? now() - last : -1]; last = now();
    /* 한 사람에게 쓰는 치유는 위치를 미리 읽지 않는다: 회복함에 쓰는 순간에 규칙이 확인한다. 나머지는 위치를 읽으면서 Firestore도 함께 읽는다. 비상 중단은 시전 전부터 켜져 있었는지 알기 위해 늘 읽기 시작해 둔다 */
    const pv = m.k === 'heal' && !!m.to && m.to !== uid, near = Array.isArray(m.near) ? m.near : [], who = pv ? [] : [...new Set((m.k === 'heal2' ? [uid, m.to, ...near] : [uid]).filter(Boolean))], pos = pv ? null : {};
    const offAt = isOff(), look = () => Promise.all(who.map(async u => { pos[u] = await posOf(m.srv, m.l, u, u === uid, m.p, m.pt); })), ready = pv || !m.pid ? null : look(); offAt.catch(() => { }); if (ready) ready.catch(() => { }); lap();
    let sent = null; if (fault.before) await fault.before();
    /* 게임이 아는 파티 번호가 늦었으면 서버의 번호로 확인한다. 같은 시전 ID 안에서 하므로 거절과 재시전, MP 환급과 재차감이 생기지 않는다 */
    const once = () => fs.runTransaction(async t => {
      sent = null; const [[a, p]] = await Promise.all([t.getAll(hs(uid), pt(m.pid || '-')), ready]); if (!a.exists) return no('session'); const h = a.data(), at = now();
      const old = await settled(t, h, uid, m); if (old) return old;
      const rt = H.tally(h, at); if (!rt) return no('rate'); h.rt = rt; if (!pv && await offAt) return refuse(t, uid, h, m, rt, no('off'));
      if (h.pid && m.pid !== h.pid && !fixed) return { redo: h.pid };
      const x = (m.pid || '') !== h.pid || !h.pid ? Object.assign(no('party'), { pid: h.pid }) : H.cast(h, p.exists ? p.data() : null, uid, m, pos, at, rnd); if (!x.ok) return refuse(t, uid, h, m, rt, x);
      const c = { id: x.id, by: uid, srv: m.srv, l: m.l, pid: m.pid, v: x.v, k: m.k, q: H.key(m), t: at, to: x.to, st: 'new', exp: exp(KEEP_CAST) }; if (pv) Object.assign(c, { pv: 1, ses: m.ses, sn: m.sn, no: h.no || 0, sl: h.slot, mp: H.SKILLS[m.k].mp, ...(m.p ? { p: m.p, pt: Math.min(m.pt, at + 2000), ...(Number.isFinite(m.ps) && Math.abs(at - m.ps) < 10000 ? { ps: m.ps } : {}) } : {}), cd: [h.cd[m.k] || 0, x.h.cd[m.k]], was: [h.mp, h.mt, x.h.mp] }); if (x.zone) c.zone = x.zone; const { h: nh, ...ans } = x;
      t.set(hs(uid), nh); t.set(fs.doc('casts/' + x.id), c); sent = c; if (fault.commit) await fault.commit(); return ans;
    });
    let fixed = '', r = await once();
    if (r.redo) { fixed = r.redo; if (!pv && !m.pid) await look(); m = Object.assign({}, m, { pid: fixed }); r = await once(); r.pid = fixed; }
    lap(); if (fault.after) await fault.after();
    if (sent) { const g = await deliver(sent, wait, offAt); if (ref1(sent, g)) r = no(ref1(sent, g)); else if (pv && !g) r = no('rate'); else r.sent = g === 'sent'; if (fixed) r.pid = fixed; }
    else if (r.again && r.ok) r = await end(r);
    lap(); last = now(); return Object.assign({}, r, { tm: tm.slice(1).map((v, i) => v - tm[i]), sv });
  }
  /* 결과 조회: 답을 못 받은 게임이 다시 연결된 뒤 묻는다. 새로 회복하지도, 다시 보내지도 않는다 */
  async function ask(uid, m) {
    if (!okCast(m)) return no('bad'); if (!okSes(m.ses)) return no('session');
    const r = await fs.runTransaction(async t => {
      const a = await t.get(hs(uid)); if (!a.exists) return no('session'); const h = a.data(), old = await settled(t, h, uid, m); if (old) return old;
      const rt = H.tally(h, now()); return rt ? refuse(t, uid, h, m, rt, no('void')) : no('rate');
    });
    return r.again && r.ok ? end(r, true) : r;
  }
  async function call(uid, m) {
    if (!uid) return no('auth'); if (!m || typeof m != 'object' || !SRVS.includes(m.srv) || (m.a !== 'cast' && m.a !== 'ask' && m.a !== 'warm' && m.a !== 'back' && !Object.prototype.hasOwnProperty.call(act, m.a)) || JSON.stringify(m).length > 2000) return no('bad');
    /* 몰아치는 요청은 Firestore까지 가기 전에 여기서 먼저 막는다. 정확한 횟수는 트랜잭션이 센다. 이미 정해진 답을 다시 묻는 요청은 횟수에 넣지 않으므로 시전과 조회는 조금 더 받아 준다 */
    const top = m.a === 'cast' || m.a === 'ask' ? H.RATE * 3 : H.RATE;
    const sec = Math.floor(now() / 1000), q = SEEN.get(uid); if (q && q[0] === sec) { if (++q[1] > top) return no('rate'); } else { if (SEEN.size > 5000) SEEN.clear(); SEEN.set(uid, [sec, 1]); }
    /* 데우기: 쉬던 인스턴스와 두 저장소의 연결을 깨운다. 아무것도 바꾸지 않고 아무것도 알려 주지 않는다. 문서 1개 읽기 */
    if (m.a === 'warm') { const idle = last ? now() - last : -1; last = now(); await Promise.allSettled([hs(uid).get(), box.ref('cfg/healOff').get(), db.ref('cfg/healOff').get()]); return { ok: true, idle }; }
    if (m.a === 'cast') return cast(uid, m); if (m.a === 'ask') return ask(uid, m);
    if (m.a === 'back') return typeof m.id == 'string' && /^[0-9a-f]{16}-[0-9]{1,9}$/.test(m.id) ? back(m.id, uid) : no('bad');
    if (m.a === 'open') return act.open(uid, m);
    const r = await guarded(uid, m, (t, h) => act[m.a](uid, m, t, h)); if (r.tell) { await tell(m.srv, r.tell); delete r.tell; } return r;
  }
  /* 5분마다: 복구 이벤트까지 놓친 기록을 마감해 세고, 받아 가지 않은 회복을 회복함에서 치운다. 원본은 지우지 않는다 */
  async function sweep() {
    const n = { late: 0, miss: 0 }, q = await fs.collection('casts').where('st', '==', 'new').limit(300).get();
    for (const d of q.docs) if (now() - d.data().t > H.LIFE + 5000) { const c = d.data(), g = await shut(c, 'late'); await mark(c, g); if (g === 'late') n.late++; }
    for (const d of (await fs.collection('casts').where('bd', '==', 0).limit(100).get()).docs) await back(d.id).catch(e => log('back', String(e.message)));
    for (const srv of SRVS) { const all = (await db.ref('heal/' + srv).get()).val() || {}, up = {}, miss = {};
      const taken = (q, k) => q.f ? !!(q.c && q.c[0] && !q.c[0].x || k && !k.x) : !!q.c /* x가 붙은 것은 받은 것이 아니다 */;
      for (const u in all) for (const id in all[u].m || {}) if (now() - all[u].m[id].t > (taken(all[u].m[id], (all[u].k || {})[id]) ? KEEP_CAST : 60000)) { if (BACK && all[u].m[id].f && !taken(all[u].m[id], (all[u].k || {})[id])) try { const r = await back(id); if (r.st === 'back') { n.back = (n.back || 0) + 1; continue; } } catch (e) { log('back', String(e.message)); continue; } /* c: 게임이 받겠다고 표시한 회복. 그 캐릭터의 저장이 서버에 간 뒤 게임이 지운다 */ up[`${u}/m/${id}`] = null; (miss[id] = miss[id] || []).push(u); n.miss++; }
      for (const u in all) { for (const id in all[u].k || {}) if (!(all[u].m || {})[id] && now() - (all[u].k[id].t || 0) > 3600000) up[`${u}/k/${id}`] = null; for (const b in all[u].o || {}) if (now() - all[u].o[b].t > 3600000) up[`${u}/o/${b}`] = null; for (const id in all[u].b || {}) if (now() - all[u].b[id].t > KEEP_CAST) up[`${u}/b/${id}`] = null; }
      if (Object.keys(up).length) await db.ref('heal/' + srv).update(up);
      const old = (await db.ref('heald/' + srv).get()).val() || {}, dn = {}; for (const id in old) if (now() - old[id].t > 3600000) dn[id] = null; if (Object.keys(dn).length) await db.ref('heald/' + srv).update(dn); /* 유효 시간이 훨씬 지난 ID는 판정 자리가 없어도 다시 보내지 않는다 */
      for (const id in miss) await fs.doc('casts/' + id).update({ miss: miss[id] }).catch(() => { }); }
    return n;
  }
  return { call, recover, sweep };
}
module.exports = { make };
