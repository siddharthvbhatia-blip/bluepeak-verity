#!/usr/bin/env python3
import functools, http.server, pathlib, shutil, threading
from playwright.sync_api import sync_playwright
root=pathlib.Path.cwd()
assert all((root/'assets'/f).is_file() for f in ('BluePeak_Verity_Water_Lite_Desktop.mp4','BluePeak_Verity_Water_Lite_Mobile.mp4','BluePeak_Verity_Water_Poster.webp'))
browser=next((shutil.which(n) for n in ('google-chrome','google-chrome-stable','chromium','chromium-browser') if shutil.which(n)),None)
if not browser:raise SystemExit('Browser unavailable')
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=browser,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 cases=[(1440,900,'index.html',False),(360,800,'index.html',False),(390,844,'index.html',False),(430,932,'index.html',False),(768,1024,'index.html',False),(2560,1080,'index.html',False),(390,844,'index.html',True),(1440,900,'pricing.html',False),(390,844,'pricing.html',False),(1440,900,'about.html',False),(390,844,'about.html',False)]
 for w,h,path,reduce in cases:
  p=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce' if reduce else 'no-preference')
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url+path,wait_until='load')
  if path=='index.html':
   assert p.locator('#hero-title').is_visible()
   assert p.locator('.hero .button.primary').is_visible()
  p.evaluate('''async()=>{const images=[...document.images];images.forEach(i=>i.loading='eager');await Promise.all(images.map(i=>i.decode().catch(()=>null)))}''')
  if path=='index.html':
   if reduce:
    p.wait_for_timeout(250)
    assert p.locator('video').evaluate("(v)=>!v.getAttribute('src')&&getComputedStyle(v).display==='none'"),'Reduced-motion source not disabled'
   else:
    try:p.wait_for_function("()=>{const v=document.querySelector('video');return v.readyState>=2&&!v.paused&&v.currentTime>0.1}",timeout=15000)
    except Exception:
     print(p.locator('video').evaluate("(v)=>({src:v.currentSrc,ready:v.readyState,paused:v.paused,time:v.currentTime,error:v.error?.message})"),flush=True);raise
    q=p.locator('video').evaluate("(v)=>({width:v.videoWidth,height:v.videoHeight,duration:v.duration,loop:v.loop,muted:v.muted,inline:v.playsInline})")
    assert q['width']==(640 if w<=820 else 1280) and abs(q['duration']-15)<.2 and q['loop'] and q['muted'] and q['inline'],q
    assert p.locator('video').evaluate("v=>v.currentSrc.includes('BluePeak_Verity_Water_Lite_') && v.dataset.activeSource.includes('BluePeak_Verity_Water_Lite_')"),'Wrong video source'
    p.locator('.bp-ripple-pause').click();assert p.locator('video').evaluate('(v)=>v.paused')
    p.locator('.bp-ripple-pause').click();p.wait_for_function("()=>!document.querySelector('video').paused")
    p.evaluate('window.scrollTo(0,0)')
   assert p.evaluate("()=>{const m=getComputedStyle(document.querySelector('.bp-ripple-media'));return m.position==='absolute'&&m.pointerEvents==='none'&&Number(getComputedStyle(document.querySelector('.hero-copy')).zIndex)>Number(m.zIndex)}")
   assert p.locator('#enquiry').evaluate("(f)=>!f.checkValidity()&&[...f.querySelectorAll('button[type=submit]')].every(b=>!b.disabled)")
  if w<=820:
   p.locator('.menu').click();assert p.locator('.menu').get_attribute('aria-expanded')=='true'
   p.locator('.menu').click();assert p.locator('.menu').get_attribute('aria-expanded')=='false'
  assert p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+2"),'Horizontal overflow'
  assert p.evaluate("()=>[...document.images].every(i=>i.naturalWidth>0)"),'Broken image'
  assert p.evaluate("()=>getComputedStyle(document.documentElement).getPropertyValue('--navy').trim()==='#0B2F5B'")
  if path in ('index.html','about.html'):
   assert p.locator('#founder .person').count()==3
   assert p.locator('main article.person').count()==3, 'Duplicate leadership cards'
   for profile in ["https://www.linkedin.com/in/ca-siddharth-bhatia","https://www.linkedin.com/in/ca-pooja-manavat-526170137/","https://www.linkedin.com/in/cahunnybadlani/"]:
    link=p.locator('#founder a[href="'+profile+'"]')
    assert link.count()==1 and link.is_visible() and link.get_attribute('target')=='_blank', profile
   if path=='index.html':
    assert p.locator('#founder .leadership-card').evaluate_all("(cards)=>cards.every(c=>getComputedStyle(c).display==='flex'&&getComputedStyle(c).flexDirection==='column')"), 'Portrait cards must remain vertical'
   assert p.locator('#founder img').count()==3
   assert p.locator('#founder img').evaluate_all("(imgs)=>imgs.every(i=>i.naturalWidth>0)")
   if path=='about.html':
    assert p.locator('#founder .leadership-bio').count()==9
    assert p.locator('#hunny-badlani .role').inner_text()=='Senior Strategic Advisor'
    assert p.locator('#hunny-badlani a[href="https://www.linkedin.com/in/cahunnybadlani/"]').is_visible()
  assert not errors,errors
  print(f'PASS {path} {w}x{h} reduced={reduce}',flush=True);p.close()
 # Emulate a constrained mobile network and verify foreground controls remain responsive.
 p=b.new_page(viewport={'width':390,'height':844})
 session=p.context.new_cdp_session(p)
 session.send('Network.enable')
 session.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':150000,'uploadThroughput':75000,'connectionType':'cellular3g'})
 p.goto(url+'index.html',wait_until='domcontentloaded')
 assert p.locator('#hero-title').is_visible()
 p.locator('.menu').click(timeout=5000)
 assert p.locator('.menu').get_attribute('aria-expanded')=='true'
 p.locator('.menu').click()
 p.wait_for_function("()=>{const v=document.querySelector('video');return v.currentSrc.includes('BluePeak_Verity_Water_Lite_')&&!v.paused&&v.currentTime>.1}",timeout=25000)
 t=p.locator('video').evaluate('v=>v.currentTime')
 p.wait_for_timeout(1500)
 assert p.locator('video').evaluate('v=>v.currentTime')>t+.7,'Video stalled on constrained connection'
 p.close()
 print('PASS constrained mobile: responsive menu and native video playback',flush=True)
 # Simulate an autoplay rejection: a user must still be able to start motion.
 p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 p.add_init_script("""(()=>{const original=HTMLMediaElement.prototype.play;let first=true;HTMLMediaElement.prototype.play=function(){if(first){first=false;return Promise.reject(new DOMException('Simulated autoplay blocked','NotAllowedError'));}return original.call(this);};})()""")
 p.goto(url+'index.html',wait_until='load')
 p.wait_for_function("()=>document.querySelector('video').getAttribute('src')!==null")
 assert p.locator('.bp-ripple-pause').is_visible()
 p.locator('.bp-ripple-pause').click()
 p.wait_for_function("()=>{const v=document.querySelector('video');return !v.paused&&v.currentTime>.1}",timeout=20000)
 assert p.locator('.bp-ripple-media').evaluate("el=>el.classList.contains('is-playing')")
 p.close()
 print('PASS mobile recovery after autoplay rejection',flush=True)
 b.close()
server.shutdown()
