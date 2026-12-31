// duelstat.js 가 두 벌이다. 게임 서버가 들고 있는 것과, 이전 도구가 읽는 것(이 저장소). 두 벌의 해시와 물건 목록(ITEMS)의 차이를 그대로 내고, 그 차이가 옮긴 결과를 바꾸는지 본다
// 쓰기: SERVER=... [MINE=도구쪽 duelstat.js] node r11/duelstat.js
const fs=require('fs'),path=require('path'),C=require('crypto'),{spawnSync}=require('child_process'),K=require('../r5/kit'),{T,J,done}=K,SV=path.resolve(process.env.SERVER),sha=x=>C.createHash('sha256').update(x).digest('hex');
const mine=process.env.MINE?path.resolve(process.env.MINE):path.join(__dirname,'../../../functions/duelstat.js'),f={서버쪽:path.join(SV,'../functions/duelstat.js'),도구쪽:mine,'서버 전투':path.join(SV,'gen/stat.js')},I={};
for(const[k,n]of[['서버쪽','코드/functions/duelstat.js'],['도구쪽','도구쪽 functions/duelstat.js'],['서버 전투','코드/server/gen/stat.js']]){I[k]=require(f[k])({hpA:[]},{eq:{}},()=>false).ITEMS;console.log(`${sha(fs.readFileSync(f[k]))}  ${k}: ${n}  물건 ${Object.keys(I[k]).length}가지, 이름 목록의 해시 ${sha(J(Object.keys(I[k]).sort())).slice(0,16)}`)}
const cmp=(X,Y)=>{const a=Object.keys(X),b=Object.keys(Y),D={};for(const k of a)if(Y[k])for(const z of new Set([...Object.keys(X[k]),...Object.keys(Y[k])]))if(J(X[k][z])!==J(Y[k][z]))(D[z]??={})[k]=[X[k][z]??null,Y[k][z]??null];return{앞에만:a.filter(k=>!Y[k]),뒤에만:b.filter(k=>!X[k]),값:D}};
const d=cmp(I.서버쪽,I.도구쪽),z=Object.keys(d.값),USE=['slot','cls','cls2','hands','name'];console.log('서버쪽과 도구쪽의 값 차이 (서버쪽, 도구쪽)');for(const k of z)console.log(`  ${k}: ${J(d.값[k])}`);
T('물건 이름: 서버쪽과 도구쪽에 한쪽에만 있는 것이 없음',!d.앞에만.length&&!d.뒤에만.length,J({서버쪽에만:d.앞에만,도구쪽에만:d.뒤에만}));
T('옮길 때 쓰는 칸(자리, 직업, 손, 이름)은 모두 같음',!z.some(k=>USE.includes(k)),`다른 칸: ${z.map(k=>`${k} ${Object.keys(d.값[k]).length}가지`).join(', ')||'없음'}`);
{const e=cmp(I.서버쪽,I['서버 전투']);T('서버 안의 두 벌(옮길 때 쓰는 것과 전투에 쓰는 것)은 물건 목록이 모두 같음',!e.앞에만.length&&!e.뒤에만.length&&!Object.keys(e.값).length,J(e))}
/* 서버의 것을 도구의 것으로 바꿔 끼운 서버를 만들어 같은 캐릭터를 옮긴다 */
const D=fs.mkdtempSync(path.join(require('os').tmpdir(),'r11ds-')),up=path.join(SV,'..'),mk=(n,src)=>{const r=path.join(D,n);for(const x of['server','functions','world','data'])if(fs.existsSync(path.join(up,x)))fs.cpSync(path.join(up,x),path.join(r,x),{recursive:true,filter:p=>!/[\\/](node_modules|lan)$/.test(p)});fs.writeFileSync(path.join(r,'functions/duelstat.js'),src);return path.join(r,'server')};
const run=(sv,js,...a)=>{const r=spawnSync(process.execPath,['--no-warnings','-e',js,...a],{cwd:path.join(__dirname,'..'),env:{...process.env,SERVER:sv},encoding:'utf8',maxBuffer:1e8});if(r.status!==0)throw new Error(r.stderr.slice(-600));return r.stdout.trim()};
try{const src=fs.readFileSync(f.서버쪽,'utf8'),A=mk('a',src),B=mk('b',fs.readFileSync(mine)),N=+process.env.N||400,saves=Array.from({length:N},(_,i)=>({uid:'u'+i,id:'u'+i,data:K.box(K.hero()),t:1,ut:'x'})),at=path.join(D,'saves.json');fs.writeFileSync(at,J({saves,reg:require('../hpreg').make()}));/* HP 등록부에는 무작위 값이 있어 한 벌을 같이 쓴다 */
 const go=sv=>JSON.parse(run(sv,`const{plan}=require('./move'),{saves,reg}=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8')),P=plan({v:1,saves,growth:[],mastery:[],masteryOld:[]},reg);console.log(JSON.stringify({n:P.move.length,apart:P.apart.length,all:JSON.stringify([P.move.map(m=>[m.uid,m.slot,m.data]),P.apart])}))`,at)),a=go(A),b=go(B);
 T(`같은 저장본 ${N}개를 서버쪽 목록과 도구쪽 목록으로 옮긴 결과가 글자까지 같음`,a.n>0&&a.all===b.all,J({옮긴캐릭터:a.n,따로둔것:a.apart,해시:[sha(a.all).slice(0,16),sha(b.all).slice(0,16)]}));
 /* 증명서가 서버의 목록이 바뀐 것을 아는지 */
 const t=sv=>JSON.parse(run(sv,"console.log(JSON.stringify(require('./passport').tables()))")),chg=(n,a,b)=>{if(!src.includes(a))throw new Error('바꿀 글이 없음: '+a);return t(mk(n,src.replace(a,b)))},k='서버 물건 이름과 자리',o=t(A),gone=chg('c',"w_dagger:{slot:'w'","w_daggerx:{slot:'w'"),slot=chg('d',"h_sylv:{slot:'h'","h_sylv:{slot:'a'"),dmg=t(B);
 T('이전 증명서: 옮긴 뒤 서버의 물건 이름이나 자리가 바뀌면 알아챔',!!o[k]&&gone[k]!==o[k]&&slot[k]!==o[k],J({처음:o[k],이름바뀜:gone[k],자리바뀜:slot[k]}));T('이전 증명서: 피해량 같은 능력치만 다르면 막지 않음',!!o[k]&&dmg[k]===o[k])}finally{fs.rmSync(D,{recursive:true,force:true})}
done();
