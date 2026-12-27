/* 장비 획득 허용 목록 (GEAROPEN, B-190). 시험판: 주소에 ?gearopen=1 이 있을 때만 켜진다. 정식 게임은 승인 전까지 그대로다.
   새로 얻는 순간만 검사한다. 이미 가진 장비의 착용, 강화, 판매, 보관, 저장은 건드리지 않는다.
   화면과 서버가 이 파일 하나를 함께 쓴다 (브라우저: window.GEAROPEN, Node: require).
   장비를 새로 낼 때는 HOLD나 LATER에서 OPEN이나 HARD로 한 줄만 옮긴다. 어느 목록에도 없는 새 장비는 닫힌 것으로 본다. */
(root=>{
const L=s=>s.trim().split(/\s+/);
const LIST={
  /* 시작 17 */
  START:L(`w_practice w_iron w_great bw_hunt st_oak sh_wood h_leather a_practice a_leather s_cotton p_cloth p_leather g_leather c_wander b_leather of_orb1 of_book1`),
  /* 대표 32 */
  MAIN:L(`w_knight w_dagger w_claymore w_leaf bw_elven st_star st_elder sh_kite h_iron a_mail a_plate a_sylph a_robe s_silk g_iron b_iron b_elf h_sylv g_sylv
    h_star g_star b_star h_guard g_guard b_guard of_orb2 of_book2 r_power r_guard r_life n_bone e_copper`),
  /* 어렵게 얻는 5: 상점에서는 팔지 않는다. 아래 SHOP에 적은 것만 예외다 */
  HARD:L(`w_tide st_aurora c_ember p_vigor p_arcane`),
  /* 보류 7 */
  HOLD:L(`bw_gale r_pulse n_pulse e_pulse r_spring n_spring e_spring`),
  /* 추후 51 */
  LATER:L(`w_shadow w_frost w_rune w_dragon bw_moon st_astral st_constel st_polar st_nebula of_orb3 of_book3 of_orb4 of_book4 c_dusk c_phoenix
    a_valor h_valor g_valor b_valor a_gale h_gale g_gale b_gale a_aurora h_aurora g_aurora b_aurora
    a_dragon h_dragon g_dragon b_dragon a_moon h_moon g_moon b_moon a_astral h_astral g_astral b_astral
    u_k_atk u_k_hp u_k_mp u_e_atk u_e_hp u_e_mp u_m_atk u_m_hp u_m_mp r_fury n_fury e_fury`)};
/* 견습 모험가가 금화를 모아 살 목표 장비 (성장 경제 2차 검수에서 시험판 판매 승인) */
const SHOP=new Set(L(`c_ember p_vigor p_arcane`));
const OF=new Map();for(const g in LIST)for(const k of LIST[g])OF.set(k,g);
/* 저장된 이름에는 강화 수치가 붙는다 (예: w_knight+3) */
const base=k=>String(k).split(/[+~]/)[0];
/* how: 새 장비가 생기는 길. drop, boss, isle, gift, event, craft 와 shop, 그리고 다른 유저에게 넘어가는 trade, mail */
function allow(k,how){const g=OF.get(base(k));return g=='START'||g=='MAIN'||g=='HARD'&&(how!='shop'||SHOP.has(base(k)))}
const on=typeof location!='undefined'&&/[?&]gearopen=1(&|$)/.test(location.search);
/* 용기의 탑 일반 몬스터가 떨어뜨릴 확률. 시험용 임시값이고 정식 값은 따로 승인받는다 */
const TOWER={st_aurora:.0003};
/* 사냥터별 대표 장비 드롭 (시험 후보, 승인 전): 특성이나 묵직한 활 시험판에서 주소에 areadrop=0.05 를 더할 때만 켜진다. 정식 드롭은 그대로다.
   숫자는 그 사냥터의 대표 장비를 모두 합친 확률(%)이고, 나올 때는 그 가운데 하나가 고르게 나온다.
   거미 숲은 안쪽 웨어울프 네 종만 떨어뜨린다.
   areaswap=1 을 함께 붙이면 거미 숲의 별무리 장갑과 거친 땅의 바람숲 장갑을 서로 맞바꾼다. 앞뒤를 나란히 견주기 위한 비교 시험 후보일 뿐이다 (9차 검수). 붙이지 않으면 설계 문서의 원래 배치다 */
const SWAP=typeof location!='undefined'&&/[?&]areaswap=1(&|$)/.test(location.search);
const AREA=[[(t,l)=>!l&&/^ww(olf|arch|spear|axe)$/.test(t),L(`w_dagger st_elder ${SWAP?'g_sylv':'g_star'} s_silk`)],[(t,l,z)=>!l&&/^여명의 들/.test(z),L(`bw_elven a_sylph r_life`)],[(t,l,z)=>!l&&/^늑대 고원/.test(z),L(`w_leaf b_elf b_iron n_bone`)],
  [(t,l,z)=>!l&&/^오크 (벌판|야영지)/.test(z),L(`w_claymore a_plate g_iron r_power`)],[(t,l)=>l==1,L(`w_knight st_star h_guard of_book2`)],[(t,l,z)=>!l&&/^거친 땅/.test(z),L(`bw_elven h_sylv ${SWAP?'g_star':'g_sylv'} a_mail`)],
  [(t,l,z)=>!l&&/^화염의 섬/.test(z),L(`w_dagger of_orb2 a_robe h_star`)],[(t,l,z)=>!l&&/^불모의 사막/.test(z),L(`w_leaf sh_kite h_iron e_copper r_guard`)],[(t,l)=>l==2,L(`w_claymore st_elder g_guard b_guard b_star`)]];
const pct=typeof location!='undefined'?Math.min(100,Math.max(0,+(/[?&]areadrop=([\d.]+)/.exec(location.search)||[])[1]||0)):0;
/* 한 마리를 잡았을 때: 떨어질 장비 이름이나 null. r: 0 이상 1 미만의 난수를 주는 함수 */
function area(type,lay,zone,r,p=pct){if(!p||r()>=p/100)return null;const a=AREA.find(a=>a[0](type,lay||0,zone||''));return a?a[1][Math.floor(r()*a[1].length)]:null}
const api={on,LIST,TOWER,AREA,area,areaPct:pct,group:k=>OF.get(base(k))||null,allow,
  /* 게임이 부르는 검사: 꺼져 있으면 언제나 통과. 서버는 불러온 뒤 GEAROPEN.on = true 로 켠다 */
  ok:(k,how)=>!api.on||allow(k,how)};
if(typeof module!='undefined'&&module.exports)module.exports=api;else root.GEAROPEN=api;
})(typeof window!='undefined'?window:globalThis);
