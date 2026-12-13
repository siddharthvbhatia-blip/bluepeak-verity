
(()=>{"use strict";const scene=document.getElementById("bp-horizon");if(!scene)return;const canvas=scene.querySelector("canvas"),toggle=scene.querySelector(".motion"),ctx=canvas.getContext("2d",{alpha:false});if(!ctx)return;
const mq=matchMedia("(prefers-reduced-motion: reduce)"),TAU=2*Math.PI;let layers=[],mist=[],W=0,H=0,raf=0,paused=false,visible=true,clock=0,last=0,resizeTimer;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,lerp=(a,b,t)=>a.map((n,i)=>Math.round(mix(n,b[i],t))),rgb=(a,alpha=1)=>"rgba("+a.join(",")+","+alpha+")";
const NAVY=[11,47,91],BLUE=[11,92,173],PALE=[234,244,255],WHITE=[255,255,255],ROSE=[201,130,145];
function hash(i,s){let n=Math.imul(i^s,374761393);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function noise(x,s){let i=Math.floor(x),t=x-i;t=t*t*(3-2*t);return mix(hash(i,s),hash(i+1,s),t)}
function fbm(x,s){let v=0,a=.5;for(let i=0;i<5;i++){v+=a*noise(x,s+i*7919);x*=2.05;a*=.48}return v}
function off(w,h){let c=document.createElement("canvas");c.width=w;c.height=h;return c}
function gauss(x,c,r){return Math.exp(-Math.pow((x-c)/r,2))}
function buildRidge(i,w,h){
 const c=off(w,h),g=c.getContext("2d"),d=i/5,seed=8751+i*1927,base=.51+i*.092,amp=.17+i*.025,cent=.52+Math.sin(i*2.19)*.19,span=.17+i*.02,ys=[];
 const back=lerp(BLUE,PALE,.67-.54*d),front=lerp(NAVY,BLUE,.50-.34*d);
 for(let x=0;x<w;x++){let u=x/(w-1);let mass=.48*gauss(u,cent,span)+.22*gauss(u,.13+i*.035,.12)+.22*gauss(u,.88-i*.018,.15);let f=fbm(u*(5+i*.7)+i*4,seed);let rough=fbm(u*37+i*8,seed+837);ys[x]=Math.max(h*.10,h*(base-amp*(mass*1.65+f*.74+rough*.20)));}
 g.beginPath();g.moveTo(0,h);for(let x=0;x<w;x+=2)g.lineTo(x,ys[x]);g.lineTo(w-1,ys[w-1]);g.lineTo(w,h);g.closePath();g.save();g.clip();
 let fill=g.createLinearGradient(0,h*.15,0,h);fill.addColorStop(0,rgb(lerp(back,WHITE,.25)));fill.addColorStop(.42,rgb(back));fill.addColorStop(1,rgb(front));g.fillStyle=fill;g.fillRect(0,0,w,h);
 // Intersecting ridgeline facets and subtle erosion channels, not a line mesh.
 for(let x=0;x<w;x+=3){let u=x/w, y=ys[x],slope=(ys[Math.min(w-1,x+5)]-ys[Math.max(0,x-5)])/10;let v=fbm(u*45,seed+190),light=clamp(.17+slope*.12+v*.1,0,.29);let reach=h*(.19+.23*fbm(u*14,seed+5));let end=x+(noise(u*20,seed+36)-.55)*h*.20;
 let shade=g.createLinearGradient(x,y,end,y+reach);shade.addColorStop(0,rgb(slope>=0?WHITE:NAVY,light));shade.addColorStop(1,rgb(slope>=0?WHITE:NAVY,0));g.fillStyle=shade;g.beginPath();g.moveTo(x,y-2);g.lineTo(x+5,ys[Math.min(w-1,x+5)]);g.lineTo(end+9,y+reach);g.lineTo(end,y+reach);g.closePath();g.fill();}
 // Sparse rock and snow texture, using the approved colours and transparent blends.
 for(let j=0;j<Math.floor(w*h/150);j++){let x=Math.floor(hash(j,seed+1)*w),y=ys[x]+hash(j,seed+2)*h*.22;if(y>=h)continue;let a=(1-(y-ys[x])/(h*.22))*.12;g.fillStyle=rgb(hash(j,seed+3)>.55?WHITE:NAVY,a);g.fillRect(x,y,1+hash(j,seed+4)*2,1);}
 g.restore();return c;
}
function makeMist(seed){const c=off(340,100),g=c.getContext("2d"),img=g.createImageData(c.width,c.height);for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){let k=(y*c.width+x)*4;let nx=x/c.width,ny=y/c.height;let band=Math.pow(Math.sin(Math.PI*ny),2)*Math.pow(Math.sin(Math.PI*nx),.65);let f=fbm(nx*8+seed,seed)*.62+fbm(nx*28+ny*4,seed+Math.floor(y/14))*.18+noise(nx*3+ny,seed)*.20;let a=clamp((f-.17)*1.7,0,1)*band;img.data[k]=WHITE[0];img.data[k+1]=WHITE[1];img.data[k+2]=WHITE[2];img.data[k+3]=Math.round(a*145);}g.putImageData(img,0,0);return c}
function setup(){let r=scene.getBoundingClientRect();if(!r.width||!r.height)return;let scale=Math.min(devicePixelRatio||1,1.6,1440/r.width);W=Math.round(r.width*scale);H=Math.round(r.height*scale);canvas.width=W;canvas.height=H;let margin=Math.round(W*.20),lw=W+2*margin;layers=Array.from({length:6},(_,i)=>buildRidge(i,lw,H));mist=[makeMist(47),makeMist(91),makeMist(137)];draw(clock);scene.classList.add("ready");toggle.hidden=mq.matches;scene.dataset.rendered="true";}
function draw(t){if(!W||!H)return;const phase=t*TAU/12,light=(1-Math.cos(phase))/2;let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,rgb(PALE));sky.addColorStop(.45,rgb(WHITE));sky.addColorStop(1,rgb(lerp(PALE,BLUE,.20)));ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 let cx=W*(.65+.025*Math.sin(phase)),cy=H*.22;let sun=ctx.createRadialGradient(cx,cy,0,cx,cy,H*.64);sun.addColorStop(0,rgb(WHITE,.98));sun.addColorStop(.18,rgb(ROSE,.24+light*.09));sun.addColorStop(.48,rgb(PALE,.38));sun.addColorStop(1,rgb(PALE,0));ctx.fillStyle=sun;ctx.fillRect(0,0,W,H);
 for(let i=0;i<layers.length;i++){const d=i/5;let shift=Math.sin(phase+i*.39)*W*(.012+.019*d);ctx.drawImage(layers[i],-W*.20+shift,0);
 if(i<5){const fog=ctx.createLinearGradient(0,H*(.34+i*.08),0,H*(.68+i*.05));fog.addColorStop(0,rgb(PALE,0));fog.addColorStop(.58,rgb(PALE,.13+.10*(1-d)));fog.addColorStop(1,rgb(PALE,0));ctx.fillStyle=fog;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.globalAlpha=.48+.12*Math.sin(phase+i*.72);let f=mist[i%3],x=-W*.30+Math.sin(phase*.5+i)*W*.14;ctx.drawImage(f,x,H*(.30+i*.09),W*1.62,H*.28);ctx.restore();}
 }
 // Low valley haze gives the foreground a soft atmospheric edge.
 let lower=ctx.createLinearGradient(0,H*.72,0,H);lower.addColorStop(0,rgb(NAVY,0));lower.addColorStop(1,rgb(NAVY,.20));ctx.fillStyle=lower;ctx.fillRect(0,0,W,H);
}
function frame(now){raf=0;if(paused||mq.matches||!visible||document.hidden){last=0;return}if(last)clock=(clock+Math.min((now-last)/1000,.08))%12;last=now;draw(clock);raf=requestAnimationFrame(frame)}
function start(){if(!raf&&!paused&&!mq.matches&&visible&&!document.hidden)raf=requestAnimationFrame(frame)}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0}
function resize(){clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{stop();setup();start()},90)}
toggle.addEventListener("click",()=>{paused=!paused;toggle.textContent=paused?"Resume motion":"Pause motion";toggle.setAttribute("aria-pressed",String(paused));paused?stop():start()});
function preference(){toggle.hidden=mq.matches;if(mq.matches){stop();draw(0)}else start()}mq.addEventListener?.("change",preference);
document.addEventListener("visibilitychange",()=>{document.hidden?stop():start()});if("IntersectionObserver" in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;visible?start():stop()},{threshold:.01}).observe(scene);
try{setup();start();if("ResizeObserver" in window)new ResizeObserver(resize).observe(scene);else window.addEventListener("resize",resize)}catch(e){stop();scene.classList.remove("ready");toggle.hidden=true;console.warn("BluePeak Horizon fallback",e)}
})();
