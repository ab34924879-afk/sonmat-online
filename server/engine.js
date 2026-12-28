'use strict';
/* 전투 공간 엔진(world/space.js)을 유저 한 명마다 하나씩 띄운다. 게임이 쓰는 파일을 그대로 읽으므로 엔진을 고치면 서버도 같이 바뀐다 */
const fs=require('fs'),path=require('path'),W=path.join(__dirname,'../world/');
/* 유저마다 엔진이 하나라서 같은 알림이 되풀이된다: 한 번만 */const told=new Set(),say=Object.assign({},console,{warn(...a){const k=a.join(' ');if(!told.has(k)){told.add(k);console.warn(...a)}}});
const make=new Function('window','location','console',fs.readFileSync(W+'spacemeta.js','utf8')+'\n;'+fs.readFileSync(W+'space.js','utf8')+'\n;return window.SPACE');
const k5=new Function('window','DUEL',fs.readFileSync(W+'knight5.js','utf8')+'\n;return window.KN5');
module.exports=()=>make({CROWD:{on:false,width:()=>30}},{search:'?space=e12'},say);
/* 기사 보완도 게임 파일 그대로. 세 번째 타격을 세는 수가 있어서 유저마다 하나 */
module.exports.knight5=()=>k5({});
