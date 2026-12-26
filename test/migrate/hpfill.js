// HP 기록이 없는 오래된 캐릭터: 지금 게임이 접속 때 채우는 식(index.html hpSync → hpRoll → GROWTH) 그대로 채운다
// HP 기록이 하나라도 있으면 손대지 않는다. 셈할 수 없으면 채우지 않고 까닭을 돌려준다. 원본은 고치지 않는다
// 게임과 다른 점 하나: 계정의 성장 씨앗이 없을 때 게임은 그때그때 무작위로 뽑는다. 여기서는 내려받은 묶음의 지문에서 뽑아, 몇 번을 다시 옮겨도 같은 값이 나온다. 범위와 확률은 같다
const C=require('crypto'),fs=require('fs'),path=require('path'),FILE=path.join(__dirname,'../../functions/growth.js'),G=require(FILE);
const RULE=`HP성장-표${G.TABLES.length}-`+C.createHash('sha256').update(fs.readFileSync(FILE,'utf8').match(/\/\*GROWTH-BEGIN\*\/[\s\S]*?\/\*GROWTH-END\*\//)[0]).digest('hex').slice(0,8);
const MAXLV=49,CLS=['squire','knight','elf','mage'],none=v=>v==null||Array.isArray(v)&&!v.length;
// 운영자 캐릭터는 HP 기록을 쓰지 않는 옛 식을 따른다 (index.html opChar)
const operator=(id,s)=>id==='peaceofage'&&s.nm==='대충이';
const seedOf=(key,uid,slot,grow)=>grow?{seed:grow,from:'계정의 성장 씨앗'}:{seed:C.createHash('sha256').update(`hp|${key}|${uid}|${slot}`).digest('hex').slice(0,32),from:'내려받은 묶음의 지문'};
// need: 채울 것이 있나. why: 셈할 수 없는 까닭
function look(s){if(!none(s.hpA)||s.lv===1)return{need:false};const why=[];if(!Number.isInteger(s.lv)||s.lv<1||s.lv>MAXLV)why.push('HP를 셈할 수 없음: 레벨 '+s.lv);if(!CLS.includes(s.cls))why.push('HP를 셈할 수 없음: 직업 '+s.cls);if(s.clsLv!=null&&(!Number.isInteger(s.clsLv)||s.clsLv<0||s.clsLv>MAXLV))why.push('HP를 셈할 수 없음: 전직한 레벨 '+s.clsLv);if(!none(s.hpP))why.push('HP를 셈할 수 없음: 기록은 없는데 정해지지 않은 레벨이 적혀 있음');return{need:true,why}}
const roll=(s,slot,seed)=>Array.from({length:s.lv-1},(_,i)=>G.roll(seed,slot,i+2,s.cls,s.clsLv||0));
module.exports={RULE,look,roll,seedOf,operator,none};
