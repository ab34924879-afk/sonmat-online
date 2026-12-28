// HP 기록이 없는 오래된 캐릭터: 지금 게임이 접속 때 채우는 식(index.html hpSync → hpRoll → GROWTH) 그대로 채운다
// HP 기록이 하나라도 있으면 손대지 않는다. 셈할 수 없으면 채우지 않고 까닭을 돌려준다. 원본은 고치지 않는다
// 게임과 다른 점 하나: 계정의 성장 씨앗이 없을 때 게임은 그때그때 무작위로 뽑는다. 여기서는 HP 등록부(hpreg.js)의 씨앗으로 뽑고 그 값을 등록부에 확정한다. 다른 계정이나 금화가 바뀌어도, 다른 날 다시 옮겨도 같은 값이 나온다. 범위와 확률은 같다
const C=require('crypto'),fs=require('fs'),path=require('path'),FILE=path.join(__dirname,'../../functions/growth.js'),G=require(FILE),REG=require('./hpreg');
const RULE=`HP성장-표${G.TABLES.length}-`+C.createHash('sha256').update(fs.readFileSync(FILE,'utf8').match(/\/\*GROWTH-BEGIN\*\/[\s\S]*?\/\*GROWTH-END\*\//)[0]).digest('hex').slice(0,8);
const MAXLV=49,CLS=['squire','knight','elf','mage'],none=v=>v==null||Array.isArray(v)&&!v.length;
// 운영자 캐릭터는 HP 기록을 쓰지 않는 옛 식을 따른다 (index.html opChar)
// 그 계정은 캐릭터 이름과 관계없이 모든 칸을 옮기지 않는다: 운영자 계정의 캐릭터, 장비, 금화는 원본 그대로 둔다
const operator=id=>id==='peaceofage';
/* 채울 HP를 정한다. row: 등록부의 확정 기록(없으면 처음). 확정한 레벨까지는 그 값을 그대로 쓰고, 그 뒤에 오른 레벨만 같은 씨앗으로 더한다
   {hpA, row: 등록부에 적을 새 줄, from} 또는 {why: 사람이 봐야 하는 까닭} */
function settle(s,uid,slot,grow,reg,row){const cl=s.clsLv||0;if(!row){const seed=grow||REG.seed(reg,uid,slot,s.nm),hpA=roll(s,slot,seed);return{hpA,from:grow?'계정의 성장 씨앗':'HP 등록부의 씨앗',row:{uid,slot,nm:s.nm,cls:s.cls,clsLv:cl,lv:s.lv,hpA,seed,rule:RULE}}}
  if(row.cls!==s.cls||row.clsLv!==cl)return{why:`확정한 HP의 직업과 다름: ${row.cls} ${row.clsLv} → ${s.cls} ${cl}`};if(s.lv<row.lv)return{why:`확정한 HP의 레벨보다 낮음: ${row.lv} → ${s.lv}`};if(s.lv>row.lv&&row.rule!==RULE)return{why:'HP 규칙이 바뀐 뒤 레벨이 오름'};
  const hpA=[...row.hpA,...roll(s,row.slot,row.seed).slice(row.lv-1)];return{hpA,from:'확정한 HP를 다시 씀',row:{...row,lv:s.lv,hpA}}}
// need: 채울 것이 있나. why: 셈할 수 없는 까닭
function look(s){if(!none(s.hpA)||s.lv===1)return{need:false};const why=[];if(!Number.isInteger(s.lv)||s.lv<1||s.lv>MAXLV)why.push('HP를 셈할 수 없음: 레벨 '+s.lv);if(!CLS.includes(s.cls))why.push('HP를 셈할 수 없음: 직업 '+s.cls);if(s.clsLv!=null&&(!Number.isInteger(s.clsLv)||s.clsLv<0||s.clsLv>MAXLV))why.push('HP를 셈할 수 없음: 전직한 레벨 '+s.clsLv);if(!none(s.hpP))why.push('HP를 셈할 수 없음: 기록은 없는데 정해지지 않은 레벨이 적혀 있음');return{need:true,why}}
const roll=(s,slot,seed)=>Array.from({length:s.lv-1},(_,i)=>G.roll(seed,slot,i+2,s.cls,s.clsLv||0));
module.exports={RULE,look,roll,settle,operator,none};
