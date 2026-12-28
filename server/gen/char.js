/* 자동으로 만든 파일. 고치지 마세요: node tools/build_server_rules.mjs (게임의 경험치 표, 전직, 자동 스킬, 스킬북 표 그대로) */
'use strict';
const MAXLV=49,XPTOP=50,XPN=[0];for(let L=1;L<=XPTOP;L++){if(L<5)XPN[L]=20*L*L+20*L;else XPN[L]=XPN[L-1]*(L==5?2:L<=10?2:L<=15?3:1.5)}XPN[5]=800;for(let L=6;L<=XPTOP;L++)XPN[L]=Math.round(XPN[L-1]*(L<=10?2:L<=15?3:1.5));
const XP_SAVE=XPN.slice(),GROW={NEED:{10:820000,11:1500000,12:2900000,13:4300000,14:4800000,15:5300000,16:6600000,17:8600000,18:11000000,19:14000000,20:18000000,21:19000000,22:21000000,23:24000000,24:29000000,25:35000000,26:43000000,27:46000000,28:48000000,29:51000000,30:64000000,31:80000000,32:99000000,33:120000000,34:140000000,35:170000000,36:190000000,37:210000000,38:240000000,39:270000000},
  at:L=>492*Math.pow(1.2,L-10),
  /* 레벨 lv인 유저가 몬스터 한 마리에서 받는 경험치. 나보다 높은 몬스터는 한 레벨마다 13%, 10레벨 차이까지 */
  xp(t,lv){if(!(t.lv>10))return t.xp;const my=Math.max(10,lv),gap=t.lv-my;return Math.round((gap>0?GROW.at(my)*Math.pow(1.13,Math.min(10,gap)):GROW.at(t.lv))*(t.boss?10:1))},
  rate:lv=>GROW.NEED[lv]?GROW.NEED[lv]/XP_SAVE[lv]:1,load:(lv,xp)=>Math.round((+xp||0)*GROW.rate(lv)),save:(lv,xp)=>xp/GROW.rate(lv),
  /* 쓰러졌을 때 이 레벨에서 모은 경험치 가운데 잃는 비율 */
  loss:lv=>lv<10||lv>39?0:lv<20?.1:lv<30?.07:lv<39?.05:.1};
const LVCAP=39;
for(const L in GROW.NEED)XPN[L]=GROW.NEED[L];/* 몬스터 표의 xp를 예전 식으로 다 만든 뒤에 바꾼다 */
const BOSSGEAR={"orcl":["r_power","w_claymore"],"wwalpha":["p_vigor","s_silk"],"kscorp":["p_arcane","c_ember"],"bogel":["r_life"]},BOSSGEAR_RATE=0.1,MARK_NEED={"orcl":5,"wwalpha":5,"kscorp":5,"bogel":5};
const BAG_MAX=30;
const AUTO={
  knight:[[10,'sk:guard'],[10,'sk:dawn'],[15,'sk:bash']],
  elf:[[10,'sk:aim'],[10,'sk:gale'],[15,'sk:evade'],[15,'sk:sight'],[20,'sk:edge']],
  mage:[[10,'sk:farrow'],[10,'sk:heal'],[15,'sk:frost'],[20,'sk:star'],[20,'sk:heal2']]};
const BOOK={
  'sk:whirl':{cls:'knight',lv:25,ml:23,p:1e-4,per:300,need:40},
  'sk:rain':{cls:'elf',lv:25,ml:23,p:1e-4,per:300,need:40},
  'sk:brain':{cls:'mage',lv:25,ml:23,p:1e-4,per:300,need:40},
  'sk:pull':{cls:'knight',lv:30,ml:28,p:1.2e-4,per:285,need:35},
  'sk:back':{cls:'elf',lv:30,ml:28,p:1.2e-4,per:285,need:35},
  'sk:thunder':{cls:'mage',lv:30,ml:28,p:1.2e-4,per:285,need:35},
  'sk:blink':{cls:'mage',lv:30,ml:28,p:1.2e-4,per:285,need:35},
  'up:whirl':{cls:'knight',lv:35,ml:33,p:1e-4,per:275,need:40,base:'sk:whirl',name:'여명 회전베기 확장',desc:'회전베기가 닿는 거리가 2칸에서 2.4칸으로 넓어져요.'},
  'up:rain':{cls:'elf',lv:35,ml:33,p:1e-4,per:275,need:40,base:'sk:rain',name:'화살비 확장',desc:'화살비가 떨어지는 반지름이 2.3칸에서 2.7칸으로 넓어져요.'},
  'up:brain':{cls:'mage',lv:35,ml:33,p:1e-4,per:275,need:40,base:'sk:brain',name:'벼락비 확장',desc:'벼락비가 떨어지는 반지름이 3.4칸에서 4칸으로 넓어져요.'}};
