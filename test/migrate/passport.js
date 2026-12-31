// 이전 증명서: 새 저장 파일 안에 어느 원본 묶음, 어느 HP 등록부, 어느 빌드와 성장표로 만들었는지 적어 둔다
// 복귀할 때 네 가지가 모두 맞는지 먼저 보고, 하나라도 다르면 어떤 계정에도 쓰지 않는다. 옮긴 직후의 모습도 함께 두어 무엇이 바뀌었는지 이 파일만으로 안다
const fs=require('fs'),path=require('path'),C=require('crypto'),{sha}=require('./safe'),MS=require('./mastery'),J=JSON.stringify,/* 기준 게임: 이전할 때 유저들이 쓰는 빌드의 파일이 있는 폴더. 주지 않으면 이 저장소의 것 */GAME=()=>path.resolve(process.env.GAME||path.join(__dirname,'../..'));
/* 숙련 2판의 네 가지. 없던 때의 묶음은 빈 것으로 읽는다 */const v2=B=>({chars:B.chars||[],runs:B.runs||[],jobs:B.jobs||[],regs:B.regs||[]});
const box=B=>Array.isArray(B)?{saves:B,growth:[],mastery:[],masteryOld:[],...v2({})}:{saves:B.saves,growth:B.growth||[],mastery:B.mastery||[],masteryOld:B.masteryOld||[],...v2(B)};
const print=B=>sha(MS.J(box(B)));
/* 저장본 한 건의 표시: 아이디, 글자, 저장 시각, 문서가 마지막으로 바뀐 시각, 되돌린 표시(rv), 운영자가 고친 표시(gm), 저장 모양의 판 번호(b) */
const mark=s=>[s.id??null,sha(String(s.data)),s.t??null,s.ut??null,s.rv?1:0,s.gm?1:0,s.b??null];
const build=()=>String(process.env.BUILD||fs.readFileSync(GAME()+'/version.txt','utf8')).trim();
/* 값의 뜻을 정하는 표들의 지문 */
const kinds=I=>Object.keys(I).sort().map(k=>[k,I[k].slot,I[k].cls??null,I[k].cls2??null,I[k].hands??null]);
const tables=()=>{const SV=path.resolve(process.env.SERVER||path.join(__dirname,'../../server')),{xpNeed}=require('./prod/functions/check');return{빌드:build(),'서버 성장표':sha(require(SV+'/gen/char.js').XPN).slice(0,16),'기존 성장표':sha(Array.from({length:49},(_,i)=>xpNeed(i+1))).slice(0,16),'HP 성장':require('./hpfill').RULE,아이템:sha(MS.J(require(GAME()+'/functions/duelstat')({hpA:[]},{eq:{}},()=>false).ITEMS)).slice(0,16),/* 옮길 때 무엇을 받아들일지는 서버의 목록이 정한다. 이름, 자리, 직업, 손만 본다. 피해량 같은 능력치는 저장본에 없어 옮기는 데에 쓰이지 않는다 */'서버 물건 이름과 자리':sha(MS.J(kinds(require(path.join(SV,'../functions/duelstat'))({hpA:[]},{eq:{}},()=>false).ITEMS))).slice(0,16)}};
function stamp(db,B,reg,P){const o={v:1,id:C.randomBytes(8).toString('hex'),made:new Date().toISOString(),src:{print:print(B),n:box(B).saves.length},reg:{id:reg.id,rev:reg.rev},tables:tables()};db.exec('CREATE TABLE src(uid TEXT PRIMARY KEY,mark TEXT);CREATE TABLE origin(uid TEXT,slot INTEGER,data TEXT,PRIMARY KEY(uid,slot));CREATE TABLE apart(uid TEXT,slot INTEGER,place TEXT,k TEXT)');
 const a=db.prepare('INSERT INTO src VALUES(?,?)'),b=db.prepare('INSERT INTO origin VALUES(?,?,?)'),c=db.prepare('INSERT INTO apart VALUES(?,?,?,?)');for(const s of box(B).saves)a.run(s.uid,J(mark(s)));for(const m of P.move)b.run(m.uid,m.slot,J(m.data));for(const x of P.apart)c.run(x.uid,x.slot,x.where,J(x.k));
 db.prepare("INSERT INTO meta VALUES('job',?)").run(J({...o,sum:sha(o)}));return o}
function read(db){const r=db.prepare("SELECT v FROM meta WHERE k='job'").get();if(!r)return null;const{sum,...o}=JSON.parse(String(r.v));if(sum!==sha(o))throw new Error('저장 파일의 이전 증명서가 바뀌었거나 깨짐');return o}
/* 이 저장 파일이 이 원본, 이 등록부, 이 빌드로 만든 것인가. 어긋난 것의 목록 */
function against(db,B,reg){const o=read(db);if(!o)return['저장 파일에 이전 증명서가 없음: 어느 원본으로 만든 것인지 알 수 없음'];const no=[],X=box(B);if(o.src.print!==print(B)){no.push('원본 묶음의 지문이 다름');const M=new Map(db.prepare('SELECT uid,mark FROM src').all().map(r=>[r.uid,r.mark]));let miss=0,more=0,df=0;for(const s of X.saves){const m=M.get(s.uid);if(m===undefined)more++;else if(m!==J(mark(s)))df++;M.delete(s.uid)}miss=M.size;no.push(`저장본 ${X.saves.length}건 가운데 내용이나 표시가 다른 것 ${df}건, 이전할 때 없던 것 ${more}건, 빠진 것 ${miss}건`)}
 if(reg.id!==o.reg.id)no.push('HP 등록부가 다른 것임');else if(reg.rev<o.reg.rev)no.push(`HP 등록부가 이전할 때보다 옛 판임: ${o.reg.rev} → ${reg.rev}`);const t=tables();for(const k in t)if(t[k]!==o.tables[k])no.push(`${k}이(가) 이전할 때와 다름: ${o.tables[k]} → ${t[k]}`);return no}
module.exports={print,mark,box,tables,stamp,read,against};
