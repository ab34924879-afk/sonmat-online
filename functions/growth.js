/* 손맛 온라인 · 레벨별 HP 성장 (게임 index.html의 GROWTH와 글자까지 같은 코드. growth.test.js가 비교한다)
   계정의 성장 씨앗(growth/{uid}, 서버가 한 번만 만듦) + 캐릭터 칸 + 레벨로 값이 정해진다.
   성장 공식이 바뀌면 TABLES 끝에 새 표를 더한다. 씨앗과 이미 저장된 값(hpA)은 그대로 두고, 새로 오르는 레벨만 마지막 표를 쓴다. */
/*GROWTH-BEGIN*/
const GROWTH=(()=>{
  const TABLES=[{squire:[9,15],knight:[9,15],elf:[8,13],mage:[6,9]}],PICK_LV=10;
  /* levels up to the class change grow as an apprentice; heroes who changed class at 5 (older builds) keep 5 */
  const range=(L,cls,clsLv,T)=>{const t=T||TABLES[TABLES.length-1],piv=cls=='squire'?PICK_LV:(clsLv||5);return t[L<=piv?'squire':cls]||t.squire};
  const frac=(seed,slot,L)=>{let h=2166136261;for(const c of `${seed}|${slot}|${L}`){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return(h>>>0)/4294967296};
  const at=(r,f)=>r[0]+Math.floor(f*(r[1]-r[0]+1));
  return{TABLES,PICK_LV,range,at,roll:(seed,slot,L,cls,clsLv,T)=>at(range(L,cls,clsLv,T),frac(seed,slot,L)),avg:(L,cls,clsLv,T)=>{const r=range(L,cls,clsLv,T);return Math.floor((r[0]+r[1])/2)}}})();
/*GROWTH-END*/
module.exports = GROWTH;
