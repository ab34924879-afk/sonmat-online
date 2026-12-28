import re,sys,pathlib,json,os
P=pathlib.Path
root=P(__file__).resolve().parent
v=sys.argv[1]
assert v in ('10','11')
html=P('crypt-r'+v+'-stairs-r2.html').read_text()
code=max(re.findall(r'<script>([\s\S]*?)</script>',html),key=len)
page=re.sub(r'<script\b[^>]*>[\s\S]*?</script>|<link[^>]*>','',html)
scripts='fieldfx/flora world/sbridge world/lanes world/newtown world/solbig world/homes world/huntboard world/props world/firenest world/stairs art/crypt659r5/stairs world/daynight mobmove mobsize guard/guards shop/inworld world/clarity world/figclear art/mobs/meta mobart/headtop mobart/mobart sprite/walkcalm sprite/shadowx sprite/herobox sprite/hero-sprites art/field/meta fieldart/fieldart mobfx art/crypt659r'+v+'/crypt'
code=code.replace('buildMini();buildMiniDun();addEventListener','addEventListener').replace("addEventListener('pagehide',()=>{try{if(started)sessionStorage","started=true;window.qa=s=>eval(s);addEventListener('pagehide',()=>{try{if(started)sessionStorage")
for mark,n in [('for(const r of NET.seen()){list.push','visible'),('if(GINIT){const b2Clock','setup'),('if(!made&&GJOB){const J=GJOB','ground'),('/* only monsters near the screen','objects'),('// cloud shadows drifting','actors'),('/* b333 낮과 밤','dark'),('// colour grade: warm','effects')]:
 code=code.replace(mark,'window.tick("'+n+'");'+mark,1)
import subprocess,http.server,time
conf="let seed=12345;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);window.tick=()=>{};sessionStorage.setItem('af-acct','local');sessionStorage.setItem('af-slot',0);let fake=new Proxy(()=>fake,{get:()=>fake});Object.assign(window,{BOOT:fake,QA_ERR:[],SONMAT_TEST:true,QA_BUILD:{id:'huntpaths2'},QA_SRV:'local',QANET:{local:true,blocked:[]},SAFE:fake,TUT:{ev:fake},__INT:{on:false},SPR:fake,HERO:fake,HERO3D:{frame:()=>null},ui3On:()=>false,requestAnimationFrame:()=>{},setInterval:()=>{},nativeTimer:setTimeout,setTimeout:()=>{},SHARPON:true})"
conf=conf.replace('frame:()=>null','frame:()=>null,prewarm:()=>{}')
init=P('qa/crypt659/r10/results/release.js').read_text()
start=';'.join("qa("+repr(i)+")" for i in re.findall(r"qa\('([^']+)'\)",init) if i.startswith(('setLayer','KSPR','W=844')))
warm="document.body.classList.add('touch');for(let m of 'ghoul skel wraith skull zombie dknight banshee'.split(' '))for(let j of ['',2])MOBART.sheets(m+j);for(let t of [31,32])STAIRS.warm(t,1)"
code=code.replace('const MOBILE=matchMedia','const MOBILE=true||matchMedia')
tag=lambda x:'<script>'+x+'</script>'
script=(root/'run.js').read_text()
if os.getenv('PROBE'):script=script.replace('let last=0',(root/'probe.js').read_text()+'\nlet last=0')
if os.getenv('SHOTS'):script=script.split('if(!rounds)')[0]+(root/'photos.js').read_text()
if os.getenv('PC'):code=code.replace('const MOBILE=true||matchMedia','const MOBILE=false||matchMedia');warm=warm.replace("document.body.classList.add('touch');",'');script=script.replace('of [[','of [[').replace('1366,768]]','1366,768]].slice(-1)')
page+=tag('window.pair='+os.getenv('PAIR','false')+';window.rounds='+os.getenv('N','1')+';'+'CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){this.rect(x,y,w,h)};(()=>{'+conf+'})();window.onerror=(m,s,l,c,e)=>console.error(m,l,e&&e.stack);')+''.join(tag(P(f+'.js').read_text()) for f in scripts.split())+tag(code)+tag('(()=>{'+start+';'+warm+'})();nativeTimer(async()=>{try{'+script+'}catch(e){console.error(e.stack)}console.error("FINISHED")},400)')
http.server.ThreadingHTTPServer.request_queue_size=128
class Handler(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  f=P(self.path.split('?')[0][1:])
  if str(f)=='test':buf=page.encode();mime='text/html; charset=utf-8'
  elif f.is_relative_to('art') and '..' not in f.parts and f.resolve().is_relative_to(P('art').resolve()) and f.is_file() and f.suffix in ['.js','.webp']:buf=f.read_bytes();mime='application/javascript' if f.suffix=='.js' else 'image/webp'
  else:
   if 'characters/knight' in str(f):print('missing',f)
   self.send_error(404);return
  self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(buf)));self.send_header('Content-Security-Policy',"default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:");self.end_headers();self.wfile.write(buf)
 def do_POST(self):
  if not re.fullmatch(r'/(sync[0-9]+|data|light|scene|hall|steps|desk|bend|cemetery|port)\.(webp|json)',self.path): self.send_error(404);return
  if self.path.startswith('/sync'):
   key=os.getenv('KEY','pair'); a=P(key+self.path[1:]);a.touch();end=time.time()+100
   while not P(os.getenv('OTHER','x')+self.path[1:]).exists():
    if time.time()>end:raise TimeoutError
    time.sleep(.01)
  if int(self.headers['Content-Length'])>16000000:self.send_error(413);return
  P(os.getenv('OUT','')+v+self.path[1:]).write_bytes(self.rfile.read(int(self.headers['Content-Length'])));self.send_response(200);self.end_headers()
import threading
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=s.serve_forever,daemon=True).start()

# Portable replay in Chromium. Compare within one environment, not across engines.
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 browser=pw.chromium.launch(args=['--disable-gpu','--disable-background-timer-throttling'])
 p=browser.new_page(viewport={'width':844,'height':390})
 done=[]
 p.on('console',lambda m:done.append(m.text) if m.text=='FINISHED' else print(m.text[:180]) if m.text.startswith('trial ') else None)
 p.on('pageerror',lambda e:print(e))
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:%d/'%s.server_port) else r.abort())
 p.goto('http://127.0.0.1:%d/test?srv=local&gfx=2&lv=39'%s.server_port,timeout=180000)
 deadline=time.monotonic()+500
 while not done and time.monotonic()<deadline:p.wait_for_timeout(50)
 browser.close()
 if not done:raise TimeoutError('replay')
