const a=require('assert'),{table,play,pick}=require('./next.cjs');
const B='| 번호 | 할 일 | 컴퓨터 | 방 | 폰 | 먼저 끝날 것 | 바탕 |\n|---|---|---|---|---|---|---|\n| 2 | 가 | 노트북 | x | A165, S21+ | - | `a` |\n| 2-2 | 나 | PC | y | Flip4 | - | `a` |\n| 4 | 다 | 노트북 | x | A165와 S21+ | 2 | `b` |\n| 6 | 라 | PC | z | 없음 | - | `c` |';
const R=table(B),L=t=>[{at:'',text:t}],ids=(t,h)=>{const s=play(R,L(t));return pick(R,s,h).filter(r=>!r.wait.length).map(r=>r.id).join()};
a.equal(R.length,4);a.equal(ids('','노트북'),'2');a.equal(ids('','PC'),'2-2,6');
a.equal(ids('시작 2 · 노트북 · 18:22 · A165, S21+ 순차 단독 · Flip4 제외.','PC'),'2-2,6');
a.equal(ids('시작 2번 · 노트북 · A165','노트북'),'');a.equal(ids('시작 2 · 노트북 · A165\n끝 2 · 불합격\n막힘 2 · 까닭','노트북'),'4');
a.equal(ids('끝 A165 플레이 검수 · 보류','노트북'),'2');a.equal(ids('끝 2 · 합격\n시작 9 · 방 · A165','노트북'),'');a.equal(ids('끝 2 · 합격\n시작 9 · 방 · A165\n반납 A165','노트북'),'4');
a.equal(play(R,L('시작 2 · 갑 · A165\n시작 2 · 을 · A165')).warn.length,1);a.equal(play(R,L('시작 2 · 갑 · A165\n시작 6 · 을 · A165')).warn.length,1);a.equal(play(R,L('시작 2 · 갑 · A165\n이어받음 2 · 을 · A165')).warn.length,0);
a.equal(play(R,L('끝 6번 · 보류 (산술)')).S.get('6').state,'보류');console.log('모두 통과');
