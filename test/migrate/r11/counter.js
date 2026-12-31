// 11차 검수의 반례와 그 이웃: 열린 파일 목록과 잠금 목록이 서로 다른 말을 하거나, 잠금 목록을 읽을 수 없을 때. /proc 을 꾸며 내므로 어느 운영체제에서나 돈다
// 쓰기: SERVER=... node r11/counter.js     [FENCE=다른 fence.js]
const fs=require('fs'),path=require('path'),K=require('../r5/kit'),{T,J}=K,FENCE=require(process.env.FENCE?path.resolve(process.env.FENCE):'../fence.js');
const E=c=>Object.assign(new Error(c),{code:c}),P=424242,LINE=(dev,pid=P,ino=123)=>`1: POSIX  ADVISORY  READ ${pid} ${dev}:${ino} 0 EOF\n`,mine={dev:2049n,ino:123n,birthtimeNs:33n},heir={...mine,birthtimeNs:44n},other={dev:2049n,ino:9n,birthtimeNs:1n};
/* 한 번 훑을 때마다 n이 하나씩 는다. 값 대신 함수를 주면 n번째에 볼 것을 돌려준다 */
function world(w){const o={dir:['4'],stat:other,locks:LINE('08:01'),all:[String(P)],cur:{dev:'2049',ino:'123',born:'33'},...w},R={};let n=0;for(const k of['existsSync','readdirSync','statSync','readFileSync','readlinkSync'])R[k]=fs[k];const val=(x,...a)=>{if(typeof x==='function')x=x(n,...a);if(x instanceof Error)throw x;return x};
 fs.existsSync=p=>p==='/proc/self/fd'||R.existsSync(p);fs.readdirSync=(p,...a)=>{if(p==='/proc'){n++;return val(o.all)}return/^\/proc\/\d+\/fd$/.test(p)?val(o.dir):R.readdirSync(p,...a)};fs.statSync=(p,...a)=>/^\/proc\//.test(p)?val(o.stat):R.statSync(p,...a);fs.readFileSync=(p,...a)=>p==='/proc/locks'?val(o.locks):R.readFileSync(p,...a);fs.readlinkSync=(p,...a)=>p==='/proc/self/ns/pid'?'pid:[4026531836]':R.readlinkSync(p,...a);
 try{const r=FENCE.users(o.cur);return{답:J([...r]),까닭:(r.why||[]).join(' / '),훑음:n}}catch(e){return{답:e.code==='FENCE_UNSURE'?'멈춤':'다른 오류: '+e.message,까닭:e.message,훑음:n}}finally{Object.assign(fs,R)}}
