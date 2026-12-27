import threading,time,http.server,mimetypes
from pathlib import Path
from urllib.parse import urlsplit
lock=threading.Lock()
class Probe(http.server.BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  u=urlsplit(self.path);path=u.path.lstrip('/')
  if not path:
   data=Path('crypt-r10-stairs-r2.html').read_bytes().replace(b'<head>',b'''<head><meta charset="utf-8"><script>
const poll7=setInterval(()=>{if(window.Crypt659?.ready()){
 clearInterval(poll7);console.error("READY "+JSON.stringify({ready:performance.now(),state:document.readyState,first:Crypt659.first,assets:performance.getEntriesByType("resource").filter(e=>/masonry.webp|rock.webp|stone.webp|crypt.js/.test(e.name)).map(e=>[e.name,e.startTime,e.responseEnd])}))}},5)
</script>''',1)
   data=data.replace(b"<script>BOOT.at(45)",b"""<script>console.error("FINISH core boundary ms "+performance.now()+" ready="+window.Crypt659?.ready());BOOT.at(45)""",1)
   mime='text/html'
  else:
   if '..' in path or not path.startswith(('art/','world/','fieldfx/','mobart/','sprite/','shop/','guard/')):return self.send_error(404)
   f=next((p for p in (Path(path),Path('.')/path) if p.is_file()),None)
   if not f:return self.send_error(404)
   data=f.read_bytes();mime=mimetypes.guess_type(path)[0] or 'application/octet-stream'
  time.sleep(.08)
  self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.send_header('Content-Security-Policy',"default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'none'");self.end_headers()
  try:
   for i in range(0,len(data),4096):
    part=data[i:i+4096]
    with lock:
     time.sleep(len(part)/500000)
     self.wfile.write(part)
    time.sleep(.0002)
  except (ConnectionResetError,BrokenPipeError):pass
http.server.ThreadingHTTPServer(('127.0.0.1',18758),Probe).serve_forever()
