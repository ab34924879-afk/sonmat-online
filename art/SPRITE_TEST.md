# 기사 이동 스프라이트 테스트 리소스

## 구성
- PNG: `characters/sonmat_knight_walk_8dir_4frames.png`
- 아틀라스: `characters/knight_m_walk.atlas.json`
- 독립 검사기: `preview-knight-walk.html`

## 규격 및 기준점
- 4열 × 8행, 32프레임, 셀 222×222px, 전체 888×1776px
- 공통 발 접지선: `anchorY=202`
- 방향별 `anchorXByRow=[114,113,113,110,107,102,110,117]`
- 행 순서 S, SW, W, NW, N, NE, E, SE
- 게임 방향 변환: `row = (d + 6) % 8`

## 수정 내역
- 검사 페이지의 이미지 경로를 `./characters/sonmat_knight_walk_8dir_4frames.png`로 수정.
- 방향별 몸통 중심의 좌우 차이를 반영해 행별 anchorX를 추가.
- E 행 4프레임의 수평 오프셋을 각각 +4, +2, -3, -4px 적용해 프레임 간 중심 흔들림을 줄임.
- 검사 페이지 확대 시 픽셀 계단 현상을 줄이도록 `image-rendering:auto` 적용.

## 검증 한계
- E 행의 alpha-centroid는 보정 전 105.7, 108.0, 112.7, 113.5px에서 보정 후 109.5~110.0px로 좁아짐.
- 32셀 모두 불투명 픽셀 최하단은 y=201로 유지.
- 행별 anchorX는 이미지 기반 초기값이며 실제 게임의 발 접지와 캐릭터 이동 좌표에 맞는지 엔진에서 확인해야 한다.
- 4프레임 애니메이션은 기존 10프레임보다 덜 부드러울 수 있다.
- PNG 파일은 별도 전달된 보정본을 지정 경로에 배치해야 하며, 게임 런타임 연결은 아직 수행하지 않았다.

## 안전
기존 3D 렌더러, 전투 코드, 저장/Firebase, `sw.js`, 운영자 데이터는 변경하지 않는다.
