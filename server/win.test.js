'use strict';
/* 백업, 되살리기, 접기가 윈도우의 fsync와 ftruncate 규칙(winfs.js)에서도 되는가: 집 PC의 4시간 시험에서 백업이 모두 EPERM으로 실패했다(2026-12-31). 있는 시험을 그 규칙으로 다시 돌린다 */
const{spawn}=require('child_process'),path=require('path');let bad=0;
Promise.all(['trait3.test.js','trait7.test.js','trait4.test.js','trait6.test.js'].map(f=>new Promise(r=>{let o='';const c=spawn(process.execPath,['--no-warnings','-r',path.join(__dirname,'winfs.js'),path.join(__dirname,f)],{stdio:['ignore','pipe','pipe']});c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);c.on('exit',x=>{if(x)bad++;console.log(x?'실패':'통과',f,(o.match(/^실패.*|EPERM.*/gm)||[]).slice(0,3).join(' / ').slice(0,500),(o.match(/\d+\/\d+ 통과/)||[''])[0]);r()})}))).then(()=>{console.log(`${4-bad}/4 통과`);process.exit(bad?1:0)});
