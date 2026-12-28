// 정상 놀이를 잘못 막지 않는가: 자동 시험이 실제 게임 코드로 1레벨부터 몇 시간씩 사냥하며 1분마다 남긴 저장을 서버 검사(functions/savegate.js)에 차례로 넣는다
// 쓰기: node gateplay.js 결과파일...   저장 간격을 1분, 10분, 1시간(끊긴 채 사냥)으로 바꿔 가며 본다. 하나라도 거절되면 종료 코드 1
const fs=require('fs'),G=require('../../functions/savegate');let bad=0,n=0;
for(const f of process.argv.slice(2))for(const l of fs.readFileSync(f,'utf8').split('\n')){if(l[0]!='{')continue;const o=JSON.parse(l);if(!o.SN){console.log('실패',f,o.err);bad++;continue}
 for(const every of[1,10,60]){let reg=null,b=null,no=0,c=0,peak={xp:0,au:0,it:0,en:0};const T0=1.8e12;for(let i=0;i<o.SN.length;i+=every){const[t,raw]=o.SN[i],j=G.judge(b,raw,reg,T0+t*1000,{pack:1,since:T0});c++;if(!j.ok){no++;if(no<4)console.log('  거절',every+'분',(t/3600).toFixed(2)+'시간',j.why.join());b=raw;continue}reg=j.reg;b=raw;const r=Object.values(reg.c)[0]}n+=c;bad+=no;const e=JSON.parse(b).slots[0];console.log(no?'실패':'통과',o.j.w,`${every}분마다 저장 ${c}번, ${(o.SN[o.SN.length-1][0]/3600).toFixed(1)}시간, 끝 레벨 ${e.lv}: 잘못 막은 것 ${no}`)}}
console.log(bad?'실패 '+bad:'모두 통과',n);process.exit(bad?1:0);
