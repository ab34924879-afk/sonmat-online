(()=>window.__qa(`(()=>{const o={maxlv:MAXLV,cap:ENH_CAP};const kill1=t=>kill(QA.G.mk(t,P.x+1,P.y));
P.cls='elf';P.clsLv=10;
P.lv=36;P.xp=0;const k0=[];for(let i=0;i<3;i++){P.xp=xpNext()-1;kill1('igolem');k0.push([P.lv,P.xp])}o.step=k0;
P.lv=37;P.xp=xpNeed(37)+xpNeed(38)+xpNeed(39)+5;kill1('igolem');o.overflow=[P.lv,P.xp];
P.lv=39;P.xp=12345;kill1('igolem');o.lv39_oldxp=[P.lv,P.xp];
P.lv=45;P.xp=777;kill1('igolem');o.lv45=[P.lv,P.xp,xpNext()===Infinity];try{hud&&hud()}catch(e){};
o.mxp={i:MT.igolem.xp,f:MT.fwolf.xp,e:MT.fcexec.xp,q:MT.iqueen.xp};
P.lv=39;P.xp=0;
const E=(id,e,sk,bl,n)=>{let mx=0,gone=0,used=0,cap=0;for(let i=0;i<n;i++){INV.eq.w=null;INV.eq.a=null;const s=ITEMS[id].slot;INV.eq[s]=e?id+'+'+e:id;EN.ref={eq:s};EN.scroll=true;EN.safe=false;const b=CONS[sk].get();if(b<1)CONS[sk].add(5);const b2=CONS[sk].get();enhance(bl);const r=INV.eq[s];if(!r){gone++;continue}const v=+(r.split('+')[1]||0);mx=Math.max(mx,v);if(b2-CONS[sk].get())used++;}return{from:e,max:mx,gone,used,n}};
o.enh={bow:[0,1,2,3,7,9].map(e=>E('bw_elven',e,'enh',false,100)),bowB:[0,1,2,3,7].map(e=>E('bw_elven',e,'benh',true,100)),arm:[0,2,3,9].map(e=>E('a_sylph',e,'aenh',false,100)),armB:[0,2,3].map(e=>E('a_sylph',e,'baenh',true,100))};
INV.eq.r1='r_spring';EN.ref={eq:'r1'};EN.scroll=true;const jb=CONS.jenh.get();CONS.jenh.add(1);enhance(false);o.acc=[INV.eq.r1,CONS.jenh.get()-jb];
o.bossSafe=Object.values(MT).filter(t=>t.boss&&t.loot&&t.loot.some(l=>l[0]=='wsafe')).length;
const pool={},n=60000;const T={...MT.igolem};let got=0;for(let i=0;i<n*4;i++){const k=OPTDROP.rare(T);if(k){got++;pool[k]=1}}const T4={...MT.fwolf};let g4=0,p4={};for(let i=0;i<n*4;i++){const k=OPTDROP.rare(T4);if(k){g4++;p4[k]=(p4[k]||0)+1}}
o.rare36={rate:got/(n*4),kinds:Object.keys(pool).length,ex:Object.keys(pool).slice(0,40)};o.rare40={rate:g4/(n*4),kinds:Object.keys(p4).length};
const L=OPTDROP.boss(MT.tgolem);o.tgolem={n:L.length,anyGear:1-L.filter(l=>!CONS[l[0]]).reduce((a,l)=>a*(1-l[1]),1),avgGear:L.filter(l=>!CONS[l[0]]).reduce((a,l)=>a+l[1],0)};
o.usable={elf:L.filter(l=>ITEMS[l[0]]&&(!ITEMS[l[0]].cls||ITEMS[l[0]].cls=='elf')).reduce((a,l)=>a+l[1],0)};
const cost=Object.values({w:'bw_elven',h:'h_sylv',a:'a_sylph',g:'g_sylv',b:'b_elf',s:'s_cotton',p:'p_leather',c:'c_wander'}).map(k=>ITEMS[k].price);o.elfSet=cost.reduce((a,b)=>a+b,0);o.enhCost=60*3*8;
P.lv=39;P.xp=0;INV.eq.w='bw_elven+3';P.nm=P.nm||'검수';save();const bx=readBox().slots[SLOT];o.saved={lv:bx.lv,xp:bx.xp,keys:Object.keys(bx).slice(0,60),enhField:bx.enh,w:bx.inv&&bx.inv.eq&&bx.inv.eq.w};
return o})()`))()
