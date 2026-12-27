// 같은 캐릭터를 두 기기에 켜 둔 채 한 기기가 전직한 뒤, 다른 기기가 언제 따라오고 그사이 한 일이 섞이지 않는가
// 쓰기: ADMIN=firebase-admin이 깔린 node_modules [GAME=비교할 게임 폴더] [MAX=바라는 초, 기본 3] node device.js on|off [번 수]   RELOAD=20 이면 첫 판 뒤에 두 기기를 번갈아 20번 다시 연다   (가상 서버를 먼저 켠다)
// 재는 것 두 가지: 멈춘 때(옛 화면이 더는 견습으로 놀 수 없게 된 때. MAX 는 이것에 건다), 바뀐 때(새 직업으로 다시 열린 때. 기기의 불러오는 속도에 달림)
// on: 둘 다 이어져 있음. off: 다른 기기의 인터넷이 끊긴 채 사냥하다가 돌아옴
const X = require('./mastery'), { L } = X, MAX = (+process.env.MAX || 3) * 1000, how = process.argv[2] || 'on';
(async () => { await L.up(); let bad = 0; const N = +process.argv[3] || 1, T = [];
  for (let i = 0; i < N; i++) { const o = await X.open(2, [300, 300, 300, 299, 300]), [p, q] = o.ps, E = [], no = (c, x) => { if (!c) E.push(x); }, qn = o.cs[1].net, g0 = (await o.a.get()).s.gold;
    if (how === 'off') { qn.off = true; await X.ev(q, 'P.gold+=777;P.xp+=5;save()'); }
    const w = await X.ask(p, 'elf'); await X.press(p); let s = 0, b = 0, h = 0; const t = Date.now();
    while (Date.now() - t < 15000 && !s) { if ((await o.a.get()).s.cls === 'elf') s = Date.now(); else await L.sleep(100); }
    if (how === 'off') { await L.sleep(6000); no((await L.st(q)).cls === 'squire', '끊긴 기기가 바뀜'); await X.ev(q, 'P.gold+=777;save()'); await L.sleep(500); no((await o.a.get()).s.cls === 'elf', '끊긴 기기가 서버를 덮음'); qn.off = false; s = Date.now(); }
    while (Date.now() - s < 90000 && !b) { try { const z = await L.st(q); if (!h && (!z || !z.started || z.cls === 'elf')) h = Date.now(); if (z && z.cls === 'elf') b = Date.now(); } catch (e) { h = h || Date.now(); } await L.sleep(100); }
    await L.sleep(3000); await L.ready(q).catch(() => 0); const e = (await o.a.get()).s, z = await L.st(q);
    no(b, '다른 기기가 바뀌지 않음'); no(h - s <= MAX, `멈추기까지 ${MAX / 1000}초를 넘김`); no(e.cls === 'elf' && z && z.cls === 'elf', '직업이 서로 다름'); no(L.cnt(e, 'bw_hunt') === L.cnt(X.H, 'bw_hunt') + 1, '받은 활 수'); no(e.gold === g0, `금화 ${g0} → ${e.gold}`);
    const old = qn.log.filter(x => x[1] === 'squire'); T.push(h - s); if (E.length) bad++; if (how === 'on' && i === 0 && +process.env.RELOAD) { let k = 0; for (let j = 0; j < +process.env.RELOAD; j++) { const z = j % 2 ? p : q; await z.reload(); await L.ready(z); if ((await L.st(z)).cls === 'elf') k++; } const f = (await o.a.get()).s; no(k === +process.env.RELOAD && f.cls === 'elf' && L.cnt(f, 'bw_hunt') === L.cnt(X.H, 'bw_hunt') + 1, `다시 열기 ${process.env.RELOAD}번 가운데 ${k}번`); }
    console.log(E.length ? '실패' : '통과', how, i + 1, '안내', w, '| 옛 화면이 멈춘 때', h - s + 'ms', '새 직업으로 열린 때', b - s + 'ms', '| 옛 화면이 보낸 저장의 답', JSON.stringify(old.map(x => x[0])), '|', E.join(' / ')); for (const c of o.cs) await c.close(); }
  T.sort((a, b) => a - b); console.log('가운데', T[T.length >> 1] + 'ms', '가장 늦음', T[T.length - 1] + 'ms'); await L.down(); process.exit(bad ? 1 : 0); })();
