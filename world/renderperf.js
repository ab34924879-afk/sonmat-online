/* R7 no-quality-loss render work: exact viewport label broad phase and opt-in
   local frame profiler. ?r7render=0 = original scan. ?r7diag=1 = collect only
   local, bounded frame timings; no network, storage, or player identifiers. */
(function(){'use strict';
const R=window.R7RENDER={on:!/[?&]r7render=0\b/.test(location.search)};
const CELL=64,MIN=24;
/* Each item is in one bucket. Queries expand by the maximum half-width, so
   overlap tests cannot miss any candidate. Exact caller predicates decide.
   Callbacks must be order independent (boolean tests or building a set). */
R.index=()=>{let all=[],buckets=null,half=0,valid=true;
  function put(e){const b=Math.floor(e.mid/CELL);let a=buckets.get(b);if(!a)buckets.set(b,a=[]);a.push(e.item)}
  return {
    add(item,lo,hi){const mid=(lo+hi)/2,h=(hi-lo)/2,e={item,mid};
      all.push(e);if(!Number.isFinite(mid)||!Number.isFinite(h)||h<0){valid=false;buckets=null;return}
      half=Math.max(half,h);if(!valid)return;
      if(buckets)put(e);else if(all.length===MIN){buckets=new Map();for(const q of all)put(q)}
    },
    visit(lo,hi,fn){if(buckets&&Number.isFinite(lo)&&Number.isFinite(hi)&&lo<=hi){const a=Math.floor((lo-half-1)/CELL),b=Math.floor((hi+half+1)/CELL);
        if(Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&b-a<=buckets.size*2+4){for(let k=a;k<=b;k++){const L=buckets.get(k);if(L)for(const q of L)if(fn(q))return true}return false}}
      for(const q of all)if(fn(q.item))return true;return false
    }
  }
};
if(!/[?&]r7diag=1\b/.test(location.search))return;
const LIMIT=3600,frames=new Array(LIMIT);let head=0,size=0,last=null,cur=null,t0=0;
const pct=(a,p)=>a.length?a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]:null;
function stat(a){return{n:a.length,mean:a.length?a.reduce((n,v)=>n+v,0)/a.length:null,p50:pct(a,.5),p95:pct(a,.95),p99:pct(a,.99),max:a.length?Math.max(...a):null,over16:a.filter(x=>x>16.667).length,over33:a.filter(x=>x>33.333).length}}
const P=R.probe={
 begin(now,meta){cur=null;if(!meta){last=null;return}const dt=last===null?null:now-last;last=now;t0=performance.now();cur={dt:Number.isFinite(dt)&&dt>0?dt:null,meta,stages:{},extra:{},start:t0}},
 mark(name){if(!cur)return;const now=performance.now();cur.stages[name]=(cur.stages[name]||0)+now-t0;t0=now},
 extra(name,ms){if(cur)cur.extra[name]=(cur.extra[name]||0)+ms},
 end(){if(!cur)return;P.mark('tail');cur.cpu=performance.now()-cur.start;delete cur.start;frames[head]=cur;head=(head+1)%LIMIT;size=Math.min(LIMIT,size+1);cur=null},
 reset(){head=size=0;last=cur=null;frames.fill(undefined)},
 report(){const rows=Array.from({length:size},(_,i)=>frames[(head-size+i+LIMIT)%LIMIT]),dt=rows.map(r=>r.dt).filter(Number.isFinite),names=new Set(rows.flatMap(r=>Object.keys(r.stages))),stages={};
   for(const k of names)stages[k]=stat(rows.map(r=>r.stages[k]).filter(Number.isFinite));
   const extra={};for(const k of new Set(rows.flatMap(r=>Object.keys(r.extra))))extra[k]=stat(rows.map(r=>r.extra[k]).filter(Number.isFinite));
   const quality={};for(const r of rows){const k=r.meta.q+'@'+r.meta.w+'x'+r.meta.h;quality[k]=(quality[k]||0)+1}
   return{samples:size,frameMs:stat(dt),mainThreadWallMs:stat(rows.map(r=>r.cpu)),stages,extra,quality,recent:rows.length?rows[rows.length-1].meta:null}},
};window.SONMAT_R7_PERF=P;
if(window.document&&document.addEventListener)document.addEventListener('visibilitychange',()=>{last=cur=null});
})();
