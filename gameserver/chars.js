/* 시험용 캐릭터. 실제 계정이나 저장과 관계없다. 이름이 t로 시작하는 계정만 만들어 준다: t-기사, t-knight-1 처럼 직업을 적는다 */
(function(root,make){if(typeof module=='object'&&module.exports)module.exports=make();else root.MMOCHARS=make()})(this,function(){
const LV=20,GEAR={knight:{w:'w_knight+5',a:'a_plate+3'},elf:{w:'bw_elven+5',a:'a_sylph+3'},mage:{w:'st_star+5',a:'a_robe+3'}},
 LEARN={knight:['sk:whirl','sk:dawn'],elf:['sk:multi','sk:rain','sk:sight','sk:edge'],mage:['sk:fire','sk:farrow','sk:thunder','sk:star']};
return{LV,LEARN,make(u){const m=/^t-(knight|elf|mage)(?:-(\w{1,20}))?$/.exec(u);if(!m)return null;const c=m[1];
  return{nm:({knight:'은성',elf:'해솔',mage:'가람'})[c]+(m[2]||''),cls:c,g:c=='knight'?'m':'f',lv:LV,clsLv:10,xp:0,hp:0,hpA:Array(LV-1).fill(c=='mage'?8:c=='elf'?10:12),learn:LEARN[c].slice(),eq:{...GEAR[c]},bag:['c_wander'],gold:500,pot0:0,pot:20,pot2:20,pot3:0,mpot:10,spot:5,anti:0}}}});
