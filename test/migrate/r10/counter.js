// 10차 검수의 반례 넷과 그 이웃: 일부러 틀리게 만들어, 도구가 멈추고 시험이 실패를 말하는지 본다. 어느 운영체제에서나 돈다
// 쓰기: SERVER=... node r10/counter.js     [FENCE=다른 fence.js]
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process'),K=require('../r5/kit'),{T,J}=K,FENCE=require(process.env.FENCE?path.resolve(process.env.FENCE):'../fence.js');
/* ---- 1, 2. 분실 확인. /proc 을 꾸며 낸다. 대상: 장치 08:01(2049), 번호 123, 만든 때 33. 프로그램 424242 하나 */
const E=c=>Object.assign(new Error(c),{code:c}),LINE=(dev,pid=424242,ino=123)=>`1: POSIX  ADVISORY  READ ${pid} ${dev}:${ino} 0 EOF\n`,same={dev:2049n,ino:123n,birthtimeNs:33n},other={dev:2049n,ino:9n,birthtimeNs:1n},NS=4026531836;
function world({dir=()=>['4'],stat=()=>other,locks=LINE('08:01'),ns=NS,all=['424242'],cur={dev:'2049',ino:'123',born:'33'}}){const R={};for(const k of['existsSync','readdirSync','statSync','readFileSync','readlinkSync'])R[k]=fs[k];const val=x=>{if(x instanceof Error)throw x;return x};
 fs.existsSync=p=>p==='/proc/self/fd'||R.existsSync(p);fs.readdirSync=(p,...a)=>p==='/proc'?val(all):/^\/proc\/\d+\/fd$/.test(p)?val(dir()):R.readdirSync(p,...a);fs.statSync=(p,...a)=>/^\/proc\//.test(p)?val(stat(p)):R.statSync(p,...a);fs.readFileSync=(p,...a)=>p==='/proc/locks'?val(locks):R.readFileSync(p,...a);fs.readlinkSync=(p,...a)=>p==='/proc/self/ns/pid'?val(ns instanceof Error?ns:`pid:[${ns}]`):R.readlinkSync(p,...a);
 try{return J(FENCE.users(cur))}catch(e){return e.code==='FENCE_UNSURE'?'멈춤':'다른 오류: '+e.message}finally{Object.assign(fs,R)}}
const HIT='[424242]',NO='[]',two=()=>['4','5'];
for(const[nm,w,want]of[
 ['열어 둔 것이 보임',{stat:()=>same},HIT],
 ['목록은 읽었는데 그 파일 하나만 권한이 없어 못 봄, 잠금 있음 (검수의 반례)',{stat:()=>E('EACCES')},HIT],
 ['파일 여럿 가운데 하나만 못 봄, 잠금 있음',{dir:two,stat:p=>p.endsWith('/5')?E('EPERM'):other},HIT],
 ['권한이 없어 목록을 못 봄, 잠금 있음',{dir:()=>E('EACCES')},HIT],
 ['목록이 읽기 오류 (검수의 반례)',{dir:()=>E('EIO')},'멈춤'],
 ['파일 하나가 읽기 오류. 잠금이 없어도 멈춤',{stat:()=>E('EIO'),locks:''},'멈춤'],
 ['까닭 모를 오류',{dir:()=>E('EMFILE'),locks:''},'멈춤'],
 ['프로그램 목록을 못 읽음',{all:E('EACCES')},'멈춤'],
 ['잠금 목록을 못 읽음',{dir:()=>E('EACCES'),locks:E('EACCES')},'멈춤'],
 ['권한이 없어 못 봄, 잠금은 다른 장치의 같은 번호 (검수의 반례)',{dir:()=>E('EACCES'),locks:LINE('08:02')},NO],
 ['권한이 없어 못 봄, 잠금은 같은 장치의 다른 번호',{dir:()=>E('EACCES'),locks:LINE('08:01',424242,124)},NO],
 ['권한이 없어 못 봄, 잠금 없음',{dir:()=>E('EACCES'),locks:''},NO],
 ['그 사이에 꺼짐',{dir:()=>E('ENOENT'),locks:''},NO],
 ['그 사이에 파일을 닫음',{stat:()=>E('ENOENT'),locks:''},NO],
 ['번호를 물려받은 다른 파일',{stat:()=>({...same,birthtimeNs:44n})},NO],
 ['목록을 읽은 뒤에 나타난 프로그램이 잠금을 쥠',{all:[]},HIT],
 ['누구의 것인지 모르는 잠금(번호 -1)',{all:[],locks:LINE('08:01',-1)},'[-1]'],
 ['큰 장치 번호 (259:300)',{all:[],locks:LINE('103:12c'),cur:{dev:String(259n<<8n|(300n&0xffn)|(300n&~0xffn)<<12n),ino:'123',born:'33'}},HIT],
 ['묶음 디스크(장치 앞 번호 0): 잠금 목록의 장치가 달라도 멈추는 쪽',{all:[],locks:LINE('00:2a'),cur:{dev:'53',ino:'123',born:'33'}},HIT],
 ['상자(컨테이너) 안: 아무것도 안 보여도 없다고 하지 않음',{all:[],locks:'',ns:4026532302},'멈춤'],
 ['상자 안이어도 보이면 말함',{stat:()=>same,ns:4026532302},HIT],
 ['본체인지 알 수 없음',{all:[],locks:'',ns:E('EACCES')},'멈춤']]){const got=world(w);T('분실 확인: '+nm,got===want,`${got}${got===want?'':' (있어야 '+want+')'}`)}
