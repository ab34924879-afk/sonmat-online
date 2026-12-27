# extended LOCAL runner: patches the game text in memory only (route interception); repo files untouched
import asyncio,json,sys,time,hashlib
from playwright.async_api import async_playwright
plan=json.load(open(sys.argv[1])); out=sys.argv[2]; budget=int(sys.argv[3])
import os
BID='huntpaths4' if plan.get('base')=='r4' else 'huntpaths3'
R='/home/claude/r4/qa/build/huntpaths3/'
R4='/home/claude/r4/qa/build/huntpaths4/'
h=open((R4 if BID=='huntpaths4' else R)+'game.txt',encoding='utf-8').read()
if BID=='huntpaths4': h=h.replace('huntpaths4','huntpaths3')
BASE=plan.get('base','r6')
if BASE in('main653','r20','main655','main657'):
  i=h.index("(()=>{if(window.SONMAT_TEST!==true||window.QA_SRV!=='local'||window.QA_BUILD?.id!=='huntpaths3'"); blk=h[i:h.index('</script>',i)]
  g=open('/home/claude/run/'+BASE+'.html' if BASE.startswith('main') else '/home/claude/run/merge/r20.html',encoding='utf-8').read(); k=g.rindex('</body>')
  blk=blk.replace("({drink,drinkMp,drinkAnti,SKSHOP","({drink,drinkMp,drinkAnti,SKSHOP").replace("atkCdP,staffSP,spW,baseAtk,commonBoltDice,spellBonus,mpTickMax,mageRecoveryStep,GROWTH","atkCdP,spW:()=>0,baseAtk,spellBonus,GROWTH")
  h=g[:k]+'<script>\n'+blk+'</script>\n'+g[k:]
def sw(a,b):
  global h
  assert h.count(a)==1,(h.count(a),a); h=h.replace(a,b)
sw("function launch(mode){if(run)return;","""window.__X={H,G,I,P,A,res:()=>results,go:(pl,sec)=>{renderThrottle(true);results=[];goalSeconds=sec;plan=pl;caseIndex=0;G.place(P.x,P.y,0);arena=G.arena(7);prep(...plan[0])},opt:{}};
function launch(mode){if(run)return;""")
sw("function prep(c,e,lv,type,trial='R6',stage='full',seed=20261228,policy='base',distance=5.4,night=false){window.CG_TRIAL=trial;",
"function prep(c,e,lv,type,trial='R6',stage='full',seed=20261228,policy='base',distance=5.4,opt={}){const night=opt.night;window.__X.opt=opt;window.CG_TRIAL=trial;")
sw("G.stop();DAYNIGHT.set(night?5400:1800);","G.stop();DAYNIGHT.set(opt.night?5400:1800);DAYNIGHT.update&&DAYNIGHT.update();")
sw("if(r.t>goalSeconds+170||performance.now()-r.real>180000)","if(r.t>goalSeconds+170||performance.now()-r.real>400000)")
sw("mp:P.mp,hpP0","mp:P.mp,hpP0") if h.count("mp:P.mp,hpP0")==1 else None
sw("mob:r.type,mobName:","opt:window.__X.opt,mob:r.type,mobName:")

