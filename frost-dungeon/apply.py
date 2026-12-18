#!/usr/bin/env python3
"""서리 던전 (3 floors) + 얼어붙은 숲 동쪽 확장 + 9 new monsters, and 서리 여왕 moved to the 3층 boss hall.
usage: python3 apply.py path/to/index.html
Reads world.js and mdef.js from this folder. Edits the file in place and keeps a .bak copy.
Every anchor must be found exactly once, otherwise nothing is written."""
import sys, os, re
p = sys.argv[1]
s = open(p, encoding='utf8').read()
here = os.path.dirname(os.path.abspath(__file__))
if 'MDEF.fcraid=' in s or 'const FCV=' in s:
    sys.exit('already applied')
world = open(os.path.join(here, 'world.js'), encoding='utf8').read()
mdef = open(os.path.join(here, 'mdef.js'), encoding='utf8').read()

MT = r"""
/* 서리 던전 monsters (b315). 1층 Lv47~50, 2층 Lv51~54, 3층 Lv55~58; 서리 여왕 now waits at the bottom (Lv60) */
{const FD=(o)=>Object.assign({xp:0,frost:1,pot:.6,resp:26,aggro:5.5,cd:1.4},o);
  MT.fcraid=FD({name:'눈굴 약탈자',lv:47,hp:900,atk:232,def:40,gold:[230,370],spd:2.2,aggro:6,cd:1.2,h:46});
  MT.fcsham=FD({name:'눈굴 주술사',lv:48,hp:860,atk:236,def:30,gold:[235,380],spd:1.7,aggro:6.5,cd:1.8,h:48,ranged:5.5,bolt:true});
  MT.fcbers=FD({name:'곰가죽 광전사',lv:50,hp:1080,atk:258,def:44,gold:[250,400],spd:1.9,cd:1.6,resp:28,h:56});
  MT.fcminer=FD({name:'수정에 먹힌 광부',lv:51,hp:1020,atk:262,def:46,gold:[255,410],spd:1.6,cd:1.5,h:50});
  MT.fcauto=FD({name:'서리 장인 자동인형',lv:52,hp:1150,atk:266,def:62,gold:[265,420],spd:1.4,cd:1.8,resp:28,h:54});
  MT.fcward=FD({name:'광맥 감독관',lv:54,hp:1200,atk:280,def:58,gold:[280,440],spd:1.8,aggro:6,cd:1.5,resp:28,h:60});
  MT.fcguard=FD({name:'여왕의 근위병',lv:55,hp:1260,atk:288,def:68,gold:[290,460],spd:1.7,cd:1.5,resp:28,h:60});
  MT.fcpriest=FD({name:'서리 사제',lv:56,hp:1100,atk:296,def:40,gold:[300,470],spd:1.6,aggro:6.5,cd:1.8,h:54,ranged:6,bolt:true});
  MT.fcexec=FD({name:'빙결 처형자',lv:58,hp:1640,atk:318,def:66,gold:[340,520],spd:1.3,cd:2.0,resp:34,h:68,pot:.75});
  Object.assign(MT.iqueen,{lv:60,hp:6400,atk:330,def:62,gold:[1900,3000]})}
"""

