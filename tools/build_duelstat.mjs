/* 결투 심판 함수가 쓸 능력치 계산식을 게임(index.html)에서 그대로 옮겨 functions/duelstat.js를 만든다.
   장비표, 세트, 직업, 공격·방어·명중 식이 바뀌면 다시 실행하고 함수도 다시 배포한다.
   node tools/build_duelstat.mjs          파일 만들기
   node tools/build_duelstat.mjs --check  게임과 같은지만 확인 (functions npm test가 씀) */
import {readFileSync,writeFileSync} from 'node:fs';
const R=new URL('../',import.meta.url),t=readFileSync(new URL('index.html',R),'utf8'),OUT=new URL('functions/duelstat.js',R);
const from=(a,b)=>{const i=t.indexOf('\n'+a);if(i<0||t.indexOf('\n'+a,i+1)>=0)throw new Error('게임에서 찾지 못했거나 여러 개: '+a);const j=t.indexOf(b,i+1);if(j<0)throw new Error('끝을 찾지 못함: '+a);return t.slice(i+1,j+b.length)};
const line=a=>from(a,'\n').trimEnd();
const cut=(a,b)=>{const i=t.indexOf(a),j=t.indexOf(b,i);if(i<0||j<0||t.indexOf(a,i+1)>=0)throw new Error('게임에서 찾지 못함: '+a);return t.slice(i,j)};
const clean=s=>s.replace(/,(name|desc|ic|col|txt|sub):('(?:[^'\\]|\\.)*')/g,(m,k,v)=>k=='name'?m:'');
const parts=[
  clean(from('const ITEMS={','\n};')),line('const SETS={'),
  line('const baseK='),line('const setCount='),line('const setBonus='),line('const armAtk='),line('const gearSum='),
  clean(from('const CLS={','}};')),
  line('const CLS_LV='),line('const AC_STEP='),line('const OLD_GH='),
  cut('const SPDICE={',';\n')+';',
  line('const BAL_MR='),line('const mrP='),line('const mrCut='),
  line('const baseAtk='),line('const atkBonus='),line('const aspdUp='),line('const BAL_ASPD='),line('const BAL_RANGE='),
  from('const rangeUp=','};').trimEnd(),
  line('const PROCW='),
  'window.J2=(()=>{const LV2=30;\n'+clean(from('const BR={','}};'))+'\n'+line('const br=')+'\n'+line('const B=')+'\n'+line('const on=')+'\n'+line('const lvOver=')+'\nconst CLC={};\n'+
    from('function cl(base){','return o}')+'\n'+line('const atk=()=>{const b=B()')+'\n'+line('const sp=()=>{const b=B()')+'\nreturn{br,cl,atk,sp}})();const J2=window.J2;',
  line('const CL=()=>')
];
const js=`/* 자동으로 만든 파일. 고치지 마세요: node tools/build_duelstat.mjs (게임 index.html의 능력치 식 그대로) */
'use strict';
module.exports=function(P,INV,opChar){const window={};
const hpSync=()=>{let t=0;for(const v of P.hpA||[])t+=v;return t};
${parts.join('\n')}
${line('const baseHp=')}
${line('const maxHp=')}
${line('function hitChance(')}
return{maxHp,maxMp,defP,atkBonus,spellBonus,wDice,wKind,atkCdP,rangeP,CL,mrP,mrCut,hitChance,enhK,procKind,procChance,SPDICE,BAL_RANGE,ITEMS,gearSum,br:()=>window.J2.br()}};
`.replace(/meleeF\(P,m\)/g,'1.9');
if(process.argv.includes('--check')){let o='';try{o=readFileSync(OUT,'utf8')}catch(e){}if(o!==js){console.error('FAIL duelstat.js가 게임과 다름: node tools/build_duelstat.mjs 를 실행하세요');process.exit(1)}console.log('ok   duelstat.js 게임과 같음')}
else{writeFileSync(OUT,js);console.log('functions/duelstat.js',js.length)}
