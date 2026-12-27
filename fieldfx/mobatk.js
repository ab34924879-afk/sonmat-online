/* 659: 비교 음원 선택 URL 무시. 아래 과거 옵션은 제작 이력입니다. */
/* 손맛 온라인 · 몬스터 공격음과 캐릭터 피격 목소리 (fieldfx/mobatk.js, B-095)
   소리만 다룹니다. 공격이 나가는 순간에 한 번 불릴 뿐, 판정·데미지·공격 간격·저장·서버는 건드리지 않습니다.
   운영자가 고른 묶음(h)이 기본입니다: 활은 새 활(e), 여명기사 남자는 다(h), 고친 33개는 ChatGPT v3(d), 나머지는 v2(c).
   끄기: ?atk=0 몬스터 공격음과 새 활, ?vo=0 직업·성별별 목소리. 예전 묶음은 ?atk=c&vo=c 처럼 듣습니다. 파일이 없으면 그 소리만 예전대로 납니다.
   파일: audio/mob/{갈래}_{묶음}{1~3}.wav, audio/hero/{묶음}/{직업}_{성별}_{light1~4,heavy1~2}.wav */
(function(){'use strict';
const q=k=>{const v=(new RegExp('[?&]'+k+'=([a-z0])').exec('')||[])[1]||'h';return v=='0'?'':v};
const KIND={small:'goblin miner dwarf mushr fcraid',human:'dknight dknight2 dlord ashk warden vguard fraid iknight fcguard fcminer',big:'orc orcw orcl fcbers fcward fcexec',
  giant:'ogre gtroll itroll ggrd gking bogel yeti flord',beast:'thornw gwolf dwolf ashh fhound fwolf wwolf wwspear wwaxe wwalpha iwwolf',bear:'dbear',boar:'boar iboar tstag',lizard:'lizard salam',
  undead:'zombie zombie2 ghoul ghoul2 ighoul mummy bogm',bone:'skel skel2 skull skull2 gskel',stone:'gargo igargo sgolem rgolem mgolem tgolem ogolem iglem',metal:'igolem fcauto bscorp',
  insect:'spider vspider ispider scorp kscorp sworm',slime:'slime bslime lslime',spirit:'wraith wraith2 iwraith gwraith',bow:'',bolt:'',fire:''},OF={};
for(const k in KIND)for(const t of KIND[k].split(' '))if(t)OF[t]=k;
const HERO=['knight_m','knight_f','elf_m','elf_f','mage_m','mage_f'],TAKES=['light1','light2','light3','light4','heavy1','heavy2'];
/* what each later set brings; anything else comes from the set before it */
const NEW={d:{bear:'123',undead:'123',bow:'123',bone:'2',stone:'23',fire:'1',giant:'1',boar:'3',knight_m:1,knight_f:1,mage_f:1},e:{bow:'123'},h:{knight_m:1}},PREV={h:'e',e:'d',d:'c'};
const mobF=(k,s,i)=>{while(PREV[s]&&!(NEW[s][k]||'').includes(i))s=PREV[s];return'mob/'+k+'_'+s+i},heroF=(h,s,t)=>{while(PREV[s]&&!NEW[s][h])s=PREV[s];return'hero/'+s+'/'+h+'_'+t};
const M={atk:q('atk'),vo:q('vo'),KIND,HERO,vol:1,GAIN:{'mob/bear_c1':-0.3,'mob/bear_c2':2.4,'mob/bear_c3':5.5,'mob/bear_d1':1.7,'mob/bear_d2':2.9,'mob/bear_d3':4.8,'mob/beast_c1':5.1,'mob/beast_c2':3.1,'mob/beast_c3':5.9,'mob/big_c1':6.5,'mob/big_c2':2.9,'mob/big_c3':0.4,'mob/boar_c1':6.7,'mob/boar_c2':6.8,'mob/boar_c3':3.7,'mob/boar_d3':5.8,'mob/bolt_c1':0.8,'mob/bolt_c2':-2.6,'mob/bolt_c3':-0.1,'mob/bone_c1':9.0,'mob/bone_c2':9.0,'mob/bone_c3':5.8,'mob/bone_d2':4.4,'mob/bow_c1':8.9,'mob/bow_c2':6.9,'mob/bow_c3':3.4,'mob/bow_d1':9.0,'mob/bow_d2':9.0,'mob/bow_d3':4.8,'mob/bow_e1':2.5,'mob/bow_e2':2.5,'mob/bow_e3':2.4,'mob/fire_c1':5.4,'mob/fire_c2':6.5,'mob/fire_c3':1.9,'mob/fire_d1':4.7,'mob/giant_c1':4.7,'mob/giant_c2':-2.1,'mob/giant_c3':4.8,'mob/giant_d1':4.0,'mob/human_c1':3.0,'mob/human_c2':5.4,'mob/human_c3':4.5,'mob/insect_c1':8.7,'mob/insect_c2':6.8,'mob/insect_c3':6.5,'mob/lizard_c1':1.5,'mob/lizard_c2':4.2,'mob/lizard_c3':3.3,'mob/metal_c1':9.0,'mob/metal_c2':1.9,'mob/metal_c3':2.5,'mob/slime_c1':6.4,'mob/slime_c2':5.8,'mob/slime_c3':3.1,'mob/small_c1':5.9,'mob/small_c2':7.7,'mob/small_c3':7.9,'mob/spirit_c1':3.1,'mob/spirit_c2':2.5,'mob/spirit_c3':5.8,'mob/stone_c1':5.9,'mob/stone_c2':5.1,'mob/stone_c3':9.0,'mob/stone_d2':4.8,'mob/stone_d3':9.0,'mob/undead_c1':7.6,'mob/undead_c2':6.7,'mob/undead_c3':4.9,'mob/undead_d1':3.7,'mob/undead_d2':0.8,'mob/undead_d3':1.1,'hero/c/elf_f_heavy1':4.6,'hero/c/elf_f_heavy2':5.3,'hero/c/elf_f_light1':8.6,'hero/c/elf_f_light2':8.9,'hero/c/elf_f_light3':8.9,'hero/c/elf_f_light4':6.7,'hero/c/elf_m_heavy1':5.3,'hero/c/elf_m_heavy2':4.0,'hero/c/elf_m_light1':3.7,'hero/c/elf_m_light2':4.4,'hero/c/elf_m_light3':4.0,'hero/c/elf_m_light4':3.8,'hero/c/knight_f_heavy1':4.9,'hero/c/knight_f_heavy2':3.5,'hero/c/knight_f_light1':2.8,'hero/c/knight_f_light2':8.3,'hero/c/knight_f_light3':4.8,'hero/c/knight_f_light4':5.8,'hero/c/knight_m_heavy1':8.7,'hero/c/knight_m_heavy2':8.8,'hero/c/knight_m_light1':7.0,'hero/c/knight_m_light2':4.9,'hero/c/knight_m_light3':5.7,'hero/c/knight_m_light4':5.7,'hero/c/mage_f_heavy1':8.4,'hero/c/mage_f_heavy2':9.0,'hero/c/mage_f_light1':8.0,'hero/c/mage_f_light2':6.5,'hero/c/mage_f_light3':7.8,'hero/c/mage_f_light4':9.0,'hero/c/mage_m_heavy1':6.2,'hero/c/mage_m_heavy2':7.4,'hero/c/mage_m_light1':6.1,'hero/c/mage_m_light2':6.2,'hero/c/mage_m_light3':6.6,'hero/c/mage_m_light4':3.5,'hero/d/knight_f_heavy1':8.1,'hero/d/knight_f_heavy2':8.9,'hero/d/knight_f_light1':7.9,'hero/d/knight_f_light2':6.5,'hero/d/knight_f_light3':8.8,'hero/d/knight_f_light4':8.5,'hero/d/knight_m_heavy1':4.0,'hero/d/knight_m_heavy2':4.9,'hero/d/knight_m_light1':9.0,'hero/d/knight_m_light2':8.0,'hero/d/knight_m_light3':9.0,'hero/d/knight_m_light4':5.0,'hero/d/mage_f_heavy1':5.0,'hero/d/mage_f_heavy2':3.7,'hero/d/mage_f_light1':2.9,'hero/d/mage_f_light2':7.3,'hero/d/mage_f_light3':4.8,'hero/d/mage_f_light4':5.9,'hero/h/knight_m_heavy1':6.0,'hero/h/knight_m_heavy2':5.2,'hero/h/knight_m_light1':7.1,'hero/h/knight_m_light2':6.1,'hero/h/knight_m_light3':4.7,'hero/h/knight_m_light4':4.2}};
/* a ranged monster is heard by what it shoots, everything else by its body */
const pitch={
 mushr:3,thornw:1.7,spider:0,gwolf:0,vspider:-1.3,dwolf:-1.6,wwolf:-2.1,wwarch:.7,wwspear:-1.2,wwaxe:-2.6,wwalpha:-3.7,
 ashh:.9,gargo:2,orcs:-.4,ogre:1.2,ghoul:.8,banshee:2.6,sworm:-2,djinn:1.4,gtroll:.4,garch:-2.3,bscorp:1.2,igolem:-2,fhound:-.6,fimp:2.7,vguard:-1.4,
 slime:1.2,bslime:2.6,boar:.8,goblin:1.4,miner:-.5,ashk:-.2,ashm:1,warden:-.8,orc:0,dwarf:-1,orca:-.6,orcl:-3,orcw:-1.4,
 zombie:-.6,skull:2,skel:.4,wraith:1,lizard:-.8,scorp:0,mummy:-1.6,bogm:-2.3,tstag:2,fraid:1.6,dbear:-1,bogel:-2.3,bandit:0,kscorp:-3.6,
 gskel:-2.8,gsham:-2.1,ggrd:-1.1,gwraith:-2,gking:-3.1,sgolem:0,rgolem:.9,cgolem:2,mgolem:-1.5,tgolem:-3.6,lslime:-2,salam:1.2,fspirit:-1,ogolem:-2.1,flord:-3.8,dknight:.4,
 zombie2:-1.2,skull2:1,skel2:-1,wraith2:-.6,ghoul2:.2,banshee2:1.8,dknight2:-1.1,dlord:-3,
 fwolf:.4,yeti:-.5,iwraith:2.2,iknight:.9,iglem:-.8,iwitch:3,iboar:-1,ispider:.8,ighoul:1.6,iwwolf:-3.1,itroll:-1.7,igargo:1.5,iqueen:-2.8,
 fcraid:-2,fcsham:.3,fcbers:-2.1,fcminer:2.1,fcauto:2,fcward:-2.5,fcguard:-2,fcpriest:2.3,fcexec:-3.6,sboss:-3.5
};
const rates=Object.fromEntries(Object.entries(pitch).map(([k,v])=>[k,2**(v/12)]));
M.rate=type=>rates[type]||1;
M.kind=m=>m.t.ranged?(m.t.fire?'fire':m.t.bolt?'bolt':'bow'):OF[m.type]||'small';
M.hero=(cls,fem)=>(cls=='elf'||cls=='mage'?cls:'knight')+(fem?'_f':'_m');/* the apprentice, before the first class change, borrows the knight's voice */
M.files=()=>[...(M.atk?Object.keys(KIND).flatMap(k=>[1,2,3].map(i=>mobF(k,M.atk,i))):[]),...(M.vo?HERO.flatMap(h=>TAKES.map(t=>heroF(h,M.vo,t))):[])];
/* per-file loudness step in dB, measured in the band a phone speaker can play (tools/check_soundpack.py) */
const g=n=>Math.pow(10,(M.GAIN[n]||0)/20);
let n=0,nt=-9;const last={};
/* no take twice in a row */
/* M.tk: the listening pages may ask for certain takes by key, the game never sets it */
const take=(key,N)=>{const q=M.tk&&M.tk[key];if(q&&q.length)return q.shift();let i=1+Math.floor(Math.random()*N);if(i==last[key])i=i%N+1;return last[key]=i};
/* true when it played. A crowd that keeps swinging gets softer, never below .45; distance and the two-at-once limit are SND's own */
M.attack=(o,{smp,now,rnd})=>{const k=M.kind(o.mob),t=now(),d=Math.min(1,Math.exp((nt-t)/1.5));const m=n*d+1,f=mobF(k,M.atk,take(k,3));
  if(!smp(f,{rate:M.rate(o.mob.type)*rnd(.96,1.05),v:.75*M.vol*g(f)*Math.max(.45,1/(1+.18*Math.max(0,m-2)))}))return false;n=m;nt=t;return true};
/* the hero's own bow: from set e on it uses the same new release and arrow sound (the operator chose it for both) */
M.shoot=({smp,rnd})=>{if(!M.atk||M.atk<'e')return false;const f=mobF('bow',M.atk,take('mine',3));return smp(f,{rate:rnd(.97,1.04),v:.6*g(f)})};
M.cry=(o,heavy,{smp,rnd})=>{const h=M.hero(o.cls,o.fem),w=heavy?'heavy':'light',f=heroF(h,M.vo,w+take(h+w,heavy?2:4));return smp(f,{rate:rnd(.97,1.03),v:(heavy?1:.82)*g(f)})};
window.MATK=M;
})();
