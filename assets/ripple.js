(()=> {
  const root=document.querySelector('.bp-ripple-hero'),media=root?.querySelector('.bp-ripple-media'),v=media?.querySelector('video'),b=root?.querySelector('.bp-ripple-pause');
  if(!v||!b)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width: 820px)'),connection=navigator.connection;
  let visible=false,paused=false,pageReady=false,loading=false,failed=false,objectURL='',controller=null,revision=0,selected='',started=false;
  const restricted=()=>reduce.matches||connection?.saveData===true||['slow-2g','2g'].includes(connection?.effectiveType);
  const eligible=()=>pageReady&&visible&&!document.hidden&&!paused&&!restricted();
  const stop=()=>v.pause();
  function reset(){
    revision++;controller?.abort();controller=null;loading=false;failed=false;stop();
    v.removeAttribute('src');v.load();if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';selected='';
    media.classList.remove('is-playing');b.hidden=true;
  }
  function play(){
    if(!eligible()||!objectURL)return;
    v.muted=true;v.play().catch(()=>{if(eligible()){media.classList.remove('is-playing');b.hidden=true;}});
  }
  async function update(){
    if(restricted()){if(objectURL||loading)reset();return;}
    if(!eligible()){stop();return;}
    const next=mobile.matches?v.dataset.mobile:v.dataset.desktop;
    if(selected&&selected!==next)reset();
    if(objectURL){play();return;}
    if(loading||failed)return;
    selected=next;loading=true;const token=++revision;controller=new AbortController();
    const timeout=setTimeout(()=>controller?.abort(),14000);
    try{
      const res=await fetch(next,{signal:controller.signal,cache:'force-cache'});
      if(!res.ok)throw new Error('Video unavailable');
      const blob=await res.blob();
      if(token!==revision)return;
      if(!blob.size||!blob.type.startsWith('video/'))throw new Error('Invalid video');
      objectURL=URL.createObjectURL(blob);v.src=objectURL;v.dataset.activeSource=next;v.load();play();
    }catch(e){if(token===revision){failed=true;media.classList.remove('is-playing');b.hidden=true;}}
    finally{clearTimeout(timeout);if(token===revision){loading=false;controller=null;}}
  }
  function initialize(){if(started)return;started=true;const ready=()=>{pageReady=true;update();};if('requestIdleCallback'in window)requestIdleCallback(ready,{timeout:800});else setTimeout(ready,120);}
  v.addEventListener('playing',()=>{media.classList.add('is-playing');b.hidden=false;});
  v.addEventListener('error',()=>{media.classList.remove('is-playing');b.hidden=true;failed=true;});
  b.addEventListener('click',()=>{paused=!paused;b.setAttribute('aria-pressed',String(paused));b.textContent=paused?'Resume motion':'Pause motion';update();});
  reduce.addEventListener?.('change',update);mobile.addEventListener?.('change',update);connection?.addEventListener?.('change',update);document.addEventListener('visibilitychange',update);
  if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;update();},{threshold:.05}).observe(root);else visible=true;
  if(document.readyState==='complete')initialize();else window.addEventListener('load',initialize,{once:true});
  window.addEventListener('pagehide',()=>stop());
  window.addEventListener('pageshow',update);
})();
