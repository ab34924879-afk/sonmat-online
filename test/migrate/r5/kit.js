// 5차 시험의 공통 도구: 가짜 캐릭터, 결과 기록(JSON 한 줄씩). OUT=파일 이면 결과를 그 파일에 더한다
const fs=require('fs'),path=require('path'),os=require('os'),SV=path.resolve(process.env.SERVER),Char=require(SV+'/char.js'),GT=require(SV+'/gen/char.js'),OLD=require('../prod/functions/check').xpNeed;
let bad=0,n=0,dun=0;const item=process.argv[1]?path.basename(process.argv[1],'.js'):'';
// st: true 통과, false 실패, null 미확인
const T=(name,st,detail='')=>{n++;if(st===false)bad++;if(st===null)dun++;const d=typeof detail==='string'?detail:JSON.stringify(detail);console.log(st===null?'미확인':st?'통과':'실패',name,d);if(process.env.OUT)fs.appendFileSync(process.env.OUT,JSON.stringify({시험:item,이름:name,결과:st===null?'미확인':st?'통과':'실패',내용:d.slice(0,1200)})+'\n')};
/* 미확인은 통과로 세지 않는다 */const done=()=>{console.log(`통과 ${n-bad-dun}, 실패 ${bad}, 미확인 ${dun} (모두 ${n})`);process.exit(bad?1:0)};
// 씨앗이 있는 난수: 실패하면 같은 SEED로 그대로 다시 만든다
let S=(+process.env.SEED||20261228)>>>0;const R=()=>{S=S+0x6D2B79F5|0;let t=Math.imul(S^S>>>15,1|S);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rnd=k=>Math.floor(R()*k),P=a=>a[rnd(a.length)];
const IT=Object.keys(require('../../../functions/duelstat')({hpA:[]},{eq:{}},()=>false).ITEMS).filter(k=>Char.IT(k)),gear=()=>P(IT)+(rnd(3)?'':'+'+(1+rnd(3)));let id=0;
const hero=(o={})=>{const lv=o.lv||1+rnd(39),cls=o.cls||(lv<10?'squire':P(['squire','knight','elf','mage']));const s={hot:[],tsk:[null,null,null,null],hotV2:1,learn:['m:sk40'],lv,xp:lv>9?R()*OLD(lv)*.999:rnd(OLD(lv)),hp:5,mp:3,gold:rnd(1e6),store:Array.from({length:rnd(8)},gear),lost:[],gender:P(['m','f']),nm:'가짜'+id++,cls,clsLv:cls==='squire'?0:10,hpA:Array.from({length:lv-1},()=>8+rnd(6)),hpF:lv,grad:1,buffs:[],inv:{eq:{},bag:Array.from({length:rnd(12)},gear)},wv:4,pos:{x:415,y:255,fx:1,fy:0},pot:rnd(200),enh:rnd(30)};
  for(const z of['w','a','h'])if(rnd(2))s.inv.eq[z]=P(IT.filter(k=>Char.IT(k).slot===z));if(rnd(2))s.store.push('gold:'+(1+rnd(1e6)));if(rnd(2))s.store.push('cons:hp:'+(1+rnd(99)));return Object.assign(s,o)};
const box=(...h)=>JSON.stringify({v:2,slots:[h[0]||null,h[1]||null,h[2]||null]}),noHp=h=>{delete h.hpA;delete h.hpF;return h},tmp=x=>fs.mkdtempSync(path.join(os.tmpdir(),x)),J=JSON.stringify,wait=ms=>new Promise(r=>setTimeout(r,ms));
/* 시험용 복사본: 원본과 따로인 명부를 새로 만들어 그 복사본만 연다 */const opened=f=>{const d=new(require('node:sqlite').DatabaseSync)(f);d.exec("UPDATE meta SET v='restored' WHERE k='gate';DELETE FROM meta WHERE k IN('gate_file','gate_epoch')");d.close();fs.rmSync(f+'.book',{force:true});require('../fence').set(f,'open',f+'.book');return f};
/* 분실 기록은 저장소를 연 프로그램을 /proc 으로 확인할 수 있는 Linux에서만 된다. 다른 운영체제에서는 거절이 맞고(r9/platform.js 가 본다), 그 뒤의 단계는 통과도 실패도 아닌 미확인이다.
   part: 한 토막을 해 보고, 바로 그 거절(도구가 붙인 오류 코드)로 끊기면 미확인 하나로 적는다. 말이 비슷한 다른 오류는 그대로 던진다. Linux에서는 아무것도 감싸지 않는다: 같은 거절이 나와도 그대로 오류다 */
const LX=process.platform==='linux'&&fs.existsSync('/proc/self/fd'),NOLX=e=>!!e&&e.code==='FENCE_LINUX_ONLY',NOEXIT=4,part=(name,fn)=>{if(LX)return fn();const no=e=>{if(!NOLX(e))throw e;T(name+' (Linux에서만 확인함)',null,e.message.slice(0,120))};try{const r=fn();return r&&r.then?r.catch(no):r}catch(e){no(e)}};
module.exports={LX,NOLX,NOEXIT,part,opened,T,done,R,rnd,P,IT,gear,hero,box,noHp,tmp,J,wait,SV,Char,GT,OLD};
