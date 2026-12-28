/* 세계지도 시험판 · 닫힌 지역 입장 검사 초안 (순수 함수). index.js 에 연결하지 않았고 배포하지 않음.
   저장된 자리가 닫힌 지역이거나 모르는 지도면, 자리만 여명의 마을로 바꾸라고 알려 줌.
   레벨, 경험치, 장비, 금화, 창고는 읽지도 바꾸지도 않으므로 재접속, 귀환, 부활, 순간이동 어느 길로 들어가도 같은 검사를 받음.
   배포할 때는 world/regions.js 를 functions 폴더에도 같은 내용으로 두어야 함 */
const REGIONS = require('../world/regions.js');
const N = REGIONS.MAPS.world.n;
/* 서리 왕국 땅의 테두리 (게임의 지역 경계와 같은 꼭짓점, 여기서는 바다 쪽 여유 없이 땅만 봄) */
const ICE = [549,12,561,12,561,15,588,12,591,15,594,27,603,36,603,75,606,75,603,87,597,87,588,99,582,99,576,105,558,105,546,93,534,96,534,105,528,108,528,114,522,120,522,144,519,144,513,159,507,159,501,165,492,165,492,168,483,168,483,171,459,168,456,162,447,162,447,159,438,159,435,153,420,150,411,141,408,129,405,129,408,69,414,66,426,33,435,30,447,15,465,15,465,18,492,18,492,21,498,21,498,24,504,24,504,27,510,27,522,36,522,33,534,33,537,24];
const DAWN = { map: 'world', x: 307.7, y: 308.1 };
function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const xi = poly[i], yi = poly[i + 1], xj = poly[j], yj = poly[j + 1];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const regionOf = p => (p.map === 'world' ? (inside(ICE, p.x, p.y) ? 'frost_kingdom' : null) : REGIONS.MAPS[p.map].exit);
/* slot: 캐릭터 저장 한 칸. cap: 지금 열린 최고 레벨 단계(39, 50) */
function checkPlace(slot, cap) {
  if (!slot || !slot.pos) return { ok: true };
  const p = REGIONS.readPos(slot.pos);
  if (!p || p.map === 'world' && (p.x < 0 || p.y < 0 || p.x >= N || p.y >= N)) return { ok: false, why: 'map-bad', to: DAWN };
  const r = regionOf(p);
  return r && !REGIONS.isOpen(r, cap) ? { ok: false, why: 'region-closed', to: DAWN } : { ok: true };
}
/* 자리만 바꾼 새 저장을 돌려줌. 원본은 그대로 둠 */
const placeFixed = (slot, cap) => { const r = checkPlace(slot, cap); return r.ok ? slot : Object.assign({}, slot, { pos: Object.assign({}, r.to) }); };
/* 배와 비행선: 요금과 도착지는 화면이 보낸 값이 아니라 표에서만 정함 */
function checkBoard(port, from, gold, cap) {
  const p = REGIONS.PORTALS[port];
  if (!p || from !== p.a && from !== p.b) return { ok: false, why: 'no-port' };
  const to = from === p.a ? p.b : p.a;
  if (!REGIONS.isOpen(to, cap)) return { ok: false, why: 'region-closed' };
  if (!(gold >= p.fare)) return { ok: false, why: 'gold' };
  return { ok: true, to, fare: p.fare };
}
module.exports = { checkPlace, placeFixed, checkBoard, DAWN };
