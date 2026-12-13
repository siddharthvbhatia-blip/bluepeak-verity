(()=> {
 const root=document.querySelector('.bp-ripple-hero'),media=root?.querySelector('.bp-ripple-media'),v=media?.querySelector('video'),b=root?.querySelector('.bp-ripple-pause');
 if(!v||!b)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width: 820px)');
 let visible=false,userPaused=false,selected='',pending=false,generation=0,manual=false;
 v.muted=true;v.defaultMuted=true;v.playsInline=true;v.loop=true;
 function label(text,pressed=false){b.hidden=reduce.matches;b.textContent=text;b.setAttribute('aria-pressed',String(pressed));}
 function stop(){generation++;pending=false;v.pause();}
 function clear(){stop();v.removeAttribute('src');v.load();selected='';media.classList.remove('is-playing');}
 function source(){
   const next=mobile.matches?v.dataset.mobile:v.dataset.desktop;
   if(selected!==next||v.error){clear();selected=next;v.src=next;v.dataset.activeSource=next;v.preload='auto';v.load();}
 }
 function play(force=false){
   if(reduce.matches||(!force&&(!visible||document.hidden||userPaused||pending)))return;
   source();if(!v.paused&&!v.error)return;
   pending=true;const token=++generation;label('Play animation');
   v.muted=true;
   Promise.resolve(v.play()).catch(()=>{if(token===generation){label('Play animation');if(!v.currentTime)media.classList.remove('is-playing');}}).finally(()=>{if(token===generation)pending=false;});
 }
 function update(){
   if(reduce.matches){clear();b.hidden=true;return;}
   if(!visible||document.hidden||userPaused){stop();label(userPaused?'Resume animation':'Play animation',userPaused);return;}
   if(navigator.connection?.saveData===true&&!manual){label('Play animation');return;}
   play();
 }
 b.addEventListener('click',()=>{
   if(!v.paused&&!pending){userPaused=true;stop();label('Resume animation',true);return;}
   manual=true;userPaused=false;pending=false;play(true);
 });
 v.addEventListener('playing',()=>{media.classList.add('is-playing');label('Pause animation');});
 v.addEventListener('pause',()=>{if(!pending)label(userPaused?'Resume animation':'Play animation',userPaused);});
 v.addEventListener('error',()=>{pending=false;media.classList.remove('is-playing');label('Retry animation');});
 v.addEventListener('waiting',()=>{if(!v.currentTime)label('Play animation');});
 mobile.addEventListener?.('change',()=>{if(selected&&selected!==(mobile.matches?v.dataset.mobile:v.dataset.desktop))clear();update();});
 reduce.addEventListener?.('change',update);document.addEventListener('visibilitychange',update);
 navigator.connection?.addEventListener?.('change',update);
 if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;update();},{threshold:.05}).observe(root);else{visible=true;update();}
 window.addEventListener('pageshow',update);window.addEventListener('pagehide',stop);
 label('Play animation');
})();
