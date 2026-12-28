// 무기 숙련 문서(mastery/{uid})를 캐릭터와 함께 옮긴다. 문서는 글자 하나 바꾸지 않고 통째로 옮기고, 캐릭터에는 고유 ID만 적어 잇는다
// 잇지 못한 기록도 버리지 않는다: 문서는 새 저장소에 그대로 있고, 까닭을 목록에 남긴다
const canon=v=>v&&typeof v==='object'?Array.isArray(v)?v.map(canon):Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v,J=v=>JSON.stringify(canon(v));
const cnt=k=>Array.isArray(k)&&k.length===5&&k.every(n=>Number.isSafeInteger(n)&&n>=0),idOk=v=>typeof v==='string'&&/^[0-9a-f]{16}$/.test(v);
// 기록의 주인이 맞나: functions/mastery.js 의 same 과 같다
const same=(r,c)=>r.nm===c.nm&&!(c.lv===1&&r.lv>=2);
// heroes: 칸 → {nm,lv,moved}. 돌려주는 것: 이을 것 [[칸,ID]], 확인할 것 [{slot,id,why}]
// box: 이 계정의 별도 보관 문서들
function link(doc,heroes,seen,box=[]){const L=[],odd=[],no=(slot,r,why)=>odd.push({slot,id:r&&r.id||'',nm:r&&r.nm,why});if(!doc||typeof doc!=='object'||!doc.s||typeof doc.s!=='object')return{L,odd:[{slot:null,id:'',why:'읽을 수 없는 숙련 문서'}]};
 for(const slot of Object.keys(doc.s)){const r=doc.s[slot],h=heroes[slot];if(!['0','1','2'].includes(slot)||!r||!cnt(r.k)||!idOk(r.id)){no(slot,r,'기록이 깨짐');continue}if(seen.has(r.id)){no(slot,r,'같은 고유 ID가 둘');continue}seen.add(r.id);if(!h)no(slot,r,'이 칸에 캐릭터가 없음');else if(!same(r,h))no(slot,r,'이 칸의 캐릭터가 다른 캐릭터임');else if(!h.moved)no(slot,r,'캐릭터를 옮기지 않아 함께 보류');else L.push([+slot,r.id])}
 for(const r of Array.isArray(doc.old)?doc.old:[]){if(!r||!cnt(r.k)||!idOk(r.id))no(null,r,'지운 캐릭터의 기록이 깨짐');else if(seen.has(r.id))no(null,r,'같은 고유 ID가 둘');else seen.add(r.id)}
 for(const b of box){const r=b.doc;if(!r||!cnt(r.k)||!idOk(r.id)||r.id!==b.id)no(null,r||{id:b.id},'별도 보관 기록이 깨짐');else if(seen.has(r.id))no(null,r,'같은 고유 ID가 둘');else seen.add(r.id)}if((doc.ar||0)!==box.length)no(null,null,`별도 보관 수가 다름: 적힌 것 ${doc.ar||0}, 있는 것 ${box.length}`);return{L,odd}}
/* ---- 2판: 캐릭터 고유 번호 cn(32자리)이 저장 칸에 있고, 기록은 mastery/{계정}/chars/{cn} 에 있다. 이름, 칸, 레벨로 짐작해서 잇지 않는다 ---- */
const CN=/^[0-9a-f]{32}$/,cnOf=s=>s&&typeof s.cn==='string'&&CN.test(s.cn)?s.cn:'',alive=r=>!((r.gone||0)>(r.back||0)),good=(cn,r)=>CN.test(cn)&&r&&typeof r==='object'&&r.v===2&&cnt(r.k)&&typeof r.nm==='string';
/* 같은 번호가 한 계정의 두 칸에 있으면 기록이 가리키는 원래 칸 하나만 인정한다 (functions/mastery.js 의 dup 과 같다). 기록이 없어 알 수 없으면 어느 쪽도 고르지 않는다. 돌려주는 것: 인정하지 않는 칸들 */
function twins(S,docs){const at={},no=new Set();(S||[]).forEach((s,i)=>{const c=cnOf(s);if(c)(at[c]=at[c]||[]).push(i)});for(const c in at)if(at[c].length>1){const r=(docs.find(x=>x.cn===c)||{}).doc,own=good(c,r)&&at[c].includes(r.slot)&&S[r.slot].nm===r.nm?r.slot:-1;for(const i of at[c])if(i!==own)no.add(i)}return no}
/* heroes: 계정 → 칸 → {nm,cn,moved}. 돌려주는 것: n 이은 캐릭터 수, odd 사람이 볼 것. 모든 문서는 이것과 관계없이 글자 그대로 옮긴다 */
function link2({chars,runs,jobs},heroes){const odd=[],L=[],has=new Set();for(const{uid,cn,doc:r}of chars){has.add(uid+'/'+cn);const no=(slot,why)=>odd.push({uid,slot,id:cn,nm:r&&r.nm,why});if(!good(cn,r)){no(null,'기록이 깨짐');continue}const H=heroes.get(uid)||{},at=Object.keys(H).filter(k=>H[k].cn===cn),k=at.length>1?at.find(k=>+k===r.slot)??at[0]:at[0];if(k===undefined){if(alive(r))no(null,'이 번호의 캐릭터가 저장에 없음 (삭제 소식이 아직 적히지 않음)');continue}if(H[k].nm!==r.nm)no(+k,'같은 번호인데 이름이 다른 캐릭터임');else if(!H[k].moved)no(+k,'캐릭터를 옮기지 않아 함께 보류');else L.push([uid,+k,cn])}
 for(const x of runs)if(!has.has(x.uid+'/'+x.cn))odd.push({uid:x.uid,slot:null,id:x.cn,why:'접속 기록만 있고 숙련 문서가 없음: '+x.sid});for(const j of jobs)odd.push({uid:j.doc&&j.doc.uid||'',slot:null,id:j.uid,why:'아직 처리하지 못한 삭제나 복구 소식이 있음: 이전하기 전에 끝내야 함'});return{L,odd}}
