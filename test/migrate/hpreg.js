// HP 등록부: 이전 도구가 처음 채운 HP를 확정해 두고, 언제 다시 옮겨도 그 값을 다시 쓴다
// 씨앗은 등록부를 만들 때 한 번만 뽑는 비밀 값(salt)과 계정, 칸, 이름으로 정한다. 내려받은 묶음의 내용, 순서, 날짜는 쓰지 않는다
// 등록부는 저장소와 따로 백업한다. 잃어버리면 새로 만들지 않고 멈춘다: 새로 만들면 HP가 달라지기 때문이다
// 쓰기: node hpreg.js new 등록부.json   (있는 파일은 덮어쓰지 않는다)
const fs=require('fs'),path=require('path'),C=require('crypto');
const sha=o=>C.createHash('sha256').update(JSON.stringify(o)).digest('hex'),J=JSON.stringify;
const make=()=>({v:1,made:new Date().toISOString(),salt:C.randomBytes(32).toString('hex'),rows:[]});
function check(r){if(!r||r.v!==1||!/^[0-9a-f]{64}$/.test(r.salt||'')||!Array.isArray(r.rows))throw new Error('HP 등록부의 모양이 이상함');const S=new Set();for(const x of r.rows){const k=J([x.uid,x.slot,x.nm]);if(S.has(k)||!Array.isArray(x.hpA)||x.hpA.length!==x.lv-1)throw new Error('HP 등록부의 줄이 이상함: '+k);S.add(k)}return r}
function read(file){if(!fs.existsSync(file))throw new Error('HP 등록부가 없음: '+file+' (처음이면 node hpreg.js new 로 만든다. 잃어버렸으면 백업을 되살린다)');const o=JSON.parse(fs.readFileSync(file,'utf8')),{sum,...r}=o;if(sum!==sha(r))throw new Error('HP 등록부가 바뀌었거나 깨짐: 지문이 다름');return check(r)}
// 임시 파일에 다 적고 디스크까지 내린 뒤 이름을 바꾼다. 도중에 꺼지면 앞의 등록부가 그대로 남는다
function write(file,r,{fresh=false}={}){check(r);if(fresh&&fs.existsSync(file))throw new Error('이미 있는 등록부는 덮어쓰지 않음: '+file);const t=file+'.'+process.pid+'.tmp';try{const h=fs.openSync(t,'w');try{/* writeSync 한 번은 저장 공간이 모자라면 앞부분만 적고도 오류를 내지 않는다. 끝까지 적는 함수를 쓰고, 다시 읽어 지문을 확인한 뒤에만 바꿔 넣는다 */fs.writeFileSync(h,J({...r,sum:sha(r)}));fs.fsyncSync(h)}finally{fs.closeSync(h)}read(t);fs.renameSync(t,file)}catch(e){fs.rmSync(t,{force:true});throw e}const d=fs.openSync(path.dirname(path.resolve(file)),'r');try{fs.fsyncSync(d)}finally{fs.closeSync(d)}}
const seed=(r,uid,slot,nm)=>C.createHmac('sha256',r.salt).update(J(['hp',uid,slot,nm])).digest('hex').slice(0,32);
/* 이 캐릭터의 확정 기록. here: 지금 저장의 세 칸. 같은 칸에 없으면, 다른 칸으로 되살린 같은 캐릭터인지 본다(이름이 같은 기록이 하나뿐이고 원래 칸에는 그 이름이 없을 때만) */
function find(r,uid,slot,nm,here){const L=r.rows.filter(x=>x.uid===uid&&x.nm===nm),a=L.find(x=>x.slot===slot);if(a)return a;const b=L.filter(x=>!(here[x.slot]&&here[x.slot].nm===nm));return b.length===1&&here.filter(h=>h&&h.nm===nm).length===1?b[0]:null}
module.exports={make,read,write,seed,find,sha};
if(require.main===module){const[,,op,f]=process.argv;if(op!=='new'||!f){console.error('쓰기: node hpreg.js new 등록부.json');process.exit(2)}write(f,make(),{fresh:true});console.log('새 HP 등록부를 만듦: '+f+' (저장소와 다른 곳에 백업하세요)')}
