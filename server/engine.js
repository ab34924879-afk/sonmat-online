'use strict';
/* 전투 공간 엔진(world/space.js)을 유저 한 명마다 하나씩 띄운다. 게임이 쓰는 파일을 그대로 읽으므로 엔진을 고치면 서버도 같이 바뀐다 */
const fs=require('fs'),path=require('path'),W=path.join(__dirname,'../world/');
const make=new Function('window','location',fs.readFileSync(W+'spacemeta.js','utf8')+'\n;'+fs.readFileSync(W+'space.js','utf8')+'\n;return window.SPACE');
module.exports=()=>make({CROWD:{on:false,width:()=>30}},{search:'?space=e12'});