const STARTER=new Set(['w_dagger','w_iron','bw_hunt','st_oak','of_orb1','of_book1','s_cotton','sh_wood','h_leather','a_leather','p_cloth','p_leather','g_leather','b_leather','c_wander']);
const ENH_RATE=[1,1,1,1,.6,.45,.3,.2,.1,.08,.06,.05,.04,.03,.02];
const ENH_CAP={w:3,a:3,j:0};
const WEPCAT=[['w','무기 (검)'],['bow','숲그림자 활'],['staff','별술사 한손 지팡이'],['staff2','별술사 양손 지팡이'],['oh','별술사 수정구·마법서']],ARMCAT=[['s','티셔츠'],['sh','방패'],['h','투구'],['a','갑옷'],['p','바지'],['g','장갑'],['b','신발'],['u','견갑'],['c','망토']];
const SHOPCAT={skill:[],weapon:WEPCAT,armor:ARMCAT,smith:WEPCAT.concat(ARMCAT),potion:[['cons','물약·주문서']],acc:[['r','반지'],['n','목걸이'],['e','귀걸이']]};
/* 상점에 놓이는 물건인가. 게임 renderShop의 조건 그대로 */
const SHOP_HOLD=new Set([
  'w_shadow','w_great','w_claymore','w_tide','w_rune','w_dragon','bw_gale','bw_moon','st_aurora','st_astral','st_elder','st_constel','st_polar',
  's_silk','p_vigor','p_arcane','c_ember','c_dusk','a_valor','h_valor','g_valor','b_valor','a_dragon','h_dragon','g_dragon','b_dragon','a_gale','h_gale','g_gale','b_gale','a_moon','h_moon','g_moon','b_moon','a_aurora','h_aurora','g_aurora','b_aurora','a_astral','h_astral','g_astral','b_astral','of_orb2','of_book2','of_orb3','of_book3','u_k_atk','u_k_hp','u_k_mp','u_e_atk','u_e_hp','u_e_mp','u_m_atk','u_m_hp','u_m_mp',
  'r_power','r_life','r_pulse','n_pulse','e_pulse','r_fury','n_fury','e_fury','r_spring','n_spring','e_spring'
]);
const shopMatch=(it,cat)=>cat=='staff'?it.kind=='staff'&&it.hands==1:cat=='staff2'?it.kind=='staff'&&it.hands==2:cat=='oh'?it.slot=='sh'&&!!it.kind:cat=='bow'?it.kind=='bow':it.slot==cat&&!(cat=='w'&&it.kind!='sword')&&!(cat=='sh'&&it.kind);
const stocked=(k,it,cat,few)=>it.price>0&&!SHOP_HOLD.has(k)&&(!few||STARTER.has(k))&&shopMatch(it,cat);
const FARE=30,GRAD={"cons":{"hp":10,"ret":2},"gold":200};
const CPRICE={"hp0":8,"hp":20,"hp2":60,"hp3":130,"mp":25,"tp":30,"ret":25,"anti":30,"spd0":0,"spd":50,"boost":160,"enh":60,"aenh":60,"wsafe":400,"asafe":400,"jenh":80,"jsafe":450,"benh":240,"baenh":240,"bjenh":320,"aticket":700,"ticket":300},NOSHOP=["ticket","aticket","jenh","bjenh","jsafe","spd0","wsafe","asafe"],STORE_MAX=40;
const START_W={knight:null,elf:'bw_hunt',mage:'st_oak'};
/* 새 캐릭터: 처음 가진 것과 이름 규칙 */
const BORN={"gold":30,"cons":{"hp0":30,"mp":2,"tp":2,"ret":2},"eq":{"w":"w_practice","a":"a_practice"}};
function cleanName(v){let o='',w=0;for(const c of (v||'').replace(/[^0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]/g,'')){const cw=/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(c)?2:1;if(w+cw>12)break;o+=c;w+=cw}return o}
const BADW=['시발','씨발','씨바','시바','씨팔','시팔','씹','썅','쌍놈','쌍년','ㅅㅂ','ㅆㅂ','ㅄ','병신','븅신','빙신','ㅂㅅ','좆','존나','졸라','ㅈㄴ','개새','개색','개쌔','개세끼','새끼','쌔끼','색기','ㅅㄲ','미친놈','미친년','미친새','ㅁㅊ','지랄','ㅈㄹ','염병','엠창','니미','느금','니애미','니엄마','애미','애비','창녀','걸레','보지','자지','섹스','등신','또라이','호로','후레','닥쳐','꺼져','엿먹','fuck','fuk','fck','shit','bitch','asshole','dick','pussy','cunt','bastard','nigger','nigga','faggot','slut','whore','porn','sex','wtf','stfu','ssibal','sibal','shibal','tlqkf','qudtls','whssk','tkdtlsrl','rotoRl'.toLowerCase()];
const badName=v=>{const n=(v||'').toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]/g,''),n2=n.replace(/[0-9]/g,'').replace(/1/g,'i');return BADW.some(b=>n.includes(b)||n2.includes(b))};
module.exports={GROW,LVCAP,ENH_CAP,BOSSGEAR,BOSSGEAR_RATE,MARK_NEED,FARE,GRAD,BORN,cleanName,badName,MAXLV,XPN,BAG_MAX,AUTO,BOOK,START_W,STARTER,ENH_RATE,SHOPCAT,CPRICE,NOSHOP,STORE_MAX,stocked};
