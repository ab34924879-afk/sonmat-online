/* node tools/r26/heights.js 빌드폴더 > tools/r26/heights.json : 몬스터마다 화면에 그리는 키(1배 px). tip16.py 가 읽는다 */
const L=require('../r21/lib');(async()=>{const S=await L.serve(process.argv[2]||'.');const O=await L.open(S.port,'cls=knight&g=m&lv=30&enh=3&gfx=0&drsmin=1&space=e12',{seed:1});
console.log(JSON.stringify(await O.p.evaluate(()=>{const o={};window.requestAnimationFrame=()=>0;const T=window.__qa('MT');for(const k in T){window.__o={type:k,t:T[k]};o[k]=+window.__qa('mobH(window.__o)').toFixed(2)}return o})));await O.b.close();S.close()})()