SPAWN = r"""
/* 서리 던전 monsters: each floor keeps its own people, none of them within sight of a stairway; 서리 여왕 sits on her throne in the 3층 hall */
{for(const m of mobs)if(m.lay==null)m.lay=0;swapTiles(4);const FST=[FU1,FD1,FU2,FD2,FU3],FF=(f,x,y)=>fcvR(x,y)==f&&FST.every(S=>Math.hypot(x-S.x-.5,y-S.y-.5)>4.5)&&Math.hypot(x-FQ.x,y-FQ.y)>7.5;
  addMobs('fcraid',(x,y)=>FF(1,x,y),10);addMobs('fcsham',(x,y)=>FF(1,x,y),6);addMobs('fcbers',(x,y)=>FF(1,x,y)&&y>15,6);
  addMobs('fcminer',(x,y)=>FF(2,x,y),9);addMobs('fcauto',(x,y)=>FF(2,x,y)&&y<40,7);addMobs('fcward',(x,y)=>FF(2,x,y)&&y>20,5);
  addMobs('fcguard',(x,y)=>FF(3,x,y),7);addMobs('fcpriest',(x,y)=>FF(3,x,y),5);addMobs('fcexec',(x,y)=>FF(3,x,y)&&Math.hypot(x-FQ.x,y-FQ.y)>8,2);
  {const x=FQ.x,y=FQ.y;mobs.push({type:'iqueen',t:MT.iqueen,x,y,hx:x,hy:y,hp:MT.iqueen.hp,st:'idle',wt:1,tx:x,ty:y,cd:0,fl:0,dead:false,die:0,resp:0,face:1,ph:0,aggro:false,lunge:0})}
  for(const m of mobs)if(m.lay==null){m.lay=4;m.pk=1;m.x+=PKD;m.hx+=PKD}swapTiles(4)}
window.FROSTDUN={entrance:()=>DLAY==4?{x:FCE.x+1.2,y:FCE.y+2.8}:null};
"""

DPORT = r"""/* 서리 던전 stairs */
DPORT.push({fl:0,x:FCE.x+.5,y:FCE.y+.5,tx:FU1.x-.5,ty:FU1.y+2.6,nm:FCN[0],lay:4,col:'#8fe4ff'},{fl:4,x:FU1.x+.5,y:FU1.y+.5,tx:FCE.x+1.2,ty:FCE.y+2.8,nm:'지상 (얼어붙은 숲)',lay:0,col:'#8fe4ff'},
  {fl:4,x:FD1.x+.5,y:FD1.y+.5,tx:FU2.x-.5,ty:FU2.y-2.2,nm:FCN[1],lay:4,col:'#ff8ae0'},{fl:4,x:FU2.x+.5,y:FU2.y+.5,tx:FD1.x+2.2,ty:FD1.y-1,nm:FCN[0],lay:4,col:'#8fe4ff'},
  {fl:4,x:FD2.x+.5,y:FD2.y+.5,tx:FU3.x-.5,ty:FU3.y+2.6,nm:FCN[2],lay:4,col:'#ffd27a'},{fl:4,x:FU3.x+.5,y:FU3.y+.5,tx:FD2.x+1.2,ty:FD2.y+2.4,nm:FCN[1],lay:4,col:'#ff8ae0'});
function dunStep(){"""

MINI = r"""/* 서리 던전 minimap: its three floors only, fitted to the frame */
const mmFcv=document.createElement('canvas'),FMM={uc:0,vc:0,s:1};function buildMiniFcv(){const c0=DLAY;if(c0!=4){if(c0)swapTiles(c0);swapTiles(4)}try{buildMiniFcv0()}finally{if(c0!=4){swapTiles(4);if(c0)swapTiles(c0)}}}
function buildMiniFcv0(){let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of RQ4){const i=q%N,j=(q/N)|0;if(T[q]==CAVE)continue;u0=Math.min(u0,i-j);u1=Math.max(u1,i-j+1);v0=Math.min(v0,i+j);v1=Math.max(v1,i+j+2)}
  FMM.uc=(u0+u1)/2;FMM.vc=(v0+v1)/2;FMM.s=Math.min(138/(u1-u0),140/(v1-v0));const k=MK,{uc,vc,s:s2}=FMM;mmFcv.width=mmBase.width;mmFcv.height=mmBase.height;const b=mmFcv.getContext('2d');b.setTransform(1,0,0,1,0,0);b.fillStyle='#04070c';b.fillRect(0,0,mmFcv.width,mmFcv.height);
  b.setTransform(s2*k,s2/2*k,-s2*k,s2/2*k,(-uc*s2+75)*k,(-vc*s2/2+40)*k);
  for(const q of RQ4){const i=q%N,j=(q/N)|0;if(T[q]==CAVE)continue;const f=fcvR(i+.5,j+.5),h=(hash(i*3+1,j*7+2)-.5)*.18,c=f==1?[150,176,190]:f==2?[150,112,160]:[176,190,206];b.fillStyle=`rgb(${c.map(v=>Math.round(v*(1+h))).join(',')})`;b.fillRect(i-.02,j-.02,1.04,1.04)}
  for(const[S,col]of[[FU1,'#ffe8a0'],[FD1,'#8fe4ff'],[FU2,'#ffe8a0'],[FD2,'#8fe4ff'],[FU3,'#ffe8a0'],[FQ,'#ff8a70']]){b.fillStyle=col;b.fillRect(S.x-.6,S.y-.6,2.2,2.2)}
  b.setTransform(k,0,0,k,0,0);const lab=(t,x,y)=>{const a=(x-y-uc)*s2+75,c=(x+y-vc)*s2/2+40;b.font='bold 7px "Gowun Dodum",sans-serif';b.textAlign='center';b.lineWidth=2;b.strokeStyle='#000d';b.strokeText(t,a,c);b.fillStyle='#d8eef8';b.fillText(t,a,c)};
  lab('1층',189,19);lab('2층',167,28);lab('3층',146,24);b.strokeStyle='#3a2a12';b.lineWidth=2;b.strokeRect(1,1,148,78);b.strokeStyle='#e8c060';b.lineWidth=.8;b.strokeRect(1.6,1.6,146.8,76.8)}
const mmSdn=document.createElement('canvas'),SMM={uc:0,vc:0,s:1};"""

