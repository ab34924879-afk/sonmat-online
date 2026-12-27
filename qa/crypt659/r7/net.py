# Local isolated loading probe. Run from the B659 trial root.
import threading,time,http.server,mimetypes
from pathlib import Path
from urllib.parse import urlsplit
lock=threading.Lock()
class Probe(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  path=urlsplit(self.path).path
  if path=='/':
   source=Path('crypt-r7-stairs-r2.html').read_bytes()
   data=source.split(b'art/crypt659r5/31')[0].rsplit(b'<link',1)[0]+b'''<script>
let timer=setInterval(()=>{if(window.Crypt659?.ready()){
clearInterval(timer);console.error("FINISH ready ms "+performance.now()+" "+JSON.stringify(performance.getEntriesByType('resource').map(e=>[e.name,e.startTime,e.responseEnd]))) }},5)
</script>'''+b' '*len(source)
   mime='text/html'
  elif path in ['/art/crypt659r7/crypt.js','/art/crypt659/slate.webp','/art/field/rock.webp']:
   data=Path(path[1:]).read_bytes();mime=mimetypes.guess_type(path)[0]
  else:return self.send_error(404)
  time.sleep(.08)
  self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers()
  try:
   for i in range(0,len(data),4096):
    part=data[i:i+4096]
    with lock:
     time.sleep(len(part)/500000)
     self.wfile.write(part)
    time.sleep(.0002)
  except (ConnectionResetError,BrokenPipeError):pass
http.server.ThreadingHTTPServer(('127.0.0.1',18745),Probe).serve_forever()
