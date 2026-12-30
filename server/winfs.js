'use strict';
/* 시험용: Linux에서 윈도우의 fsync 규칙을 흉내 낸다. 읽기로만 연 파일과 폴더의 fsync는 EPERM. 쓰기: node -r ./winfs.js trait7.test.js (win.test.js가 부른다). 진짜 윈도우를 대신하지는 못한다 */
const fs=require('fs');if(process.platform==='linux'){for(const k of['fsyncSync','fdatasyncSync']){const real=fs[k];fs[k]=fd=>{const m=/flags:\s*(\d+)/.exec(fs.readFileSync('/proc/self/fdinfo/'+fd,'utf8'));if((parseInt(m[1],8)&3)===0)throw Object.assign(new Error('EPERM: operation not permitted, fsync'),{code:'EPERM',errno:-4048,syscall:'fsync'});return real(fd)}}Object.defineProperty(process,'platform',{value:'win32'})}
