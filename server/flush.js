'use strict';
/* 파일이나 폴더에 적은 것을 디스크까지 내린다.
   윈도우는 읽기로만 연 파일과 폴더의 fsync를 EPERM으로 거절한다. 파일은 쓰기로도 열어 내리고, 폴더는 내릴 방법이 없으므로 건너뛴다
   (이름이 바뀐 것은 NTFS의 기록이 맡는다. 전원이 끊긴 순간의 이름까지는 장담하지 못한다). 파일을 내리지 못하면 어디서나 오류로 알린다 */
const fs=require('fs');
module.exports=f=>{const win=process.platform==='win32';if(win&&fs.statSync(f).isDirectory())return;const h=fs.openSync(f,win?'r+':'r');try{fs.fsyncSync(h)}finally{fs.closeSync(h)}};