const T2={mastery_chars:['chars',x=>[x.uid,x.cn]],mastery_runs:['runs',x=>[x.uid,x.cn+'/'+x.sid]],mastery_jobs:['jobs',x=>[x.uid,'']],save_regs:['regs',x=>[x.uid,'']]};
const make2=(db,X)=>{for(const t in T2){db.exec(`CREATE TABLE IF NOT EXISTS ${t}(uid TEXT,id TEXT,data TEXT,PRIMARY KEY(uid,id))`);const q=db.prepare(`INSERT INTO ${t} VALUES(?,?,?)`);for(const x of X[T2[t][0]])q.run(...T2[t][1](x),JSON.stringify(x.doc))}};
/* 저장 파일의 것이 원본과 글자까지 같은가. 다른 것의 목록 */
const diff2=(db,X)=>{const bad=[];for(const t in T2){const has=db.prepare('SELECT 1 FROM sqlite_master WHERE name=?').get(t),R=new Map((has?db.prepare(`SELECT uid,id,data FROM ${t}`).all():[]).map(r=>[r.uid+'/'+r.id,J(JSON.parse(r.data))]));for(const x of X[T2[t][0]]){const k=T2[t][1](x).join('/');if(R.get(k)!==J(x.doc))bad.push(`${t} ${k}`);R.delete(k)}for(const k of R.keys())bad.push(`${t} ${k} (원본에 없음)`)}return bad};
const make=db=>db.exec('CREATE TABLE IF NOT EXISTS mastery(uid TEXT PRIMARY KEY,data TEXT);CREATE TABLE IF NOT EXISTS mastery_old(uid TEXT,id TEXT,data TEXT,PRIMARY KEY(uid,id))');
const rows=db=>db.prepare("SELECT 1 FROM sqlite_master WHERE name='mastery'").get()?db.prepare('SELECT uid,data FROM mastery ORDER BY uid').all().map(r=>({uid:r.uid,doc:JSON.parse(r.data)})):[];
const oldRows=db=>db.prepare("SELECT 1 FROM sqlite_master WHERE name='mastery_old'").get()?db.prepare('SELECT uid,id,data FROM mastery_old ORDER BY uid,id').all().map(r=>({uid:r.uid,id:r.id,doc:JSON.parse(r.data)})):[];
// 대조할 셈: 무기별 처치 수, 고른 칭호, 고유 ID, 지운 기록을 원본과 새 저장소에서 똑같이 센다
const WN=['단검','한손검','양손검','활','지팡이'];
function sums(list,box=[]){const o={},add=(k,n=1)=>o[k]=(o[k]||0)+(Number(n)||0);for(const{doc}of list){add('숙련 문서');for(const[g,L]of[['',Object.values(doc&&doc.s||{})],['지운 ',Array.isArray(doc&&doc.old)?doc.old:[]]])for(const r of L){if(!r)continue;add(g+'숙련 기록');WN.forEach((w,i)=>add(g+'처치 '+w,r.k&&r.k[i]));if(r.sel)add(g+'고른 칭호 '+r.sel);if(r.id)add('ID '+r.id);if(r.end)add('지운 시각의 합',r.end)}}for(const{doc:r}of box){add('별도 보관 기록');WN.forEach((w,i)=>add('별도 보관 처치 '+w,r&&r.k&&r.k[i]));if(r&&r.sel)add('별도 보관 칭호 '+r.sel);if(r&&r.id)add('ID '+r.id);if(r&&r.end)add('별도 보관 지운 시각의 합',r.end)}return o}
module.exports={CN,cnOf,alive,good,twins,link2,make2,diff2,T2,canon,J,same,link,make,rows,oldRows,sums,WN};