MOUTH = open(os.path.join(here, 'mouth.js'), encoding='utf8').read()

E = [
 # world: the east lobe, the cave mouth and the three dungeon floors, right after the 솔빛 던전 layer
 ("LAYS[3]={M:SDN,RQ:RQ3,AT:SDT,AO:SDO,G:null,LM:null};", "LAYS[3]={M:SDN,RQ:RQ3,AT:SDT,AO:SDO,G:null,LM:null};\n" + world.rstrip('\n')),
 # 43: the solid rock mass behind the cave mouth (drawn with the stair, never on its own)
 (None, None),
 ("if(!o||o==5||o==6||o==10||o==27||o==30||DLAY&&!LAYS[DLAY].M[id(i,j)])continue;", "if(!o||o==5||o==6||o==10||o==27||o==30||o==43||DLAY&&!LAYS[DLAY].M[id(i,j)])continue;"),
 # zone names
 ("if(!DLAY&&Math.hypot(x-SE.x-.5,y-SE.y-.5)<3.5)return'솔빛 던전 입구';", "{const f=fcvF(x,y);if(f)return FCN[f-1]}if(!DLAY&&Math.hypot(x-FCE.x-.5,y-FCE.y-.5)<5)return'서리 던전 입구';if(!DLAY&&Math.hypot(x-SE.x-.5,y-SE.y-.5)<3.5)return'솔빛 던전 입구';"),
 ("dIKL(x,y)<5.8?'빙결 호수':y<IKV.y-12?'얼어붙은 숲':'서리 설원'", "dIKL(x,y)<5.8?'빙결 호수':y<IKV.y-12||x>176?'얼어붙은 숲':'서리 설원'"),
 # dungeon music on all three floors
 ("/던전 [12]층|탑 \\d+층/", "/던전 [123]층|탑 \\d+층/"),
 # save position, random teleport, return scroll
 ("DLAY==3?{x:SE.x+2.6,y:SE.y+2.4}:", "DLAY==4?{x:FCE.x+1.2,y:FCE.y+2.8}:DLAY==3?{x:SE.x+2.6,y:SE.y+2.4}:"),
 ("const FL=DLAY==1?dunR:DLAY==3?sdnR:towF", "const FL=DLAY==1?dunR:DLAY==3?sdnR:DLAY==4?fcvR:towF"),
 ("const onIsl=!DLAY&&P.x>=0", "const onIsl=DLAY==4?2:!DLAY&&P.x>=0"),
 ("if(!sp)sp={x:C+1.5,y:C+2.5};\n  P.ret--;", "if(DLAY==4)sp=tw;else if(!sp)sp={x:C+1.5,y:C+2.5};\n  P.ret--;"),
 # stairs
 ("function dunStep(){", DPORT),
 # cave darkness: a deep cold blue
 ("const dk=(P.y>=63+WS&&P.x<63+WS)||DLAY==3?1:0;", "const dk=(P.y>=63+WS&&P.x<63+WS)||DLAY==3||DLAY==4?1:0;"),
 ("ctx.fillStyle=DLAY==3?`rgba(10,22,20,${.42*darkK})`:", "ctx.fillStyle=DLAY==4?`rgba(6,14,34,${.4*darkK})`:DLAY==3?`rgba(10,22,20,${.42*darkK})`:"),
 # minimap
 ("const mmSdn=document.createElement('canvas'),SMM={uc:0,vc:0,s:1};", MINI),
 ("buildMiniTow();buildMiniSdn()}", "buildMiniTow();buildMiniSdn();buildMiniFcv()}"),
 ("mx.drawImage(inD==3?mmSdn:", "mx.drawImage(inD==4?mmFcv:inD==3?mmSdn:"),
 ("const MM=inD==3?SMM:", "const MM=inD==4?FMM:inD==3?SMM:"),
 # 서리 여왕 leaves the surface throne
 ("{const x=IKT.x,y=IKT.y+2.6;mobs.push({type:'iqueen',t:MT.iqueen,x,y,hx:x,hy:y,hp:MT.iqueen.hp,st:'idle',wt:1,tx:x,ty:y,cd:0,fl:0,dead:false,die:0,resp:0,face:1,ph:0,aggro:false,lunge:0})}",
  "/* b315: 서리 여왕 has left this throne for 서리 던전 3층 (spawned with the dungeon floors) */"),
 ("'섬 맨 북쪽 왕좌에는 서리 여왕이 앉아 있소. 하루 세 번 깨어난다 하오.'", "'서리 여왕은 북쪽 왕좌를 비우고 동쪽 얼어붙은 숲 끝, 서리 던전 맨 아래층으로 내려갔소. 하루 세 번 깨어난다 하오.','동쪽 숲 끝의 동굴이 서리 던전 입구요. 1층은 눈굴 부족, 2층은 수정 광맥, 3층은 여왕의 궁정이니 단단히 채비하시오.'"),
 # monster stats, spawns, skills, minions, voices, models
 ("/* 솔빛 던전 boss (Lv25): the crystal-grown guardian the miners woke and fled from */", MT.strip('\n') + "\n/* 솔빛 던전 boss (Lv25): the crystal-grown guardian the miners woke and fled from */"),
 ("  for(const m of mobs)if(m.lay==null){m.lay=3;m.pk=1;m.x+=PKD;m.hx+=PKD}swapTiles(3)}", "  for(const m of mobs)if(m.lay==null){m.lay=3;m.pk=1;m.x+=PKD;m.hx+=PKD}swapTiles(3)}" + SPAWN.rstrip('\n')),
 ("const MSK={", "const MSK={fcraid:['charge','mark'],fcsham:['volley','mark'],fcbers:['charge','slam','leap'],fcminer:['slam','poison'],fcauto:['charge','slam'],fcward:['slam','charge'],fcguard:['charge','mark'],fcpriest:['volley','nova','mark'],fcexec:['slam','charge','nova'],"),
 ("const MINION={", "const MINION={iqueen:'fcguard',"),
 ("const VO0={", "const VO0={fcraid:['small',170],fcsham:['spirit',150],fcbers:['beast',190],fcminer:['crystal',120],fcauto:['metal',90],fcward:['big',100],fcguard:['metal',120],fcpriest:['spirit',190],fcexec:['big',60],"),
 ("const ALIAS2D={", mdef.rstrip('\n') + "\nconst ALIAS2D={fcraid:'orca',fcsham:'gsham',fcbers:'orcw',fcminer:'zombie',fcauto:'rgolem',fcward:'warden',fcguard:'warden',fcpriest:'wraith',fcexec:'ggrd',"),
 # the cave mouth is drawn with its stair
 ("function drawStairs(o,i,j,X,Y){", MOUTH.lstrip('\n') + "function drawStairs(o,i,j,X,Y){"),
 # in 서리 던전 the hall columns are rimed slate, not the ivy-grown ruin columns of the surface
 ("else if(o==3){const s=PILLARS[Math.floor(h*3)];", "else if(o==3&&DLAY==4)drawIcePillar(X,Y,h);else if(o==3){const s=PILLARS[Math.floor(h*3)];"),
 # 서리 왕국 people stand above 서리 던전 3층: inside the dungeon they are neither drawn nor reachable
 ("for(const n of NPCS)if(!n.inside)list.push({d:n.x+n.y,k:4,e:n});", "for(const n of NPCS)if(!n.inside&&!npcOff(n))list.push({d:n.x+n.y,k:4,e:n});"),
 ("for(const n of NPCS)drawNPCLabel(n);", "for(const n of NPCS)if(!npcOff(n))drawNPCLabel(n);"),
 ("let b=null,bd=2.2;for(const n of NPCS){", "let b=null,bd=2.2;for(const n of NPCS){if(npcOff(n))continue;"),
 ("let b=null,bd=28;for(const n of NPCS){", "let b=null,bd=28;for(const n of NPCS){if(npcOff(n))continue;"),
]
# SOL: matched by pattern (its contents may change between builds)
m = re.findall(r"const SOL=\[[0-9,]*\];", s)
if len(m) != 1: sys.exit('SOL anchor found %d times; nothing changed' % len(m))
E[1] = (m[0], m[0] + "SOL[43]=1;")
for a, b in E:
    n = s.count(a)
    if n != 1: sys.exit('anchor %r found %d times; nothing changed' % (a[:60], n))
