'use strict';

/*
 * R23 shared flow-field prototype.
 * Reverse Dijkstra for many agents sharing one goal. Grid cells are row-major.
 * No game hooks, entity movement, timers or mutable world state.
 */
function buildFlowField({ width, height, walkable, goals, congestion, terrainCost, diagonal = false, diagonalCornerCut = false }) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || !walkable || walkable.length !== width * height) throw new RangeError('invalid grid');
  const n = width * height;
  if (congestion && congestion.length !== n || terrainCost && terrainCost.length !== n) throw new RangeError('cost buffers must match grid size');
  const n = width * height;
  if (!Array.isArray(goals) || !goals.length) throw new RangeError('at least one goal required');
  const costAt = (arr, i, fallback) => arr == null ? fallback : Number(arr[i]);
  const dist = new Float64Array(n); dist.fill(Infinity);
  const next = new Int32Array(n); next.fill(-1);
  const done = new Uint8Array(n);
  // Binary min-heap with deterministic cell-index tie breaking.
  const heap = [];
  const less = (a,b) => a.d < b.d - 1e-9 || Math.abs(a.d-b.d) <= 1e-9 && a.i < b.i;
  const push = v => { let k=heap.length; heap.push(v); while(k){const p=(k-1)>>1;if(!less(v,heap[p]))break;heap[k]=heap[p];k=p;}heap[k]=v; };
  const pop = () => {const root=heap[0],last=heap.pop();if(heap.length){let k=0;while(true){let c=k*2+1;if(c>=heap.length)break;if(c+1<heap.length&&less(heap[c+1],heap[c]))c++;if(!less(heap[c],last))break;heap[k]=heap[c];k=c;}heap[k]=last;}return root;};
  const valid = i => Number.isInteger(i) && i>=0 && i<n && !!walkable[i];
  for (const g of goals) { if(!valid(g)) continue; dist[g]=0; push({i:g,d:0}); }
  if (!heap.length) throw new Error('no walkable goal');
  const dirs = diagonal ? [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[-1,-1,Math.SQRT2]] : [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1]];
  while(heap.length){
    const cur=pop(),i=cur.i;if(done[i]||cur.d>dist[i]+1e-9)continue;done[i]=1;
    const x=i%width,y=(i/width)|0;
    for(const [dx,dy,step] of dirs){
      const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=width||yy>=height)continue;
      const j=yy*width+xx;if(!valid(j)||done[j])continue;
      if(dx&&dy&&!diagonalCornerCut&&(!valid(y*width+xx)||!valid(yy*width+x)))continue;
      // Reverse search: a forward move from predecessor j enters current cell i, so charge i.
      const tc=costAt(terrainCost,i,1),cg=costAt(congestion,i,0);
      if(!(Number.isFinite(tc)&&tc>0&&Number.isFinite(cg)&&cg>=0))throw new RangeError('terrain cost must be positive and congestion nonnegative');
      const nd=cur.d+step*(tc+cg);
      if(nd<dist[j]-1e-9){dist[j]=nd;next[j]=i;push({i:j,d:nd});}
      else if(Math.abs(nd-dist[j])<=1e-9&&(next[j]<0||i<next[j]))next[j]=i;
    }
  }
  return {
    width,height,dist,next,
    reachable(i){return Number.isInteger(i)&&i>=0&&i<n&&Number.isFinite(dist[i]);},
    step(i){if(!Number.isInteger(i)||i<0||i>=n)throw new RangeError('cell out of range');return next[i];},
    pathFrom(start,maxSteps=n){if(!Number.isInteger(start)||start<0||start>=n)throw new RangeError('start out of range');const path=[],seen=new Uint8Array(n);let i=start;while(i>=0&&path.length<maxSteps&&!seen[i]){path.push(i);if(dist[i]===0)break;seen[i]=1;i=next[i];}return path;}
  };
}
if(typeof module!=='undefined')module.exports={buildFlowField};
if(typeof window!=='undefined')window.buildFlowField=buildFlowField;
