/* 저장 기록의 사본 만들기, 검사하기, 한 계정씩 되살리기 (시험 단계). 매일 도는 Firestore 관리형 백업(7일)을 대신하지 않는다. 그 백업을 새 데이터베이스로 되살린 것이 온전한지 검사하고, 숙련 기록까지 함께 옮기는 데 쓴다
   node backup.mjs dump   --out 폴더 [--from 데이터베이스]        한 시점의 사본. 저장소 안 폴더에는 쓰지 않는다(개인 기록)
   node backup.mjs verify --in 폴더                               파일이 그대로인지(sha256), 읽히는지, 고유 번호가 겹치지 않는지, 숙련 기록이 저장과 맞는지
   node backup.mjs account --in 폴더 --uid 계정 [--mastery] [--apply]   한 계정. --apply 가 없으면 보여 주기만 한다
   node backup.mjs broken --in 폴더 [--apply]                     지금 읽을 수 없는 저장만 모아 되살린다
   --mark 를 dump 나 verify 에 붙이면 결과를 ops/backup 에 적는다(운영자 점검 opswatch.js 가 본다) */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { createRequire } from 'node:module';
const req = createRequire(process.env.MODS || path.join(import.meta.dirname, '../../functions/index.js')), here = createRequire(import.meta.url);
const { initializeApp } = req('firebase-admin/app'), { getFirestore, Timestamp } = req('firebase-admin/firestore'), M = here('../../functions/mastery.js'), G = here('../../functions/savegate.js');
const A = process.argv.slice(2), cmd = A[0], has = n => A.includes('--' + n), opt = n => { const i = A.indexOf('--' + n); return i < 0 ? null : A[i + 1]; }, stop = m => { console.error(m); process.exit(1); };
const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || stop('GCLOUD_PROJECT 를 적으세요') }), live = getFirestore(app), src = opt('from') ? getFirestore(app, opt('from')) : live;
const SETS = { saves: d => d.collection('saves'), growth: d => d.collection('growth'), saveregs: d => d.collection('saveregs'), chars: d => d.collectionGroup('chars'), runs: d => d.collectionGroup('runs'), masteryjobs: d => d.collection('masteryjobs') }, sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const mark = async ok => { if (has('mark')) await live.doc('ops/backup').set({ t: Date.now(), ok }); };
async function dump(out) {
  out = path.resolve(out); for (let d = out; d !== path.dirname(d); d = path.dirname(d)) if (fs.existsSync(path.join(d, '.git'))) stop('저장소 안에는 사본을 만들지 않습니다: ' + d); if (fs.existsSync(out) && fs.readdirSync(out).length) stop('비어 있지 않은 폴더입니다'); fs.mkdirSync(out, { recursive: true, mode: 0o700 });
  // 읽기 전용 트랜잭션의 모든 읽기는 같은 시점의 값이다. 그래서 저장과 숙련 기록이 서로 다른 순간의 것이 되지 않는다
  const man = { v: 1, at: 0, files: {} }; await src.runTransaction(async t => { for (const k in SETS) { const f = path.join(out, k + '.jsonl'), fd = fs.openSync(f, 'w', 0o600); let n = 0, last = null; for (;;) { let q = SETS[k](src).orderBy('__name__').limit(500); if (last) q = q.startAfter(last); const r = await t.get(q); if (r.readTime) man.at = Math.max(man.at, r.readTime.toMillis()); for (const d of r.docs) { fs.writeSync(fd, JSON.stringify([d.ref.path, d.updateTime.toMillis(), d.data()]) + '\n'); n++; } if (r.size < 500) break; last = r.docs[r.size - 1]; } fs.closeSync(fd); man.files[k] = { n }; } }, { readOnly: true });
  for (const k in man.files) man.files[k].sha = sha(path.join(out, k + '.jsonl')); fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(man, null, 1), { mode: 0o600 }); return man;
}
const lines = (dir, k) => fs.readFileSync(path.join(dir, k + '.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
function verify(dir) {
  const bad = []; let man; try { man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')); } catch (e) { return { bad: ['목록 파일을 읽을 수 없음'] }; } const D = {};
  for (const k in SETS) { const f = path.join(dir, k + '.jsonl'), m = man.files[k]; if (!m || !fs.existsSync(f)) { bad.push(k + ' 파일이 없음'); continue; } if (sha(f) !== m.sha) { bad.push(k + ' 파일이 만들 때와 다름'); continue; } D[k] = lines(dir, k); if (D[k].length !== m.n) bad.push(k + ' 개수가 다름'); } if (bad.length) return { bad, man };
  const own = new Map(); let unread = 0, dup = 0, heroes = 0; for (const [p, , d] of D.saves) { const uid = p.split('/')[1]; if (String(d.id || '').startsWith('rc.')) continue; const S = G.slots(d.data); if (!S) { unread++; continue; } for (const s of S) if (s) { heroes++; if (s.cn) { if (own.has(s.cn)) dup++; own.set(s.cn, uid); } } }
  let mis = 0, lone = 0; for (const [p, , d] of D.chars) { const [, uid, , cn] = p.split('/'); if (own.has(cn) && own.get(cn) !== uid) mis++; if (!own.has(cn) && !d.gone) lone++; }
  const C = new Set(D.chars.map(x => x[0])); let orphan = 0, over = 0; const sum = new Map(); for (const [p, , d] of D.runs) { const c = p.split('/').slice(0, 4).join('/'); if (!C.has(c)) orphan++; } for (const [, , d] of D.chars) if (!Array.isArray(d.k) || d.k.length !== 5 || d.k.some(x => !Number.isInteger(x) || x < 0 || x > M.CAP)) over++;
  if (unread) bad.push(`읽을 수 없는 저장 ${unread}개`); if (dup) bad.push(`겹친 고유 번호 ${dup}개`); if (mis) bad.push(`다른 계정에 붙은 숙련 기록 ${mis}개`); if (orphan) bad.push(`주인 없는 접속 기록 ${orphan}개`); if (over) bad.push(`모양이 틀린 숙련 기록 ${over}개`);
  return { bad, man, D, info: { 저장: D.saves.length, 캐릭터: heroes, 숙련: D.chars.length, 지워짐_소식을_기다리는_숙련: lone, 만든_시각: new Date(man.at).toISOString() } };
}
const say = raw => { const S = raw == null ? null : G.slots(raw); return S ? S.map((s, i) => s ? `${i + 1}번 레벨 ${s.lv} 금화 ${s.gold} 장비 ${G.gear(s).length}` : `${i + 1}번 비어 있음`).join(' / ') : '읽을 수 없음'; };
/* 저장, 저장 등록부를 함께 되돌린다. 숙련 기록은 줄어들지 않는 기록이라 지금 것을 그대로 두고, 지금 없거나 --mastery 로 고른 때만 사본의 것(접속 기록까지 한 벌)을 쓴다
   그 사이 게임이 저장했으면 아무것도 바꾸지 않는다. 판 번호 b 는 낮추지 않는다(옛 버전이 덮지 못하게) */
async function account(V, uid, apply, dir, withM) {
  const o = V.D.saves.find(x => x[0] === 'saves/' + uid); if (!o) return '사본에 이 계정이 없습니다'; const s = await live.doc('saves/' + uid).get(); if (!s.exists) return '지금 이 계정이 없습니다. 탈퇴한 계정은 되살리지 않습니다'; const n = s.data(); if (n.id !== o[2].id) return '아이디가 다릅니다'; if (!G.slots(o[2].data)) return '사본의 저장도 읽을 수 없습니다';
  console.log(`지금  ${say(n.data)}\n사본  ${say(o[2].data)}`); if (!apply) { console.log('미리 보기입니다. 아무것도 쓰지 않았습니다'); return ''; }
  const cs = V.D.chars.filter(x => x[0].startsWith(`mastery/${uid}/`)), rs = V.D.runs.filter(x => x[0].startsWith(`mastery/${uid}/`)), cur = new Map((await live.collection(`mastery/${uid}/chars`).get()).docs.map(d => [d.ref.path, d.data()])), use = cs.filter(x => withM || !cur.has(x[0]));
  const keep = path.join(dir, `before-${uid}-${Date.now()}.json`); fs.writeFileSync(keep, JSON.stringify({ save: n, mastery: [...cur] }), { mode: 0o600 });
  const A2 = G.slots(o[2].data), now = Date.now(), reg = { c: {} }; A2.forEach((a, i) => { if (a && a.cn) reg.c[a.cn] = { nm: String(a.nm || ''), g: a.gender || 'm', slot: i, at: now, ...G.FREE }; }); const L0 = G.slots(n.data); if (L0) for (const a of L0) if (a && a.cn && !reg.c[a.cn]) reg.c[a.cn] = { nm: String(a.nm || ''), g: a.gender || 'm', slot: 0, at: now, ...G.FREE, gone: now };
  // 먼저 숙련의 차수를 올린 새 기록과 접속 기록, 그다음 저장. 저장이 밀려나면 숙련도 바꾸지 않도록 한 트랜잭션에 넣는다
  try { await live.runTransaction(async t => { const z = await t.get(live.doc('saves/' + uid)); if (!z.exists || !z.updateTime.isEqual(s.updateTime)) throw Error('그 사이 새 저장이 들어와 멈췄습니다'); t.set(z.ref, { data: o[2].data, id: n.id, t: now, rv: true, ...(n.b ? { b: n.b } : {}) }); t.set(live.doc('saveregs/' + uid), reg); for (const [p, , d] of use) t.set(live.doc(p), d); for (const [p, , d] of rs) if (use.some(c => p.startsWith(c[0] + '/'))) t.set(live.doc(p), d); t.set(live.collection('restores').doc(), { uid, who: process.env.WHO || 'tool', why: opt('why') || 'backup', t: now }); }); } catch (e) { fs.rmSync(keep); return e.message; }
  console.log(`되살렸습니다. 숙련 기록 ${use.length}개를 함께 되살림. 바꾸기 전 기록: ${keep}`); return '';
}
if (cmd === 'dump') { const m = await dump(opt('out') || stop('--out')), v = verify(opt('out')); console.log(JSON.stringify({ ...v.info, 문제: v.bad })); await mark(!v.bad.length); process.exit(v.bad.length ? 1 : 0); }
const dir = opt('in') || stop('dump, verify, account, broken 가운데 하나와 폴더가 필요합니다'), V = verify(dir);
if (cmd === 'verify') { console.log(JSON.stringify({ ...V.info, 문제: V.bad })); await mark(!V.bad.length); process.exit(V.bad.length ? 1 : 0); }
if (!V.D) stop('사본이 온전하지 않아 쓰지 않습니다: ' + V.bad.join(', '));
if (cmd === 'account') { const e = await account(V, opt('uid') || stop('--uid'), has('apply'), dir, has('mastery')); if (e) stop(e); process.exit(0); }
if (cmd === 'broken') { const q = await live.collection('saves').get(); let n = 0, no = 0; for (const d of q.docs) if (!String(d.data().id || '').startsWith('rc.') && !G.slots(d.data().data)) { const e = await account(V, d.id, has('apply'), dir, false); if (e) { no++; console.error(d.id, e); } else n++; } console.log(`읽을 수 없던 저장 ${n + no}개, ${has('apply') ? '되살림' : '되살릴 수 있음'} ${n}개`); process.exit(no ? 1 : 0); }
stop('모르는 명령');
