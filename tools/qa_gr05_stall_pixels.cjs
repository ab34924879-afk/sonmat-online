/* Isolates the two real source pixel loops; excludes canvas/texture transfer.
   Run from fixture root with src/world/clarity.js and work/world/clarity.js. */
const fs=require('fs'),assert=require('assert/strict'),{performance}=require('perf_hooks');
const src=fs.readFileSync('src/world/clarity.js','utf8'),work=fs.readFileSync('work/world/clarity.js','utf8');
const anchor='  const A=new Float32Array(n*n),W=new Float32Array(n*n),R=3,m=2*R+1;';
const s=src.indexOf(anchor),e=src.indexOf('  g.putImageData(I,0,0);return M[n]=s}',s);
assert(s>=0&&e>s);
const base=new Function('Y','d','n','TH',src.slice(s,e));
const s2=work.indexOf('function texPixelsFast('),e2=work.indexOf('/* clarity on a copy:',s2);assert(s2>=0&&e2>s2);
const fast=new Function('TH',work.slice(s2,e2)+';return texPixelsFast;');
const median=a=>{let b=a.slice().sort((a,b)=>a-b);return +b[Math.floor(b.length/2)].toFixed(3)};
const p95=a=>{let b=a.slice().sort((a,b)=>a-b);return +b[Math.ceil(b.length*.95)-1].toFixed(3)};
let seed=12345,rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24};
const results=[];
for(const n of [64,160,320,512,768])for(const fine of [0,.15]){
 const TH={fine,wide:.28,lim:14},Y=new Float32Array(n*n),d=new Uint8ClampedArray(n*n*4),f=fast(TH);
 for(let i=0;i<d.length;i++)d[i]=rand();for(let i=0,k=0;i<Y.length;i++,k+=4)Y[i]=d[k]*.3+d[k+1]*.59+d[k+2]*.11;
 let A=[],B=[];
 for(let i=0;i<26;i++){
  let x=new Uint8ClampedArray(d),y=new Uint8ClampedArray(d),ma,mb;
  if(i%2){let t=performance.now();f(Y,y,n);mb=performance.now()-t;t=performance.now();base(Y,x,n,TH);ma=performance.now()-t}
  else{let t=performance.now();base(Y,x,n,TH);ma=performance.now()-t;t=performance.now();f(Y,y,n);mb=performance.now()-t}
  assert.deepEqual(x,y,'pixel mismatch '+n+' '+fine);if(i>=6){A.push(ma);B.push(mb)}
 }
 results.push({n,fine,exact:26,baselineMedian:median(A),candidateMedian:median(B),baselineP95:p95(A),candidateP95:p95(B)})
}
console.log(JSON.stringify(results,null,2));