/* ---- 3. 네 경로 시험의 판정. 맞는 기록을 하나씩 틀리게 바꾼다 */
{const src=fs.readFileSync(path.join(__dirname,'../r7/gold.js'),'utf8'),make=lx=>Function('LX','NOLX',src.slice(src.indexOf('const right='),src.indexOf('if(one&&'))+';return judge')(lx,Object.assign(()=>false,{test:x=>/리눅스에서/.test(x)})/* 10차 판의 판정도 돌아가게 */),sold=()=>({금화:900195,무기:0,판매기록:['qa-sale-fresh']}),good=()=>({경로:'fresh',판매전:{금화:900000,무기:1,판매기록:[]},판매후:sold(),파일:sold(),복구직후:sold(),재전송후:sold(),최신:true,재검사:'완전',잃음:'적음',승인:'됨',개방:'됨',기동:'켜짐',추가저장:'됨'}),fail=(o,lx=true)=>make(lx)(o).filter(x=>x[1]===false||x[1]===undefined).length;
 T('네 경로의 판정: 맞는 기록은 모두 통과',fail(good())===0);
 for(const at of['판매후','파일','복구직후','재전송후']){const L={};for(const[nm,f]of[['다른 ID',x=>x.판매기록=['wrong-id']],['같은 ID 두 건',x=>x.판매기록.push('qa-sale-fresh')],['다른 ID가 더 있음',x=>x.판매기록.push('wrong-id')],['없음',x=>x.판매기록=[]],['ID가 비어 있음',x=>x.판매기록=[undefined]],['금화가 다름',x=>x.금화=900000],['무기가 돌아옴',x=>x.무기=1]]){const o=good();f(o[at]);L[nm]=fail(o)}const o=good();delete o[at];L['기록 자체가 없음']=fail(o);T(`네 경로의 판정: ${at} 을(를) 틀리게 바꾸면 모두 실패로 잡음`,Object.values(L).every(n=>n>0),L)}
 {const o=good();o.판매전.판매기록=['qa-sale-fresh'];T('네 경로의 판정: 팔기 전에 이미 판매 기록이 있으면 실패로 잡음',fail(o)>0)}
 {const o=good();Object.assign(o,{잃음:'읽기 오류 (리눅스에서 해 주세요)',잃음코드:'EIO',개방:'거절',기동:'미도달',추가저장:'미도달',몰래:{개방:'거절',기동:'거절',저장:'거절'}});const a=fail(o,false);o.잃음코드='FENCE_LINUX_ONLY';T('네 경로의 판정: 말이 비슷한 다른 오류는 "거절이 맞음"으로 치지 않음',a>0&&fail(o,false)===0,[a,fail(o,false)])}}
/* ---- 4. 미확인으로 적는 자리. 진짜 거절만 미확인이고 다른 오류는 던져서 실패가 되어야 한다 */
{const kid=body=>{const r=spawnSync(process.execPath,['--no-warnings','-e',`Object.defineProperty(process,'platform',{value:'win32'});const K=require(${J(path.join(__dirname,'../r5/kit.js'))}),e=(m,c)=>Object.assign(new Error(m),c?{code:c}:{});(async()=>{${body};K.done()})().catch(e=>{console.log('던짐',e.message);process.exit(1)})`],{env:{...process.env,OUT:'',NODE_OPTIONS:''},encoding:'utf8'});return[r.status,r.stdout.trim()]};
 for(const[nm,b,st,re]of[['진짜 거절',"K.part('x',()=>{throw e('이 운영체제에서는','FENCE_LINUX_ONLY')})",0,/미확인 1/],['진짜 거절, 늦게 던짐',"await K.part('x',async()=>{throw e('이 운영체제에서는','FENCE_LINUX_ONLY')})",0,/미확인 1/],['일반 오류',"K.part('x',()=>{throw e('인위적 I/O 실패')})",1,/던짐/],['일반 오류인데 말에 "리눅스에서"가 있음 (검수의 반례)',"K.part('x',()=>{throw e('인위적 I/O 실패 (리눅스에서 복구 중)')})",1,/던짐/],['코드가 다른 오류, 늦게 던짐',"await K.part('x',async()=>{throw e('리눅스에서 해 주세요','EIO')})",1,/던짐/],['오류가 아닌 것을 던짐',"K.part('x',()=>{throw null})",1,/./]]){const r=kid(b);T(`미확인으로 적는 자리: ${nm}`,r[0]===st&&(st?!/미확인/.test(r[1]):re.test(r[1])),r)}}
K.done();
