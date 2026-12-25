'use strict';
/* 시험 계정 만들기: 서버를 돌리는 컴퓨터에서만. 비밀번호는 화면이나 명령 기록에 남지 않게 표준 입력으로 받는다.
   쓰기: printf '비밀번호' | node server/account.js 파일.db 계정이름      캐릭터는 처음 들어올 때 게임에서 만든다 */
const[,,file,id]=process.argv;if(!file||!id){console.error("쓰기: printf '비밀번호' | node server/account.js 파일.db 계정이름");process.exit(2)}
const st=new(require('./store'))(file),{Auth}=require('./auth');try{console.log('만들었습니다:',new Auth(st).create(id,require('node:fs').readFileSync(0,'utf8').replace(/\r?\n$/,'')))}catch(e){console.error(e.message);process.exitCode=1}finally{st.close()}
