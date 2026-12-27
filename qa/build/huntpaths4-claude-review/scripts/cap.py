import asyncio,json,sys
from playwright.async_api import async_playwright
JS=open('/home/claude/run/cap.js').read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
    out={}
    for build in ('huntlaunch39',''):
      c=await b.new_context(viewport={'width':1000,'height':720}); pg=await c.new_page(); errs=[]
      pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
      async def rt(r):
        await (r.continue_() if r.request.url.startswith(('http://127.0.0.1:8125','data:','blob:')) else r.abort())
      await pg.route('**/*',rt)
      u='http://127.0.0.1:8125/qa/play.html?srv=local&cls=elf&lv=39&enh=0&gfx=2&drsmin=1'+('&build='+build if build else '')
      await pg.goto(u,wait_until='commit'); await pg.wait_for_function('window.QA&&QA.G&&QA.G.started',timeout=240000); await pg.wait_for_timeout(1500)
      r=await pg.evaluate(JS); 
      if build:
        await pg.reload(wait_until='commit'); await pg.wait_for_function('window.QA&&QA.G&&QA.G.started',timeout=240000); await pg.wait_for_timeout(1500)
        r['afterReload']=await pg.evaluate("__qa('({lv:P.lv,xp:P.xp,w:INV.eq.w,hp:maxHp(),lvTxt:(document.getElementById(\"lv\")||{}).textContent,dk:(document.getElementById(\"dkXp\")||{}).textContent})')")
      out[build or 'main655']=r; r['errs']=errs; await c.close()
    print(json.dumps(out,ensure_ascii=False,indent=1)); await b.close()
asyncio.run(main())
