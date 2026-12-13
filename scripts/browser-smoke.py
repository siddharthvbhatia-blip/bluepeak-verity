#!/usr/bin/env python3
import functools, http.server, os, pathlib, shutil, subprocess, tempfile, threading
from html.parser import HTMLParser
from urllib.parse import urlsplit
browser=next((shutil.which(n) for n in ('google-chrome','chromium','chromium-browser','google-chrome-stable') if shutil.which(n)),None)
if not browser:
 print('Browser smoke test unavailable: no Chromium-based browser installed on runner.')
 raise SystemExit(0)
root=pathlib.Path.cwd()
probe=r"""<script>
window.addEventListener('load', async()=>{
try{
 const imgs=[...document.images];await Promise.all(imgs.map(i=>i.decode().catch(()=>null)));
 await new Promise(r=>setTimeout(r,200));
 const bad=imgs.filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src'));
 const overflow=document.documentElement.scrollWidth>innerWidth+2;
 const home=!!document.querySelector('#bp-horizon');
 const canvasOK=!home||document.querySelector('#bp-horizon').dataset.rendered==='true';
 const f=document.querySelector('#enquiry');
 const formOK=!f||(!f.checkValidity()&&[...f.querySelectorAll('button[type=submit]')].every(b=>!b.disabled));
 const t=document.querySelector('.motion');let pauseOK=true;
 if(t&&!t.hidden){t.click();pauseOK=t.getAttribute('aria-pressed')==='true';t.click();pauseOK=pauseOK&&t.getAttribute('aria-pressed')==='false';}
 const menu=document.querySelector('.menu');let menuOK=true;
 if(menu&&getComputedStyle(menu).display!=='none'){menu.click();menuOK=menu.getAttribute('aria-expanded')==='true';menu.click();menuOK=menuOK&&menu.getAttribute('aria-expanded')==='false';}
 const design=getComputedStyle(document.documentElement).getPropertyValue('--navy').trim()==='#0B2F5B';
 const pass=!bad.length&&!overflow&&canvasOK&&formOK&&pauseOK&&menuOK&&design;
 const el=document.createElement('pre');el.id='bp-test';el.dataset.result=pass?'pass':'fail';el.textContent=JSON.stringify({viewport:innerWidth,overflow,bad,canvasOK,formOK,pauseOK,menuOK,design});document.body.append(el)
}catch(err){const el=document.createElement('pre');el.id='bp-test';el.dataset.result='fail';el.textContent=String(err);document.body.append(el)}
});
</script>"""
class Handler(http.server.SimpleHTTPRequestHandler):
 def do_GET(self):
  path=urlsplit(self.path).path
  if path=='/':path='/index.html'
  if path.endswith('.html') and (root/path.lstrip('/')).is_file():
   s=(root/path.lstrip('/')).read_text(encoding='utf-8').replace('</body>',probe+'</body>').encode()
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(s)));self.end_headers();self.wfile.write(s)
  else:super().do_GET()
 def log_message(self,*args):pass
class Probe(HTMLParser):
 def __init__(self):super().__init__();self.result=None;self.active=False;self.text=''
 def handle_starttag(self,t,a):
  a=dict(a)
  if a.get('id')=='bp-test':self.result=a.get('data-result');self.active=True
 def handle_endtag(self,t):
  if t=='pre':self.active=False
 def handle_data(self,d):
  if self.active:self.text+=d
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with tempfile.TemporaryDirectory() as tmp:
 for width,height,path in [(1440,900,'index.html'),(390,844,'index.html'),(1440,900,'pricing.html'),(390,844,'pricing.html'),(1440,900,'about.html')]:
  with tempfile.TemporaryDirectory(dir=tmp) as profile:
   args=[browser,'--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--hide-scrollbars',f'--user-data-dir={profile}',f'--window-size={width},{height}','--virtual-time-budget=5000','--dump-dom',f'http://127.0.0.1:{server.server_port}/{path}']
   run=subprocess.run(args,capture_output=True,text=True,timeout=40)
   p=Probe();p.feed(run.stdout)
   print(f'{path} requested {width}x{height}: {p.result} {p.text}',flush=True)
   if p.result!='pass':raise SystemExit(f'Browser smoke check failed: {path}: {p.text}')
server.shutdown()
