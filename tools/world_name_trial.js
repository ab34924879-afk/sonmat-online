/* 세계지도 4차 검수 5번: 캐릭터 이름 규칙을 밖에서 깨뜨려 보는 시험.
   node tools/world_name_trial.js <서버 폴더>   서버 파일은 고치지 않고, 임시 저장소로 진짜 서버를 띄워 진짜 연결로 시험한다 */
'use strict';
const path = require('path'), S = path.resolve(process.argv[2] || 'server'), WS = require(require.resolve('ws', { paths: [S] })), C = require('crypto');
const start = require(S + '/server'), Store = require(S + '/store'), { Auth } = require(S + '/auth');
let ok = 0, bad = 0; const T = (n, v, x) => { v ? ok++ : bad++; console.log(v ? 'ok  ' : 'FAIL', n, v || x === undefined ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
/* 접속해 보고 바로 끊는다: hi 가 오면 들어간 것, 아니면 닫힌 번호 */
const tryIn = (port, hello) => new Promise(r => { const w = new WS('ws://127.0.0.1:' + port), q = { hi: null, code: 0, why: '' }; w.on('error', () => {}); w.on('open', () => w.send(JSON.stringify(Object.assign({ t: 'hello', ver: 1, slot: 0, c: {}, v: {} }, hello))));
  w.on('message', (d, bin) => { if (bin) return; const j = JSON.parse(d); if (j.k === 'hi') { q.hi = j; w.close(); } }); w.on('close', (c, m) => { if (!q.hi) { q.code = c; q.why = String(m); } r(q); }); });
(async () => {
  const st = new Store(), A = new Auth(st), s = await start({ port: 0, host: '127.0.0.1', store: st }), port = s.port; let n = 0;
  const acc = u => { const pw = C.randomBytes(9).toString('hex'); A.create('usr' + u, pw); return A.login('usr' + u, pw); };
  const mk = async nm => { const u = 'x' + n++, q = await tryIn(port, { tok: acc(u), make: { nm } }), d = st.load('t_usr' + u, 0); return { u, q, d }; };
  /* 겹치는 이름 */
  T('처음 쓰는 이름은 만들어짐', (await mk('Lion사자')).d); T('두 글자 이름도 만들어짐', (await mk('가람')).d);
  for (const [why, nm] of [['똑같은 이름', 'Lion사자'], ['영문 대소문자만 다름', 'LION사자'], ['영문 대소문자만 다름 2', 'lIoN사자'], ['한글을 자모로 풀어 씀', '가람'.normalize('NFD')], ['전각 영문', 'Ｌｉｏｎ사자'], ['앞 공백', ' 가람'], ['뒤 공백', '가람 '], ['가운데 공백', '가 람'], ['전각 공백', '가　람'], ['보이지 않는 글자(200B)', '가\u200b람'], ['보이지 않는 글자(FEFF)', '가람\ufeff'], ['보이지 않는 글자(00AD)', '가\u00ad람'], ['방향 바꾸는 글자', '\u202e가람'], ['한글 채움 글자(3164)', '가람\u3164'], ['키릴 글자 о', 'Li\u043en사자'], ['변형 선택 글자', '가람\ufe0f']]) { const r = await mk(nm); T('겹치는 이름 거절: ' + why, !r.d, r.d && r.d.nm); }
  /* 사칭 */
  const FAKE = ['운영자', '운영자1', '1운영자', '운영자님', '새운영자', '운1영2자', '운a영b자', 'GM', 'gm', 'GM사자', '사자GM', 'GM1', 'G1M', 'Admin', 'ADMIN7', 'Adm1n', '4dmin', 'admin사자', 'Operator', '0perator', '관리자', '총관리자', '관리자A', '개발자', '고객센터', '손맛온라인', '게임마스터', '지엠', '지엠사자', 'Sonmat', 'sonmat1', 'Staff', '운영팀', '공지', '운영', 'ＧＭ사자', '운영자'.normalize('NFD')];
  const pass = []; for (const nm of FAKE) { const r = await mk(nm); if (r.d) pass.push(r.d.nm); } T(`운영자로 보이는 이름 ${FAKE.length}가지 거절`, !pass.length, pass);
  /* 평범한 이름을 잘못 막지 않는지 */
  const FINE = ['김영자', '사자왕', '바람검', '달빛', 'Knight', 'Sigma', 'Smith', 'modern', '관우', '서버린', '공지천', 'Magma', '영자야', '관리왕'], no = []; for (const nm of FINE) { const r = await mk(nm); if (!r.d) no.push([nm, r.q.why]); } T(`평범한 이름 ${FINE.length}가지는 만들어짐`, !no.length, no);
  /* 알아 둘 것: 규칙에 없는 비슷한 모양 */
  { const L = []; for (const nm of ['운영쟈', '관리쟈', '마스터', '총괄', '게임마스타', '사GM자', 'adrnin', '윤영자']) { const r = await mk(nm); L.push(nm + (r.d ? ' 됨' : ' 거절')); } console.log('참고', L.join(', ')); }
  { const L = []; for (const [x, y] of [['Ill왕', 'lll왕'], ['O왕자', '0왕자'], ['1번검', 'l번검'], ['Io별', 'l0별']]) { const a = await mk(x), b = await mk(y); if (!a.d || b.d) L.push([x, y]); } T('눈으로 구별하기 어려운 글자(I l 1, O 0)만 다른 이름 거절', !L.length, L); }
  /* 한꺼번에 */
  { const V = ['Tiger왕', 'tiger왕', 'TIGER왕', 'Ｔiger왕', 'Tiger왕'.normalize('NFD')], K = [...Array(120)].map((_, i) => acc('r' + i)), L = await Promise.all(K.map((tok, i) => tryIn(port, { tok, make: { nm: V[i % 5] } }))); const got = K.map((_, i) => st.load('t_usrr' + i, 0)).filter(Boolean); T('같은 이름을 120명이 한꺼번에 만들면 한 명만 됨', got.length === 1 && L.filter(q => q.hi).length === 1, [got.length, L.filter(q => q.hi).length]);
    const i = L.findIndex(q => !q.hi), q = await tryIn(port, { tok: K[i], make: { nm: '다른이름' } }); T('떨어진 사람은 다른 이름으로 바로 만들 수 있음', q.hi && st.load('t_usrr' + i, 0).nm === '다른이름', q.code); T('떨어진 시도는 장부에 남지 않음', st.ledger('t_usrr' + i).filter(l => l.kind === 'new').length === 1); }
  { const tok = acc('same'), L = await Promise.all([...Array(20)].map((_, i) => tryIn(port, { tok, make: { nm: '한칸' + i } }))); await wait(100); T('한 계정이 한 칸에 20번 한꺼번에 만들어도 캐릭터와 첫 금화는 하나', st.ledger('t_usrsame').filter(l => l.kind === 'new').length === 1 && !!st.load('t_usrsame', 0), L.map(q => q.code)); const nm = st.load('t_usrsame', 0).nm, left = []; for (let i = 0; i < 20; i++) if ('한칸' + i !== nm) { const r = await mk('한칸' + i); if (!r.d) left.push(i); } T('만들지 못한 이름 19개는 남이 쓸 수 있음', !left.length, left); }
  { const tok = acc('two'); await tryIn(port, { tok, slot: 0, make: { nm: '둘째칸' } }); await wait(60); const q = await tryIn(port, { tok, slot: 1, make: { nm: '둘째칸' } }); T('한 계정의 다른 칸에서도 같은 이름은 거절', !q.hi && !st.load('t_usrtwo', 1), q.code); }
  /* 칸 번호 */
  { const tok = acc('slot'), out = []; for (const slot of [3, 7, -1, 1.5, '1', { a: 1 }, [0], true, 1e99]) { const q = await tryIn(port, { tok, slot, make: { nm: '칸장난' } }); if (q.hi) out.push(slot); } const made = [0, 1, 2].filter(k => st.load('t_usrslot', k)); T('잘못된 칸 번호 9가지는 만들지 않고 거절', !out.length && !made.length, [out, made]); const r = await mk('칸장난'); T('거절된 이름은 남이 쓸 수 있음', r.d); }
  /* 들어간 뒤 이름 바꾸기 */
  { const u = 'chg', tok = acc(u), w = new WS('ws://127.0.0.1:' + port); await new Promise(r => { w.on('open', () => w.send(JSON.stringify({ t: 'hello', ver: 1, slot: 0, tok, c: {}, v: {}, make: { nm: '그대로' } }))); w.on('message', (d, b) => { if (!b && JSON.parse(d).k === 'hi') r(); }); }); for (const o of [{ t: 'c', c: { nm: '운영자' } }, { t: 'v', v: { n: '운영자', nm: '운영자' } }, { t: 'nm', nm: '운영자' }]) w.send(JSON.stringify(o)); await wait(200); const h = [...s.room.heroes.values()].find(h => h.uid === 't_usr' + u), seen = h ? JSON.stringify([h.n, h.nm, h.v, h.ch && h.ch.d.nm]) : ''; s.room.persist(); T('들어간 뒤 운영자 이름으로 바꾸기 거절 (저장과 남에게 보이는 이름)', st.load('t_usr' + u, 0).nm === '그대로' && !!h && !seen.includes('운영자'), seen.slice(0, 200)); w.close(); }
  await wait(200); await s.close(); if (st.close) st.close(); console.log(ok + '/' + (ok + bad)); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
