/* 자동으로 만든 파일. 고치지 마세요: node tools/build_server_rules.mjs (게임의 경험치 표, 전직, 자동 스킬, 스킬북 표 그대로) */
'use strict';
const MAXLV=49,XPTOP=50,XPN=[0];for(let L=1;L<=XPTOP;L++){if(L<5)XPN[L]=20*L*L+20*L;else XPN[L]=XPN[L-1]*(L==5?2:L<=10?2:L<=15?3:1.5)}XPN[5]=800;for(let L=6;L<=XPTOP;L++)XPN[L]=Math.round(XPN[L-1]*(L<=10?2:L<=15?3:1.5));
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
const WEPCAT=[['w','무기 (검)'],['bow','숲그림자 활'],['staff','별술사 한손 지팡이'],['staff2','별술사 양손 지팡이'],['oh','별술사 수정구·마법서']],ARMCAT=[['s','티셔츠'],['sh','방패'],['h','투구'],['a','갑옷'],['p','바지'],['g','장갑'],['b','신발'],['u','견갑'],['c','망토']];
const SHOPCAT={skill:[],weapon:WEPCAT,armor:ARMCAT,smith:WEPCAT.concat(ARMCAT),potion:[['cons','물약·주문서']],acc:[['r','반지'],['n','목걸이'],['e','귀걸이']]};
/* 상점에 놓이는 물건인가. 게임 renderShop의 조건 그대로 */
const stocked=(k,it,cat,few)=>!(!it.price||(few&&!STARTER.has(k))||(cat=='staff'?it.kind!='staff'||it.hands!=1:cat=='staff2'?it.kind!='staff'||it.hands!=2:cat=='oh'?it.slot!='sh'||!it.kind:cat=='bow'?it.kind!=cat:(it.slot!=cat||(cat=='w'&&it.kind!='sword')||(cat=='sh'&&it.kind))));
const FARE=30,GRAD={"cons":{"hp":10,"ret":2},"gold":200};
const CPRICE={"hp0":8,"hp":20,"hp2":60,"hp3":130,"mp":25,"tp":30,"ret":25,"anti":30,"spd0":0,"spd":50,"boost":160,"enh":60,"aenh":60,"wsafe":400,"asafe":400,"jenh":80,"jsafe":450,"benh":240,"baenh":240,"bjenh":320,"aticket":700,"ticket":300},NOSHOP=["ticket","aticket","jenh","bjenh","jsafe","spd0"],STORE_MAX=40;
const START_W={knight:null,elf:'bw_hunt',mage:'st_oak'};
/* 새 캐릭터: 처음 가진 것과 이름 규칙 */
const BORN={"gold":30,"cons":{"hp0":30,"mp":2,"tp":2,"ret":2},"eq":{"w":"w_practice","a":"a_practice"}};
function cleanName(v){let o='',w=0;for(const c of (v||'').replace(/[^0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]/g,'')){const cw=/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(c)?2:1;if(w+cw>12)break;o+=c;w+=cw}return o}
const BADW=['시발','씨발','씨바','시바','씨팔','시팔','씹','썅','쌍놈','쌍년','ㅅㅂ','ㅆㅂ','ㅄ','병신','븅신','빙신','ㅂㅅ','좆','존나','졸라','ㅈㄴ','개새','개색','개쌔','개세끼','새끼','쌔끼','색기','ㅅㄲ','미친놈','미친년','미친새','ㅁㅊ','지랄','ㅈㄹ','염병','엠창','니미','느금','니애미','니엄마','애미','애비','창녀','걸레','보지','자지','섹스','등신','또라이','호로','후레','닥쳐','꺼져','엿먹','fuck','fuk','fck','shit','bitch','asshole','dick','pussy','cunt','bastard','nigger','nigga','faggot','slut','whore','porn','sex','wtf','stfu','ssibal','sibal','shibal','tlqkf','qudtls','whssk','tkdtlsrl','rotoRl'.toLowerCase()];
const badName=v=>{const n=(v||'').toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]/g,''),n2=n.replace(/[0-9]/g,'').replace(/1/g,'i');return BADW.some(b=>n.includes(b)||n2.includes(b))};
module.exports={FARE,GRAD,BORN,cleanName,badName,MAXLV,XPN,BAG_MAX,AUTO,BOOK,START_W,STARTER,ENH_RATE,SHOPCAT,CPRICE,NOSHOP,STORE_MAX,stocked};
