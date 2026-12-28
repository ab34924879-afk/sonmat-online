/* 지금 시험 서버의 파티 자격(reward.js: 참여 시간)이 교대 휴식, 버프, 몸빵, 회복을 어떻게 세는지 진짜 방(room.js)에서 확인. node elig.test.js */
const Room=require('./room'),Char=require('./char'),R=new Room({test:true,store:{save(){}}}),mk=(u,cls,i)=>{const d=Char.fresh({nm:u,lv:35,cls,eq:{w:{knight:'w_knight',mage:'st_star',elf:'bw_elven'}[cls],a:'a_mail'}});for(const b of Object.keys(require('./gen/char').BOOK||{}))d.learn.push(b);d.pos={x:415+i,y:261,lay:0};const h=R.join(u,{},new Char(u,0,d));h.conn={};return h},H=[mk('k','knight',0),mk('m','mage',1)];
R.social(H[0],{pi:'m',pit:1});R.social(H[1],{pa:'k'});const m=H[1],out=[];const run=(s,f)=>{for(let i=0;i<s*30;i++){R.tick();if(f&&i%30===0)f()}},el=()=>m.joined()>=5;
run(60,()=>m.joinIn());let t=0;while(el()&&t<999){run(1);t++}out.push(['계속 싸운 뒤 쉬면 자격이 끝나는 시간(초)',t]);
run(40);run(300,()=>{if(R.tickN%900<30)m.joinIn()});out.push(['30초에 한 번 툭 치기: 자격',el()]);
run(40);run(20,()=>{m.V.mp=m.V.mp;m.lost=0;R.social(m,{hl:{u:'k',n:50}})});out.push(['가득 찬 파티원에게 되풀이 회복: 자격',el()]);
run(40);run(20,()=>{H[0].lost=60;H[0].hpP=50;m.tk&&m.tk.clear();R.social(m,{hl:{u:'k',n:50}})});out.push(['다친 파티원 회복: 자격',el()]);
run(40);let c={};run(60,()=>{for(const k of['sk:haste','sk:bless','j2:bless','sk:star','sk:shield','sk:armor','sk:guard']){const w=m.V.cast(k,'k',H[0].P.x,H[0].P.y);c[k]=w||'씀'}});out.push(['버프를 걸기만 하기: 자격',el(),JSON.stringify(c)]);
run(40);H[0].act=H[0].act;m.act=-99;run(20,()=>m.joinIn(1));out.push(['맞기만 함(엔진이 부르는 조건은 15초 안에 스스로 싸웠을 때만): 참여 시간',Math.round(m.joined())]);
for(const o of out)console.log(...o);
