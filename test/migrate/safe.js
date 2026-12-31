// 등록부와 명부처럼 잃으면 안 되는 작은 파일을 여러 작업이 함께 써도 안전하게 읽고 쓴다
// lock: 한 번에 한 작업만. 강제로 꺼진 작업의 잠금은 운영체제가 바로 풀어 주므로 남은 잠금 파일을 지울 일이 없다
// get/put: 지문이 있는 JSON. 임시 파일에 끝까지 적고, 다시 읽어 확인하고, 디스크까지 내린 뒤에만 이름을 바꾼다
const fs=require('fs'),path=require('path'),C=require('crypto'),J=JSON.stringify,mine=new Set();
const sha=o=>C.createHash('sha256').update(typeof o==='string'?o:J(o)).digest('hex');
const real=f=>{const p=path.resolve(f);try{return fs.realpathSync(p)}catch(e){try{return path.join(fs.realpathSync(path.dirname(p)),path.basename(p))}catch(x){return p}}};
/* 윈도우는 읽기로만 연 파일과 폴더의 fsync를 거절한다: 파일은 쓰기로 열어 내리고, 폴더는 내릴 방법이 없어 건너뛴다 (게임 서버의 flush.js와 같다). 윈도우에서는 시험만 한다: 복구 절차는 리눅스 전용 */
const flush=f=>{const win=process.platform==='win32';if(win&&fs.statSync(f).isDirectory())return;const d=fs.openSync(f,win?'r+':'r');try{fs.fsyncSync(d)}finally{fs.closeSync(d)}};
function lock(file,fn,wait=30000){const f=real(file)+'.lock';if(mine.has(f))return fn();const d=new(require('node:sqlite').DatabaseSync)(f);try{/* 되돌림 기록을 기억 장치에 둔다. 이 파일에는 아무것도 쓰지 않는데, 디스크에 두면 자리가 없을 때 잠그지도 못한다 */d.exec(`PRAGMA busy_timeout=${wait}`);try{d.exec('PRAGMA journal_mode=MEMORY;BEGIN EXCLUSIVE')}catch(e){throw new Error((e.errcode&255)===5?'다른 작업이 쓰는 중: '+file:`잠그지 못함: ${file} (${e.message}). 아무것도 바꾸지 않음`,{cause:e})}mine.add(f);try{return fn()}finally{mine.delete(f);d.exec('ROLLBACK')}}finally{d.close()}}
function get(file,what){const o=JSON.parse(fs.readFileSync(file,'utf8')),{sum,...r}=o;if(sum!==sha(r))throw new Error(what+'가 바뀌었거나 깨짐: 지문이 다름');return r}
function put(file,r,what){const t=file+'.'+process.pid+'.tmp';try{const h=fs.openSync(t,'w');try{/* writeSync 한 번은 저장 공간이 모자라면 앞부분만 적고도 오류를 내지 않는다 */fs.writeFileSync(h,J({...r,sum:sha(r)}));fs.fsyncSync(h)}finally{fs.closeSync(h)}get(t,what);fs.renameSync(t,file)}catch(e){fs.rmSync(t,{force:true});throw e}flush(path.dirname(path.resolve(file)))}
module.exports={sha,real,flush,lock,get,put};