for a, b in E:
    s = s.replace(a, b, 1)

# drawStairs: the surface mouth of 서리 던전 gets its rock mass, and every stair on that layer glows ice-blue instead of violet
i0 = s.index('function drawStairs(o,i,j,X,Y){'); i1 = s.index('\n', s.index("ctx.restore()}", s.index("▲ 위층", i0)))
f = s[i0:i1]
f = f.replace("t=time,over=i==DK.x&&j==DK.y;", "t=time,over=i==DK.x&&j==DK.y,ic=DLAY==4||(!DLAY&&i==FCE.x&&j==FCE.y);", 1)
f = f.replace("    /* stone rim */", "    if(ic&&!DLAY)drawFrostMouth(P3,t);\n    /* stone rim */", 1)
SW = {'190,130,255':'120,215,255','120,60,220':'60,150,230','60,20,120':'20,70,130','215,180,255':'180,240,255','225,200,255':'210,245,255','160,100,255':'110,200,255','170,110,255':'120,210,255','190,140,255':'140,225,255'}
out = []; k = 0
for mm in re.finditer('|'.join(re.escape(x) for x in SW), f):
    a = mm.start(); q = max(f.rfind("'", 0, a), f.rfind('`', 0, a))
    rep = ("${ic?'%s':'%s'}" if f[q] == '`' else "'+(ic?'%s':'%s')+'") % (SW[mm.group()], mm.group())
    out.append(f[k:a]); out.append(rep); k = mm.end()
