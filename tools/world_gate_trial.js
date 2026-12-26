/* 세계지도 시험판: 닫힌 지역 입장 검사를 함께 쓰는 서버(시험판)에 이어 보는 시험.
   node tools/world_gate_trial.js <서버 폴더>   (예: claude/project-thread-g3keuf 의 server 폴더를 따로 받아서)
   서버 파일은 고치지 않는다. 이 시험이 도는 동안만 Hero 와 Room 의 함수 앞에 검사를 끼운다.
   들어가는 길: 접속과 재접속, 계단과 문, 귀환, 부활, 랜덤이동, 배와 비행선, 걷기, 순간이동 */
'use strict';
const path = require('path'), S = path.resolve(process.argv[2] || 'server'), Room = require(S + '/room'), Hero = Room.Hero || require(S + '/hero'), W = require(S + '/world');
const { checkPlace } = require('../functions/region'), REGIONS = require('../world/regions.js');
let CAP = 39;
const place = (x, y, l) => ({ pos: { map: REGIONS.mapOf(l), x, y } }), closed = (x, y, l) => !checkPlace(place(x, y, l), CAP).ok;
const H = (Hero.Hero || Hero).prototype, R0 = Room.prototype, keep = { jump: H.jump, land: H.land, claim: H.claim, leap: H.leap, state: H.state, join: R0.join, walk: H.walk };
const no = (h, how, x, y, l) => { h.room.reject(h, 'region', '닫힌 지역: ' + how, { x, y, l }); };
function wire() {
  H.jump = function (x, y, l) { if (isFinite(x) && isFinite(y) && W.floors[l] && closed(x, y, l)) { no(this, '이동', x, y, l); this.correct(); return false; } return keep.jump.call(this, x, y, l); };
  H.land = function (x, y) { if (closed(x, y, 0)) { no(this, '내리기', x, y, 0); const v = this.vs; this.voy = false; this.path.length = 0; this.knp.length = 0; this.setDown(v.x, v.y); this.correct(); return false; } return keep.land.call(this, x, y); };
  H.claim = function (x, y, kn, fix) { if (fix === this.fix && this.alive && closed(x, y, this.P.lay)) { no(this, '걷기', x, y, this.P.lay); this.correct(); return; } return keep.claim.call(this, x, y, kn, fix); };
  H.leap = function (k, x, y) { if (k === 'blink' && closed(x, y, this.P.lay)) { no(this, '순간이동', x, y, this.P.lay); this.correct(); return; } return keep.leap.call(this, k, x, y); };
  /* 접속: 서버가 정한 마지막 자리나 저장 자리가 닫힌 곳이면 여명의 마을 앞에 세운다. 나머지 저장은 손대지 않는다 */
  R0.join = function (uid, c, ch) { const h = keep.join.call(this, uid, c, ch); if (h && !h.voy && closed(h.P.x, h.P.y, h.P.lay)) { no(h, '접속', h.P.x, h.P.y, h.P.lay); h.setLay(0); apart(h, ...W.start); h.renew(); h.correct(); } return h; };
}
/* 서버의 setDown 은 몬스터 몸만 보고 다른 유저는 보지 않아 한꺼번에 돌아오면 한 점에 겹친다. 다른 유저와 0.8칸 이상 띄운 빈자리를 찾는다 */
function apart(h, x0, y0, gap = .8) {
  const near = [...h.room.heroes.values()].filter(o => o !== h && o.P.lay === h.P.lay && Math.hypot(o.P.x - x0, o.P.y - y0) < 16);
  for (let r = 0; r < 14; r += .45) for (let i = 0, n = r ? Math.ceil(r * 7) : 1; i < n; i++) { const a = i / n * 6.283, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r;
    if (h.F.free(x, y, .3, false) && h.F.town(x, y) && !h.room.bodyAt(h.P.lay, x, y, h) && near.every(o => Math.hypot(o.P.x - x, o.P.y - y) >= gap)) { h.P.x = x; h.P.y = y; return true; } }
  h.setDown(x0, y0); return false;
}
const unwire = () => { for (const k of ['jump', 'land', 'claim', 'leap']) H[k] = keep[k]; R0.join = keep.join; };
let ok = 0, bad = 0; const out = [];
const T = (n, v, x) => { v ? ok++ : bad++; out.push([n, !!v]); console.log(v ? 'ok  ' : 'FAIL', n, v || x === undefined ? '' : JSON.stringify(x)); };
const mk = (R, u, x, y, lay = 0, o = {}) => { const h = R.join(u, Object.assign({ lv: 45, cls: 'mage', clsLv: 30, hpA: [], eq: { w: 'st_star' }, x, y, lay }, o)); h.conn = { send() {} }; return h; };
const icy = h => !checkPlace(place(h.P.x, h.P.y, h.P.lay), 39).ok;
/* 얼음 땅에서 몸이 설 수 있는 자리와, 서리 왕국으로 가는 선착장을 표에서 찾는다 */
let ice = null; for (let y = 60; y < 150 && !ice; y++) for (let x = 440; x < 600; x++) if (!checkPlace(place(x + .5, y + .5, 0), 39).ok && W.floors[0].free(x + .5, y + .5, .5, false) && !W.floors[0].town(x + .5, y + .5)) { ice = [x + .5, y + .5]; break; }
const iceTown = [468.5, 154.6], docks = [], seen = new Set();
(function walk(d) { if (Array.isArray(d)) { if (d.length >= 2 && typeof d[0] === 'number' && typeof d[1] === 'number') docks.push(d); else d.forEach(walk); } else if (d && typeof d === 'object') { if (typeof d.x === 'number') docks.push([d.x, d.y]); Object.values(d).forEach(walk); } })(W.docks);
const iceDocks = docks.filter(d => closed(d[0], d[1], 0)), l4 = W.doors.filter(d => d.tl === 4 || REGIONS.mapOf(d.tl) === 'frost_dungeon');
function run(wired) {
  const r = {}, R = new Room({ test: true }); if (wired) wire(); else unwire();
  let h = mk(R, 'a', ...ice); r['접속: 저장 자리가 서리 설원'] = icy(h);
  h = mk(R, 'b', ...iceTown); r['접속: 저장 자리가 서리성 마을'] = icy(h);
  h = mk(R, 'c', 306.5, 306.5); unwire(); h.setLay(0); h.P.x = ice[0]; h.P.y = ice[1]; R.leave(h); if (wired) wire(); h = mk(R, 'c', 306.5, 306.5); r['재접속: 서버가 기억한 자리가 서리 왕국'] = icy(h);
  h = mk(R, 'd', 306.5, 306.5); h.jump(...iceTown, 0); r['귀환: 서리성 마을을 부름'] = icy(h);
  h = mk(R, 'e', 306.5, 306.5); h.fall(); R.time += 3; h.jump(...iceTown, 0); r['부활: 서리성 마을을 부름'] = icy(h);
  if (l4.length) { const d = l4[0]; h = mk(R, 'f', 306.5, 306.5); h.setLay(d.l); h.P.x = d.x; h.P.y = d.y; h.jump(d.tx, d.ty, d.tl); r['계단: 서리 던전으로 내려감'] = h.P.lay === d.tl; }
  if (iceDocks.length) { const d = iceDocks[0]; let line = null; for (const a of docks) { if (closed(a[0], a[1], 0)) continue; h = mk(R, 'g' + a, a[0], a[1]); h.P.x = a[0]; h.P.y = a[1]; h.state(false, true, a[0], a[1], h.fix); if (!h.voy) continue; R.time += 9; h.land(d[0], d[1]); if (!line || icy(h)) line = h; if (icy(h)) break; } r['비행선: 서리 왕국에서 내림'] = !!line && icy(line); }
  /* 걷기와 순간이동: 땅 경계 바로 밖에 세워 두고 안쪽을 말한다 */
  h = mk(R, 'h', 306.5, 306.5); h.P.x = ice[0] - .4; h.P.y = ice[1]; const cl = h.path.length; h.claim(ice[0], ice[1], 0, h.fix); r['걷기: 닫힌 땅 안쪽을 말함'] = h.path.length > cl;
  h = mk(R, 'i', 306.5, 306.5); h.P.x = ice[0] - 1; h.P.y = ice[1]; h.leap('blink', ice[0], ice[1]); r['순간이동: 닫힌 땅 안쪽'] = Math.hypot(h.P.x - ice[0], h.P.y - ice[1]) < .6;
  return r;
}
const plain = run(false), gated = run(true);
console.log('검사 없는 서버', JSON.stringify(plain)); console.log('검사 이은 서버', JSON.stringify(gated));
for (const k in gated) T('39 단계에서 막힘 · ' + k + (plain[k] ? '' : ' (지금 서버도 막음)'), !gated[k]);
{ const R = new Room({ test: true }); wire();
  let h = mk(R, 'z', ...ice), v = [h.P.lv, h.P.cls]; T('자리만 여명의 마을로, 레벨과 직업은 그대로', !icy(h) && Math.hypot(h.P.x - W.start[0], h.P.y - W.start[1]) < 14 && v.join() === '45,mage', [h.P.x, h.P.y, v]);
  const H2 = []; for (let i = 0; i < 120; i++) H2.push(mk(R, 'n' + i, ...ice)); let lap = 9; for (let i = 0; i < 120; i++) for (let j = 0; j < i; j++) lap = Math.min(lap, Math.hypot(H2[i].P.x - H2[j].P.x, H2[i].P.y - H2[j].P.y)); T('120명이 한꺼번에 돌려보내져도 몸이 겹치지 않음 (가장 가까운 거리 ' + lap.toFixed(2) + '칸)', lap >= .8 - 1e-6, lap);
  h = mk(R, 'p', 306.5, 306.5); h.claim(h.P.x + .5, h.P.y, 0, h.fix); T('열린 땅 걷기는 그대로', h.path.length === 1);
  h = mk(R, 'q', 306.5, 306.5); h.fall(); R.time += 3; T('열린 마을 부활은 그대로', h.jump(...W.start, 0) === true);
  const d = W.doors.find(d => !closed(d.x, d.y, d.l) && !closed(d.tx, d.ty, d.tl)); h.setLay(d.l); h.P.x = d.x; h.P.y = d.y; T('열린 계단은 그대로', h.jump(d.tx, d.ty, d.tl) === true);
  CAP = 50; h = mk(R, 'r', ...ice); T('50 단계로 열면 서리 왕국 접속 가능', icy(h)); }
/* 랜덤이동은 지금 서 있는 땅 안에서만 뽑는다 */
{ let n = 0; CAP = 39; for (let i = 0; i < 400; i++) { const p = W.floors[0].scroll(306.5, 306.5); if (p && closed(p[0], p[1], 0)) n++; } T('본토에서 랜덤이동 400번, 닫힌 땅 0번', n === 0, n); }
console.log(ok + '/' + (ok + bad)); process.exitCode = bad ? 1 : 0;
