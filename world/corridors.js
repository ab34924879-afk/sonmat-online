'use strict';

/*
 * Offline corridor candidate detector for R23.
 * Grid input is row-major: 0 = blocked, 1 = walkable.
 * It returns geometry candidates only; it never changes map or entity movement.
 */
function detectCorridors({ width, height, cells, mapVersion = 'v1', minBodyRadius = 1, wideRadius = 2.5 }) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 3 || height < 3 || !cells || cells.length !== width * height) {
    throw new RangeError('invalid grid dimensions or cell buffer');
  }
  if (!(Number.isFinite(minBodyRadius) && minBodyRadius > 0 && Number.isFinite(wideRadius) && wideRadius > minBodyRadius)) {
    throw new RangeError('wideRadius must exceed positive minBodyRadius');
  }
  const n = width * height, INF = 0x3fffffff;
  const walk = new Uint8Array(n);
  for (let i = 0; i < n; i++) walk[i] = cells[i] ? 1 : 0;
  // Four-neighbour distance to blocked terrain. Boundary is treated as blocked.
  const dist = new Int32Array(n); dist.fill(INF);
  const queue = new Int32Array(n); let head = 0, tail = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    if (!walk[i] || x === 0 || y === 0 || x === width - 1 || y === height - 1) {
      dist[i] = 0; queue[tail++] = i;
    }
  }
  while (head < tail) {
    const i = queue[head++], x = i % width, y = (i / width) | 0, d = dist[i] + 1;
    const visit = j => { if (j >= 0 && j < n && walk[j] && d < dist[j]) { dist[j] = d; queue[tail++] = j; } };
    if (x) visit(i - 1); if (x + 1 < width) visit(i + 1);
    if (y) visit(i - width); if (y + 1 < height) visit(i + width);
  }
  const bodyCells = Math.ceil(minBodyRadius), wideCells = Math.ceil(wideRadius);
  const passable = new Uint8Array(n), wide = new Uint8Array(n), narrow = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    passable[i] = walk[i] && dist[i] >= bodyCells ? 1 : 0;
    wide[i] = passable[i] && dist[i] >= wideCells ? 1 : 0;
  }
  // Morphologically dilate wide regions by wideRadius-1 cells. The residual
  // passable cells form a medial bottleneck band, not every cell beside a wall.
  const nearWide = new Uint8Array(n), radius = Math.max(0, wideCells - 1);
  for (let i = 0; i < n; i++) if (wide[i]) {
    const x = i % width, y = (i / width) | 0;
    for (let dy = -radius; dy <= radius; dy++) {
      const rem = radius - Math.abs(dy), yy = y + dy;
      if (yy < 0 || yy >= height) continue;
      for (let dx = -rem; dx <= rem; dx++) {
        const xx = x + dx;
        if (xx >= 0 && xx < width) nearWide[yy * width + xx] = 1;
      }
    }
  }
  for (let i = 0; i < n; i++) narrow[i] = passable[i] && !nearWide[i] ? 1 : 0;
  // Label connected wide waiting/room regions.
  const region = new Int32Array(n); region.fill(-1);
  let regionCount = 0;
  for (let i = 0; i < n; i++) if (wide[i] && region[i] < 0) {
    const q = [i]; region[i] = regionCount;
    for (let h = 0; h < q.length; h++) {
      const k = q[h], x = k % width, y = (k / width) | 0;
      for (const j of [x ? k - 1 : -1, x + 1 < width ? k + 1 : -1, y ? k - width : -1, y + 1 < height ? k + width : -1]) {
        if (j >= 0 && wide[j] && region[j] < 0) { region[j] = regionCount; q.push(j); }
      }
    }
    regionCount++;
  }
  // Narrow connected components. Only components joining at least two distinct wide regions are corridors.
  const seen = new Uint8Array(n), candidates = [];
  for (let i = 0; i < n; i++) if (narrow[i] && !seen[i]) {
    const q = [i], portals = new Set(), cellsIn = []; seen[i] = 1;
    let maxD = 0;
    for (let h = 0; h < q.length; h++) {
      const k = q[h], x = k % width, y = (k / width) | 0;
      cellsIn.push(k); if (dist[k] > maxD) maxD = dist[k];
      for (const j of [x ? k - 1 : -1, x + 1 < width ? k + 1 : -1, y ? k - width : -1, y + 1 < height ? k + width : -1]) {
        if (j < 0) continue;
        if (wide[j]) portals.add(region[j]);
        else if (narrow[j] && !seen[j]) { seen[j] = 1; q.push(j); }
      }
    }
    if (portals.size < 2) continue;
    cellsIn.sort((a, b) => a - b);
    const portalIds = [...portals].sort((a, b) => a - b);
    const id = `${mapVersion}:${portalIds.join('-')}:${cellsIn[0]}:${cellsIn[cellsIn.length - 1]}:${cellsIn.length}`;
    candidates.push({
      id, cells: cellsIn, portals: portalIds,
      maxClearanceCells: maxD,
      estimatedWidthCells: Math.max(0, 2 * maxD - 1),
      classification: portals.size === 2 ? 'corridor_candidate' : 'junction_candidate',
      autoControlAllowed: false
    });
  }
  return { width, height, mapVersion, regionCount, candidates, clearance: dist, passable, wide, narrow };
}
if (typeof module !== 'undefined') module.exports = { detectCorridors };
if (typeof window !== 'undefined') window.detectCorridors = detectCorridors;