out.append(f[k:]); f = ''.join(out)
# on the frost stairs the portal swirl gives way to a plain dim cold glow from below: natural rock, not magic
for a_, b_ in [("for(let r=0;r<3;r++){const ph=(t*.8+r/3)%1;", "if(!ic)for(let r=0;r<3;r++){const ph=(t*.8+r/3)%1;"),
               ("+',.55)','rgba('+(ic?'60,150,230'", "+(ic?',.2)':',.55)'),'rgba('+(ic?'60,150,230'"),
               ("(1-ph)*.9})", "(1-ph)*(ic?.3:.9)})"),
               ("'160,100,255')+'',.45]", "'160,100,255')+'',ic?.22:.45]"),
               ("lin(ctx,X,Y-HH*2,X,Y+HH*2,['#8a8494','#5a5664'])", "lin(ctx,X,Y-HH*2,X,Y+HH*2,ic?['#6e7176','#44474c']:['#8a8494','#5a5664'])")]:
    assert f.count(a_) == 1, a_
    f = f.replace(a_, b_, 1)
s = s[:i0] + f + s[i1:]

open(p + '.bak', 'w', encoding='utf8').write(open(p, encoding='utf8').read())
open(p, 'w', encoding='utf8').write(s)
print('applied %d edits to %s' % (len(E) + 1, p))
