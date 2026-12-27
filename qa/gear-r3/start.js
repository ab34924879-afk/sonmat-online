/* 검수 전용: 가짜 서버에서 시험 캐릭터 3명(기사, 요정, 법사)을 만들어 로그인 없이 바로 들어갑니다.
   ?cls=knight|elf|mage|squire  ?lv=1~39  ?enh=0~9  ?g=m|f  ?login=1 (로그인 화면부터 직접)  ?keep=1 (지난 기록 이어서) */
(()=>{const q=new URLSearchParams(location.search);
const GEAR=window.QA_GEAR={
  squire:[[1,{w:'w_practice',a:'a_practice'}]],
  knight:[[1,{w:'w_iron',a:'a_practice'}],[10,{w:'w_knight',sh:'sh_kite',h:'h_iron',a:'a_mail',g:'g_iron',b:'b_iron',s:'s_silk'}],[25,{w:'w_knight',sh:'sh_kite',h:'h_guard',a:'a_plate',g:'g_guard',b:'b_guard',s:'s_silk'}]],
  elf:[[1,{w:'bw_elven',a:'a_practice'}],[10,{w:'bw_elven',h:'h_sylv',a:'a_sylph',g:'g_sylv',b:'b_elf',s:'s_silk'}]],
  mage:[[1,{w:'st_star',a:'a_practice'}],[10,{w:'st_star',h:'h_star',a:'a_robe',g:'g_star',b:'b_star',s:'s_silk'}]]};
const LEARN={knight:[['sk:dawn',8],['sk:whirl',10]],elf:[['sk:gale',8],['sk:sight',10],['sk:rain',12],['sk:edge',14]],mage:[['sk:farrow',6],['sk:heal',8],['sk:thunder',10],['sk:star',12],['sk:brain',16],['sk:heal2',24]],squire:[]};
const CRAFT=window.SONMAT_TEST===true&&window.QA_SRV==='local'&&window.QA_CRAFT===true&&window.QANET?.local===true;
const CRAFT_ARMOR=['craft_silver_boots','craft_silver_cape','craft_silver_gloves','craft_silver_shirt'];
const CRAFT_W={knight:['craft_silver_dagger','craft_stream_sword','craft_blackiron_greatsword'],elf:['craft_greenleaf_bow'],mage:['craft_moon_staff','craft_starwood_staff']};
const NAMES={knight:'검수기사',elf:'검수요정',mage:'검수법사',squire:'검수견습'};
window.QA_CHAR=(cls,lv,enh,g)=>{lv=Math.max(1,Math.min(39,lv|0||1));if(lv<10)cls=cls=='squire'?cls:'squire';const e=Math.max(0,Math.min(9,enh|0)),set=GEAR[cls].filter(x=>x[0]<=lv).pop()[1],eq={};
  for(const k in set)eq[k]=e&&cls!='squire'?set[k]+'+'+e:set[k];
  const learn=LEARN[cls].filter(x=>x[1]<=lv).map(x=>x[0]),hot=['hp0','mp','tp','ret','enh','spd',...learn.slice(0,4)];while(hot.length<42)hot.push(null);hot[10]='sk:main';hot[11]='sk:atk';learn.slice(4).forEach((k,i)=>hot[22+i]=k);
  const bag=['w_iron','w_dagger','a_mail','h_iron','g_iron'];if(CRAFT&&lv>=10&&CRAFT_W[cls])for(const k of [...CRAFT_W[cls],...CRAFT_ARMOR])bag.push(e?k+'+'+e:k);
  return{lv,xp:0,hot,hotV2:1,cls,gender:g=='f'?'f':'m',nm:NAMES[cls],gold:300000,pot0:100,pot:200,pot2:100,mpot:100,tp:20,ret:20,ticket:3,aticket:3,enh:60,aenh:60,wsafe:10,asafe:10,spot:5,clsLv:lv>=10?10:0,hpF:1,learn,store:[],inv:{bag,eq},wv:4,grad:1}};
if(QA_SRV=='test')return;
const L=localStorage,S=sessionStorage,AG='sonmat-policy-agree';
if(q.get('login')=='1')return;
const sig=location.search;if(S.getItem('qa-boot')==sig)return;/* 새로고침은 재접속으로 봄: 기록을 다시 만들지 않음 */
S.setItem('qa-boot',sig);
const cls=['knight','elf','mage','squire'].includes(q.get('cls'))?q.get('cls'):'knight',lv=+(q.get('lv')||15),enh=+(q.get('enh')??3),slot={knight:0,elf:1,mage:2,squire:0}[cls],g=q.get('g');
const has=L.getItem('ashen-frontier-proto-v1:qa');
if(!(q.get('keep')=='1'&&has)){
  const box=[cls=='squire'?QA_CHAR('squire',lv,0,g):QA_CHAR('knight',lv,enh,g),QA_CHAR('elf',lv,enh,g||'f'),QA_CHAR('mage',lv,enh,g)];
  const raw=JSON.stringify(Object.assign({},box[0],{v:2,slots:box}));
  L.setItem('ashen-frontier-accounts','{"qa":{"h":"x","rc":1}}');L.setItem('ashen-frontier-proto-v1:qa',raw);
  let d={};try{d=JSON.parse(L.getItem('qa-db')||'{}')}catch(e){}d.users=d.users||{};d.users['qa@sonmat-online.game']={uid:'qauser',pw:'sm#qa1234'};d.saves=d.saves||{};d.clk=(d.clk||0)+1;const ut=new Date(1.7e12+d.clk*1000).toISOString();d.saves.qauser={raw,id:'qa',ut};L.setItem('qa-db',JSON.stringify(d));
  L.setItem('af-cbase:qa',ut);L.removeItem('af-cdirty:qa');L.setItem('af-grow:qa','qa-seed')}
let ag={};try{ag=JSON.parse(L.getItem(AG)||'{}')}catch(e){}ag.qa={v:'2026-12-20-r2',t:1};L.setItem(AG,JSON.stringify(ag));
S.setItem('af-acct','qa');S.setItem('af-slot',String(slot));S.setItem('af-srv','yeomyeong');S.setItem('af-cloud',JSON.stringify({id:'qa',uid:'qauser',tok:'qa.qauser',rt:'qa.qauser',exp:Date.now()+36e5}));
})();
