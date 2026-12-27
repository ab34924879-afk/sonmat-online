// 무기 숙련 서버의 답이 제한 시간(4초) 앞뒤로 늦거나 순서가 바뀌어 올 때: 확인되기 전에 '봤다'고 적거나 전직하지 않는가
// 쓰기: ADMIN=firebase-admin이 깔린 node_modules [GAME=비교할 게임 폴더] node delay.js [번호...]   (가상 서버를 먼저 켠다. 실패가 있으면 종료 코드 1)
// 시험 도구가 넣은 코드의 오류(injection)는 게임의 실패와 따로 센다
const X = require('./mastery'), { L, db } = X, K = [5, 40, 30, 20, 10], sl = L.sleep;
const seen = p => p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('af-mst5')).length), kind = p => p.evaluate(() => document.getElementById('mstAsk')?.dataset.k || '-');
const cls = async o => (await o.a.get()).s.cls, rec = async o => (await db.doc('mastery/' + o.a.uid).get()).data().s[0], cnt = p => X.ev(p, 'MASTERY.count().join()');
const fresh = async p => { await p.reload(); await L.ready(p); await L.watch(p); };
const S = [];
for (const d of [3000, 3600, 3900, 4000, 4100, 6000, 14000]) for (const known of [false, true]) S.push([`답이 ${d / 1000}초 늦음, 화면이 아는 기록 ${known ? '있음' : '없음'}`, async (o, p, no) => {
  if (known) { for (let i = 0; i < 40 && await cnt(p) !== K.join(); i++) await sl(200); no(await cnt(p) === K.join(), '처음 기록을 못 읽음'); } else { o.net.slow = 14000; await fresh(p); }
  o.net.slow = d; const w = await X.ask(p, 'elf');
  // 3.9~4.1초는 요청이 오가는 시간 때문에 어느 쪽이든 될 수 있다. 어느 쪽이든 아래의 규칙은 지켜야 한다
  if (d <= 3600) no(w === 'none', '안내 ' + w); else if (d > 4100) no(w === 'fail', '안내 ' + w); else no(w === 'none' || w === 'fail', '안내 ' + w);
  no(!!await seen(p) === (w === 'none'), '봤다고 적음은 확인된 때만'); no(await cls(o) === 'squire', '묻기 전에 전직'); await sl(Math.max(1500, d + 1500 - 4000));
  no(await kind(p) === w, `늦은 답이 창을 ${w}에서 ${await kind(p)}로 바꿈`); no(await cls(o) === 'squire', '늦은 답으로 전직'); no(!!await seen(p) === (w === 'none'), '늦은 답으로 봤다고 적음'); no(await cnt(p) === K.join(), '늦은 답의 처치 수가 반영되지 않음 ' + await cnt(p)); return w; }]);
S.push(['답의 순서가 뒤바뀜: 먼저 보낸 요청의 옛 답이 나중에 와도 처치 수가 줄지 않음', async (o, p, no) => { for (let i = 0; i < 40 && await cnt(p) !== K.join(); i++) await sl(200); await p.evaluate(() => { const n = Date.now; Date.now = () => n() + 61000; });
  o.net.plan = [3000, 0]; const a = X.ev(p, "document.querySelector('#mstBox')&&MASTERY.last&&0"); await p.evaluate(() => { const b = document.createElement('button'); b.dataset.t = '0'; document.getElementById('mstBox').append(b); b.click(); b.remove(); }); await sl(300);
  await X.kill(p, 9, 'w_iron'); await X.flush(p); await sl(1200); const m = await cnt(p); await sl(3500); no(m === [5, 49, 30, 20, 10].join(), '새 답 ' + m); no(await cnt(p) === m, `옛 답이 ${m}을 ${await cnt(p)}로 되돌림`); no((await rec(o)).k.join() === [5, 49, 30, 20, 10].join(), '서버 ' + (await rec(o)).k); return m; }]);
S.push(['같은 답과 같은 묶음이 두 번: 한 번만 더함', async (o, p, no) => { await X.kill(p, 9, 'w_iron'); o.net.lose = 1; await X.flush(p); await sl(800); await p.evaluate(() => { const n = Date.now; Date.now = () => n() + 61000; }); await X.flush(p); await sl(1500); no((await rec(o)).k.join() === [5, 49, 30, 20, 10].join(), '서버 ' + (await rec(o)).k); no(await cnt(p) === [5, 49, 30, 20, 10].join(), '화면 ' + await cnt(p)); return await cnt(p); }]);
(async () => { await L.up(); let bad = 0, inj = 0; const pick = process.argv.slice(2).map(Number), todo = pick.length ? pick : S.map((_, i) => i);
  const one = async () => { for (let i; (i = todo.shift()) != null;) { const [t, f] = S[i], E = []; let o, w = '', tool = ''; try { o = await X.open(1, K); const p = o.ps[0]; w = await f(o, p, (c, x) => { if (!c) E.push(x); }); if ((await rec(o)).id !== '00112233445566aa') E.push('고유 ID'); const e = p.errs.filter(x => !/__ev|__said/.test(x)); if (e.length) E.push('화면 오류 ' + e[0]); if (p.errs.length > e.length) { inj++; tool = ' (시험 도구 오류 ' + p.errs.find(x => /__ev|__said/.test(x)) + ')'; } } catch (e) { E.push('시험이 끝나지 못함 ' + String(e.stack).slice(0, 300)); }
    if (E.length) bad++; console.log(E.length ? '실패' : '통과', i, t, '| 안내', w, E.join(' / ') + tool); if (o) for (const c of o.cs) await c.close(); } };
  await Promise.all([one(), one(), one()]); await L.down(); console.log(bad ? `실패 ${bad}` : '모두 통과', '| 시험 도구 오류', inj); process.exit(bad ? 1 : 0); })();
