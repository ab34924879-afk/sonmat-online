import asyncio,json
from playwright.async_api import async_playwright
import sys
FIX=len(sys.argv)>1
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
    for nm,build,cls,lv,vp,touch in(('pc','huntguide653','mage',35,(1280,800),False),('ph','huntlaunch39','elf',39,(844,390),True),('r4','huntpaths4','elf',31,(1000,720),False)):
      c=await b.new_context(viewport={'width':vp[0],'height':vp[1]},has_touch=touch,is_mobile=touch); pg=await c.new_page(); errs=[]
      pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
      async def rt(r):
        if 'huntboard.js' in r.request.url and FIX:
          t=open('/home/claude/w655/'+r.request.url.split('8125/')[1].split('?')[0]).read(); a='if(guideEnabled)installGuide();'
          await r.fulfill(body=t.replace(a,"if(guideEnabled)document.addEventListener('DOMContentLoaded',installGuide);"),content_type='text/javascript; charset=utf-8'); return
        await (r.continue_() if r.request.url.startswith(('http://127.0.0.1:8125','data:','blob:')) else r.abort())
      await pg.route('**/*',rt)
      await pg.goto(f'http://127.0.0.1:8125/qa/play.html?build={build}&srv=local&cls={cls}&lv={lv}&enh=3&gfx=2&drsmin=1',wait_until='commit')
      await pg.wait_for_function('window.QA&&QA.G&&QA.G.started',timeout=240000); await pg.wait_for_timeout(2500)
      o={'build':build}
      o['board']=await pg.evaluate("""__qa(`(()=>{HUNTBOARD.open(NPCS.find(n=>n.kind=='hunt'&&n.name=='붉은모래 마을'));const e=[...document.querySelectorAll('#huntOv .hbR')].slice(-1)[0].innerText.replace(/\\\\n+/g,' | ');closeUI();return e})()`)""")
      if build!='huntpaths4':
        await pg.evaluate("QA.G.place(630.5,632.5,2)"); await pg.wait_for_timeout(2500)
        seq=[]
        B=pg.locator('#r4Direction')
        for i in range(4):
          seq.append(await B.inner_text() if await B.is_visible() else 'hidden')
          bb=(await B.bounding_box()) if await B.count() else None; o['box']=bb
          if not bb: break
          if i==1: await pg.screenshot(path=f'/home/claude/run/r4/g_{nm}.png')
          p0=await pg.evaluate("[QA.G.P.x,QA.G.P.y]")
          await (B.tap() if touch else B.click()); await pg.wait_for_timeout(600)
        o['seq']=seq
        o['moved']=await pg.evaluate("!!QA.G.P.mv")
        o['dk']=await pg.evaluate("({dk:(document.getElementById('dkXp')||{}).textContent,lv:(document.getElementById('lv')||{}).textContent,dock:document.body.classList.contains('dock')})")
      else:
        o['boardAll']=await pg.evaluate("__qa(`HUNTBOARD.area('tower2').mobs`)")
      o['errs']=errs; print(json.dumps(o,ensure_ascii=False)); await c.close()
    await b.close()
asyncio.run(main())
