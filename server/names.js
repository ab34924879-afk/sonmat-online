'use strict';
/* 새 캐릭터의 이름 규칙 (2026-12-25 사용자 승인, 세계지도 4차 검수 5번). 이미 있는 캐릭터와 운영자 계정의 이름에는 쓰지 않는다: 새로 만들 때만 본다.
   글자와 길이, 나쁜 말은 게임의 규칙(gen/char.js) 그대로다: 한글과 영문, 숫자만. 공백과 보이지 않는 글자는 지워 주지 않고 거절한다 */
const T=require('./gen/char');
/* 들어 있으면 안 되는 것 (한글은 사이에 낀 숫자와 영문을 빼고도 본다), 숫자를 빼고 남은 것이 꼭 이것이면 안 되는 것 */
const PART=['운영자','운영진','운영팀','운영인','관리자','관리팀','관리인','개발자','개발팀','고객센터','고객지원','손맛온라인','게임마스터'],LAT=['admin','operator','moderator','gamemaster','sonmat','official'],ONLY=['운영','관리','영자','공지','공식','시스템','서버','지엠','gm','staff','system','support','mod'];
const LOOK={0:'o',1:'i',3:'e',4:'a',5:'s',7:'t',l:'i'},fold=s=>s.replace(/[013457l]/g,c=>LOOK[c]);
const fake=nm=>{const n=nm.toLowerCase(),h=n.replace(/[^가-힣]/g,''),e=n.replace(/[^0-9a-z]/g,''),b=n.replace(/[0-9]/g,'');return PART.some(w=>h.includes(w))||LAT.some(w=>fold(e).includes(fold(w))||e.replace(/[0-9]/g,'').includes(w))||ONLY.includes(b)||/^(gm|지엠)(?=[가-힣0-9])|[가-힣0-9](gm|지엠)$/.test(n)};
/* 같은 이름인지 견줄 때 쓰는 모양: 유니코드 정규화, 영문은 소문자. 화면에서 거의 같아 보이는 I, l, 1과 O, 0은 같은 글자로 친다 */
const key=nm=>String(nm).normalize('NFKC').toLowerCase().replace(/[i1]/g,'l').replace(/o/g,'0');
/* {nm} 또는 {why} */
module.exports=function check(v0){const v=typeof v0==='string'?v0.slice(0,60).normalize('NFKC'):'',nm=T.cleanName(v);
  if(nm!==v||(nm.match(/[가-힣]/g)||[]).length*2+(nm.match(/[^가-힣]/g)||[]).length<2||/[ㄱ-ㅎㅏ-ㅣ]/.test(nm))return{why:'이 이름은 쓸 수 없어요'};
  if(T.badName(nm))return{why:'욕설이나 나쁜 말이 들어간 이름은 쓸 수 없어요'};if(fake(nm))return{why:'운영자로 보일 수 있는 이름은 쓸 수 없어요'};return{nm}};
module.exports.key=key;