sw("G.place(arena.x,arena.y);if(P.dead)G.revive();G.place(arena.x,arena.y);","if(opt.field){const a=opt.field==='old'?{x:opt.x,y:opt.y}:H.getArea(opt.field);arena={x:a.x,y:a.y}}else if(opt.def)arena=opt.def;const LY=opt.field?(opt.lay??2):0;G.place(arena.x,arena.y,LY);if(P.dead)G.revive();G.place(arena.x,arena.y,LY);if(opt.field)for(const m of G.mobs)if(!m.pk&&(m.lay||0)===(opt.lay??2)&&!m.t.boss)Object.assign(m,{dead:false,x:m.hx,y:m.hy,hp:m.t.hp,st:'idle',aggro:false,act:null,cd:0,resp:0});")
sw("function spawn(r){","""function spawn(r){if(__X.opt.field){const LAYF=__X.opt.lay??2;const f=__X.opt.field,D=m=>G.dist(P,m),L=G.mobs.filter(m=>!m.pk&&!m.dead&&(m.lay||0)===LAYF&&!m.t.boss&&!m.t.guard&&(!__X.opt.los||m.aggro&&D(m)<9||D(m)<(__X.opt.see||13.5)&&I.los(P.x,P.y,m.x,m.y))),ag=L.filter(m=>m.aggro&&D(m)<9).sort((a,b)=>D(a)-D(b)),c=ag.length?ag:L.filter(m=>(f==='old'?Math.hypot(m.hx-arena.x,m.hy-arena.y)<(__X.opt.rad||34)&&(!__X.opt.only||[].concat(__X.opt.only).includes(m.type)):m.huntPath===f)).sort((a,b)=>D(a)-D(b));r.wait=r.wait||0;if(!c.length){r.wait+=.5;r.next=r.t+.5;if(!P.mv){const w=__X.opt.roam?G.mobs.filter(m=>!m.pk&&!m.dead&&(m.lay||0)===LAYF&&[].concat(__X.opt.only).includes(m.type)&&Math.hypot(m.hx-arena.x,m.hy-arena.y)<__X.opt.rad).sort((a,b)=>D(a)-D(b))[Math.floor(r.wait/6)%4]:null;const t=w||arena;P.mv={x:t.x+(r.wait%4<2?0:3),y:t.y+(r.wait%8<4?0:3)}}return}const m=c[0];r.types=r.types||{};r.types[m.type]=(r.types[m.type]||0)+1;if(!r.firstMob)r.firstMob={type:m.type,hp:m.hp,night:!!DAYNIGHT.night};r.m=m;r.spawnAt=r.t;r.phase='fight';G.target=m;G.hold(m);return}""")
sw("if(G.mobs.some(m=>!m.qa&&!m.pk&&!m.dead&&m.aggro&&G.dist(P,m)<9))","if(__X.opt.field){const n=G.mobs.reduce((s,m)=>s+(!m.pk&&!m.dead&&m.aggro&&G.dist(P,m)<9?1:0),0);r.ag=(r.ag||0)+n*dt;r.agMax=Math.max(r.agMax||0,n)}else if(G.mobs.some(m=>!m.qa&&!m.tmp&&!m.pk&&!m.dead&&m.aggro&&G.dist(P,m)<9))")
sw("opt:window.__X.opt,mob:r.type,","opt:window.__X.opt,wait:r.wait,types:r.types,agAvg:r.ag/r.t,agMax:r.agMax,mob:__X.opt.field?'F:'+__X.opt.field:r.type,")
sw("m.dead){r.kills++;","m.dead){r.kills++;r.xpT=(r.xpT||0)+P.xp;")
sw("r.next=r.t+3}}","r.next=r.t+(__X.opt.field?0:3)}}")
sw("mobName:(H.profiles","xpT:r.xpT,mobName:(H.profiles")
# ---- start MP control, book skill, world trimming (test memory only)
sw("P.mp=G.maxMp();G.stop()","P.mp=opt.mp0!=null?opt.mp0:G.maxMp();if(opt.blink)P.learn.push('sk:blink');if(opt.pot3){P.pot3=opt.pot3;P.pot2=300}if(opt.noset){__qa(\"(()=>{for(const k of['guard','sylv','star'])delete SETS[k][4]})()\");P.hp=G.maxHp();P.mp=G.maxMp()}if(!window.__trim&&!opt.keep&&opt.lay!==0){window.__trim=1;__qa(\"(()=>{const k=mobs.filter(m=>m.lay==2&&towF(m.hx-(m.pk?PKD:0),m.hy)==2);mobs.length=0;mobs.push(...k)})()\")}G.stop()")
sw("if(m.dead){r.kills++;","if(m.dead){if(opt_().refill)P.mp=G.maxMp();r.kills++;")
sw("function tick(dt){const r=run;if(!r||!G.started)return;","""const opt_=()=>window.__X.opt;
/* manual-play model: react .25 s after a tell; step out of slams, sidestep charges once locked, back off between shots */
function awayPt(m,L,side){const c=arena,lim=opt_().field?(opt_().rad||9):6.5;let b=null,bs=-1e9;const a0=Math.atan2(P.y-m.y,P.x-m.x);for(let i=0;i<16;i++){const a=a0+i*Math.PI/8,x=P.x+Math.cos(a)*L,y=P.y+Math.sin(a)*L;if(!G.free(x,y,.3,false)||!I.los(P.x,P.y,x,y))continue;const out=Math.max(0,Math.hypot(x-c.x,y-c.y)-lim),others=G.mobs.reduce((s,q)=>s+(!q.pk&&!q.dead&&q!==m&&Math.hypot(q.x-x,q.y-y)<5.6?1:0),0);const s=(side?Math.abs(Math.sin(a-Math.atan2(m.act.dy,m.act.dx)))*4:Math.hypot(x-m.x,y-m.y))-out*2-others*1.5;if(s>bs){bs=s;b={x,y}}}return b}
function go(m,p){if(!p)return false;G.stop();G.target=m;P.pend=null;P.mv=p;return true}
function manual(r,m){const pol=opt_().pol;if(!pol||I.dashBusy()||window.SK40?.busy())return false;const a=m.act,d=G.dist(P,m);r.st=r.st||{slam:0,charge:0,kite:0,blink:0};
  if(a&&a!==r.la){r.la=a;if(a.k==='slam')r.st.slam++;r.dsum=(r.dsum||0);if(a.k==='charge')r.st.charge++}
  if(a&&a.k==='slam'&&a.t>.25&&a.t<a.wind&&d<a.r+.35){if(opt_().blink&&P.mp>=15&&!(P.cds['sk:blink']>0)){G.SKL['sk:blink']().use();r.st.blink++;return true}return go(m,awayPt(m,1.5))}
  if(a&&a.k==='charge'&&a.t>.25&&a.t<a.wind+.35&&!a.hit){if(r.cls==='elf'&&P.learn.includes('sk:evade')&&P.mp>=9&&!(P.cds['sk:evade']>0)&&a.t>a.wind-.3){G.SKL['sk:evade']().use();return true}return go(m,awayPt(m,1.5,true))}
  if(pol==='dodge'||r.cls==='knight')return false;
  if(pol==='reset'){if(r.run){if(d>4.6||r.t-r.run>7)r.run=0;else return go(m,awayPt(m,1.5))}else if(d<1.4&&!a){r.run=r.t;return go(m,awayPt(m,1.5))}}
  const cd=r.cls==='mage'?P.skCd:P.atkCd;
  if(cd>.12&&d<(r.cls==='mage'?6.2:5.6)&&P.shotT<=0&&P.swingT<=0){if(opt_().blink&&d<2&&P.mp>=Math.max(40,G.maxMp()*.25)&&!(P.cds['sk:blink']>0)){const p=awayPt(m,1.5);if(p){const x=p.x-P.x,y=p.y-P.y,L=Math.hypot(x-y,(x+y)/2)||1;P.fx=(x-y)/L;P.fy=(x+y)/2/L;G.SKL['sk:blink']().use();r.st.blink++;return true}}r.st.kite++;return go(m,awayPt(m,1.5))}
  return false}
function tick(dt){const r=run;if(!r||!G.started)return;""")
sw("else if(r.t-r.spawnAt>125){finish('한 마리 시간 초과');return}","else if(r.t-r.spawnAt>(opt_().tl||125)){finish('한 마리 시간 초과');return}\n    else if(manual(r,m)){}")
sw("xpT:r.xpT,","xpT:r.xpT,st:r.st,taken:A.taken,")
sw("m.cd=.5;if(!r.firstMob)","m.cd=.5;if(m.t.boss){m.bossUp=true;m.lastHit=Date.now()}if(!r.firstMob)")
m=json.dumps({**json.load(open(R+'manifest.json')),'sha':hashlib.sha1(b'blob %d\0'%len(h.encode())+h.encode()).hexdigest()})
URL='http://127.0.0.1:'+('8124' if BASE=='r20' else '8126')+'/qa/play.html?'+('space=e12&' if BASE=='r20' else '')+'build=huntpaths3&srv=local&cls=knight&lv=35&enh=3&gfx=2&drsmin=1&r=1'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
    pg=await b.new_page(viewport={'width':480,'height':320})
    async def rt(r):
      u=r.request.url
      if 'huntpaths3/game.txt' in u: await r.fulfill(body=h,content_type='text/plain; charset=utf-8')
      elif 'huntpaths3/manifest.json' in u: await r.fulfill(body=m,content_type='application/json')
      elif u.startswith(('http://127.0.0.1:8126','http://127.0.0.1:8124','data:','blob:')): await r.continue_()
      else: await r.abort()
    await pg.route('**/*',rt); pg.on('pageerror',lambda e:print('PAGEERR',str(e)[:300],flush=True))
    await pg.goto(URL,wait_until='commit'); await pg.wait_for_selector('#cgLivePanel',timeout=240000,state='attached')
    if len(sys.argv)>4: print(json.dumps(await pg.evaluate(open(sys.argv[4]).read()),ensure_ascii=False,indent=1))
    if plan['cases']:
      await pg.evaluate("""a=>{for(const k in a.prof||{}){const q=a.prof[k],b=__X.H.profiles[q.base]||{type:q.base,t:__X.G.MT[q.base]};__X.H.profiles[k]={type:q.type||b.type,t:{...b.t,...q.set}}}__X.go(a.cases,a.sec)}""",plan)
      t=time.time()
      while time.time()-t<budget:
        await asyncio.sleep(3)
        n=await pg.evaluate("__X.res().length")
        if n>=len(plan['cases']): break
    res=await pg.evaluate("({r:__X.res(),e:QA_ERR})"); json.dump(res,open(out,'w'),ensure_ascii=False)
    print(out,len(res['r']),'/',len(plan['cases']),'err',res['e'][:3]); await b.close()
asyncio.run(main())