const HIT=`[${P}]`,NO='[]',ZERO={cur:{dev:'53',ino:'123',born:'33'}},reuse={stat:heir};
for(const[nm,w,want,why]of[
 ['열린 파일 목록이 비었는데 잠금은 있음 (검수의 반례)',{dir:[]},'멈춤',/424242.*08:01.*08:01.*123/],
 ['열린 파일 목록이 없다고 하는데(ENOENT) 잠금은 있음 (검수의 반례)',{dir:E('ENOENT')},'멈춤',/어긋남/],
 ['프로그램이 없다고 하는데(ESRCH) 잠금은 있음 (검수의 반례)',{dir:E('ESRCH')},'멈춤',/어긋남/],
 ['다른 파일만 열려 있는데 잠금은 있음',{},'멈춤',/어긋남/],
 ['파일 하나를 보려는 사이에 닫혔다는데 잠금은 있음',{stat:E('ENOENT')},'멈춤',/어긋남/],
 ['처음에만 어긋나고, 다시 보니 잠금도 없음: 풀림',{dir:[],locks:n=>n<3?LINE('08:01'):''},NO],
 ['처음에는 비었다가, 다시 보니 그 파일을 열고 있음: 찾음',{dir:n=>n<3?[]:['4'],stat:mine},HIT,/열고 있음/],
 ['첫 번째는 아무것도 없는데, 한 번 더 보니 열고 있음: 찾음',{dir:n=>n<2?[]:['4'],stat:mine,locks:n=>n<2?'':LINE('08:01')},HIT],
 ['어긋났다 풀렸다를 되풀이: 멈춤',{dir:[],locks:n=>n%2?LINE('08:01'):''},'멈춤'],
 ['번호를 물려받은 다른 파일의 잠금: 설명이 되므로 복구가 됨',{...reuse},NO],
 ['번호를 물려받은 파일을 연 프로그램과, 비었다고 나오는 다른 프로그램의 잠금: 멈춤',{...reuse,locks:LINE('08:01')+LINE('08:01',7),all:[String(P),'7'],dir:()=>['4'],stat:(()=>{let k=0;return()=>k++%2?other:heir})()},'멈춤',/프로그램 7이/],
 ['상관없는 파일의 잠금뿐: 없음',{dir:[],locks:LINE('08:01',P,124)+LINE('08:02')},NO],
 ['줄 가운데서 잘림',{locks:LINE('08:01',P,9)+'2: POSIX  ADVISORY  READ 77 08:0'},'멈춤',/읽을 수 없는 줄/],
 ['끝 숫자에서 잘려 꼴은 맞지만 줄바꿈이 없음',{locks:LINE('08:01',P,9)+'2: POSIX  ADVISORY  READ 77 08:02:9 1073741826 10'},'멈춤',/읽을 수 없는 줄/],
 ['모르는 꼴의 줄',{locks:'무엇인지 모를 줄\n'},'멈춤',/모르는 꼴/],
 ['처음에만 잘렸고 다시 읽으니 온전함',{locks:n=>n<2?'1: POSIX  ADV':''},NO],
 ['잘린 목록이어도 열고 있는 것이 보이면 그것을 말함',{stat:mine,locks:'1: POS'},HIT],
 ['커널이 적는 다른 꼴들은 읽을 수 있음 (기다리는 잠금, 빌린 잠금, 번호 없는 파일)',{locks:'1: POSIX  ADVISORY  WRITE 77 08:02:9 0 EOF\n1: -> POSIX  ADVISORY  WRITE 78 08:02:9 0 0\n2: LEASE  ACTIVE    READ 79 08:02:8 0 EOF\n3: FLOCK  ADVISORY  WRITE -1 08:02:7 0 EOF\n4: OFDLCK ADVISORY  READ -1 103:12c:7 128 128\n5: POSIX  *NOINODE* READ 80 <none>:0 0 EOF\n6: DELEG  BREAKING  READ 81 08:02:6 0 EOF\n'},NO],
 ['기다리는 잠금의 주인도 놓치지 않음',{dir:[],locks:'1: POSIX  ADVISORY  WRITE 77 08:02:9 0 EOF\n1: -> POSIX  ADVISORY  WRITE '+P+' 08:01:123 0 0\n'},'멈춤',/424242/],
 ['장치 앞 번호 0, 뒤 번호가 다름, 볼 권한이 없음: 찾았다고 하고 까닭과 두 장치를 적음',{...ZERO,dir:E('EACCES'),locks:LINE('00:2a')},HIT,/00:2a.*00:35.*앞 번호가 0/],
 ['장치 앞 번호 0, 뒤 번호가 다름, 볼 수 있는데 열려 있지 않음: 멈추고 까닭과 두 장치를 적음',{...ZERO,dir:[],locks:LINE('00:2a')},'멈춤',/00:2a.*00:35.*앞 번호가 0/],
 ['장치 앞 번호 0, 같은 번호의 다른 파일을 열고 있는 것이 보임: 없음',{...ZERO,stat:{dev:42n,ino:123n,birthtimeNs:1n},locks:LINE('00:2a')},NO],
 ['프로그램 목록에서 숨겨진 프로그램이 잠금을 쥠: 찾음',{all:[]},HIT,/목록에는 없는데/]]){
 const g=world(w),ok=g.답===want&&(!why||why.test(g.까닭));T('두 목록: '+nm,ok,J(g).slice(0,420)+(ok?'':' (있어야 '+want+' '+(why||'')+')'))}
K.done();
