// Panel, Linux wallpaper, Swarm steps and older links.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)');

/* Section links shared before the redesign keep working. */
const aliases={'#inicio':'#home','#fotografia':'#photography','#videojuegos':'#games','#favorites':'#games','#coleccion':'#collection','#perfiles':'#about','#profiles':'#about','#sobre-mi':'#about','#projects':'#swarm','#proyectos':'#swarm'};
function resolveAlias(){
  const target=aliases[location.hash],section=target&&$(target);if(!section)return;
  const url=new URL(location.href);url.hash=target;history.replaceState(history.state,'',url);
  section.scrollIntoView({behavior:'instant'});
}
resolveAlias();addEventListener('hashchange',resolveAlias);

/* Panel: marks where you are and takes the color of the section, photograph or game. */
const panel=$('.panel'),theme=$('meta[name="theme-color"]'),home=document.body.dataset.page==='home';
const links=$$('.ix a'),sub=$$('.sub a'),sections=$$(home?'main>section[id]':'main section[id]').filter(s=>[...links,...sub].some(a=>a.hash==='#'+s.id));
let place=null,pointed=null,wait=0,chosen='';
// A section picked from the index stays marked until the page is moved by hand.
const choose=()=>{const id=location.hash.slice(1);chosen=sections.some(s=>s.id===id)?id:'';soon();};
addEventListener('hashchange',choose);[...links,...sub].forEach(a=>a.addEventListener('click',()=>setTimeout(choose)));
for(const move of ['wheel','touchmove','keydown'])addEventListener(move,e=>{if(move!=='keydown'||/^(Arrow|Page|Home|End| )/.test(e.key))chosen='';},{passive:true});
function paint(){
  if(!panel)return;
  const from=pointed&&getComputedStyle(pointed);
  for(const [own,name] of [['--pf','--f'],['--pc','--c']])if(from)panel.style.setProperty(own,from.getPropertyValue(name));else panel.style.removeProperty(own);
  theme.content=getComputedStyle(panel).getPropertyValue(from?'--pf':'--f').trim();
}
function follow(){
  let at='';for(const s of sections)if(s.getBoundingClientRect().top<Math.min(innerHeight*.42,340))at=s.id;
  if(scrollY<60)at='';
  // The last sections may be too short to reach the middle of the screen.
  else if(innerHeight+scrollY>=root.scrollHeight-4&&sections.length)at=sections.at(-1).id;
  if(chosen){const r=document.getElementById(chosen).getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)at=chosen;}
  if(at===place)return;place=at;
  for(const a of home?links:sub){
    const on=!!at&&a.hash==='#'+at;
    if(on){a.setAttribute('aria-current','location');const list=a.parentNode;if(list.scrollWidth>list.clientWidth)list.scrollTo({left:a.offsetLeft-list.offsetLeft-18,behavior:'instant'});}else a.removeAttribute('aria-current');
  }
  if(!at){const list=(home?links:sub)[0]?.parentNode;if(list)list.scrollLeft=0;}
  if(home){panel.dataset.k=at||'home';pointed=null;paint();}
}
let queued=0;const soon=()=>{cancelAnimationFrame(queued);queued=requestAnimationFrame(follow);};
addEventListener('scroll',soon,{passive:true});addEventListener('resize',soon);
{const on=links.find(a=>a.hasAttribute('aria-current'));if(on&&on.parentNode.scrollWidth>on.parentNode.clientWidth)on.parentNode.scrollLeft=on.offsetLeft-18;}
// A short pause, so crossing the page with the pointer does not flash.
const point=(el,delay)=>{clearTimeout(wait);wait=setTimeout(()=>{if(pointed!==el){pointed=el;paint();}},delay);};
$$('main [data-ph],main [data-game]').forEach(el=>{
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')point(el,180);});el.addEventListener('pointerleave',()=>point(null,260));
  el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))point(el,0);});el.addEventListener('blur',()=>point(null,60));
});
// Old filtered addresses open their series.
const topic=new URLSearchParams(location.search).get('topic');
if(topic&&!location.hash)addEventListener('load',()=>document.getElementById(topic)?.scrollIntoView({behavior:'instant'}));

/* Changes a picture together with its lighter copies (dist/<folder>/web/<name>-<width>.webp). */
function setPicture(img,src,like=img){
  const widths=like.dataset.widths?.trim().split(' ');
  if(widths){const full=widths.pop();img.sizes=like.sizes;img.srcset=[...widths.map(w=>src.replace(/([^/]+)\.webp$/,`web/$1-${w}.webp ${w}w`)),`${src} ${full}w`].join(', ');}
  img.src=src;
}

/* Linux: one wallpaper for the whole page. */
const wallButtons=$$('[data-w]');
if(wallButtons.length){
  const path=n=>`/linux/shell/${n}.webp`,locks={notebook:'Notebook',cinematic:'Cinematic',minimal:'Minimal'};
  let wall='blue',lock='notebook';
  const sources=w=>({pictures:$$('[data-img]').map(i=>[i,path(i.dataset.img+(w==='red'?'-red':''))]),other:path('nb-home'+(w==='red'?'':'-red')),lock:path(w==='red'?'lock-red':'lock-'+lock),detail:path(w==='red'?'lock-detail-red':'lock-cinematic')});
  const showLock=()=>{
    const red=wall==='red',s=sources(wall),main=$('#lock-main'),detail=$('#lock-detail');
    setPicture(main,s.lock);main.alt=(red?'Notebook':locks[lock])+' lock screen.';if(red){detail.removeAttribute('srcset');detail.src=s.detail;}else setPicture(detail,s.detail);detail.alt=red?'The notebook on the lock screen, up close.':'Lock screen with a large clock on the left.';
    $('#lock-styles').hidden=red;$('#lock-red').hidden=!red;
    $$('[data-lock]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lock===lock)));
  };
  async function change(next){
    if(next===wall)return;wall=next;const s=sources(next);
    // Wait for the pictures so the colors and the screenshots change together.
    await Promise.race([Promise.allSettled([...s.pictures,[$('#lock-main'),s.lock],[$('#other-wall img'),s.other]].filter(([img])=>img.offsetWidth).map(([img,src])=>{const i=new Image();setPicture(i,src,img);return i.decode();})),new Promise(r=>setTimeout(r,1500))]);
    if(wall!==next)return;
    const apply=()=>{root.dataset.wall=next;s.pictures.forEach(([img,src])=>setPicture(img,src));$('#other-wall img').src=s.other;showLock();wallButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.w===next)));paint();};
    if(document.startViewTransition&&!still.matches)document.startViewTransition(apply);else apply();
  }
  wallButtons.forEach(b=>b.addEventListener('click',()=>change(b.dataset.w)));
  $('#other-wall').addEventListener('click',()=>change(wall==='red'?'blue':'red'));
  $$('[data-lock]').forEach(b=>b.addEventListener('click',()=>{lock=b.dataset.lock;showLock();}));
}

/* Swarm: each step shows its view. */
$$('[data-step]').forEach(b=>{
  const show=()=>{$$('[data-step]').forEach(x=>x.parentNode.classList.toggle('on',x===b));setPicture($('.shot .desk'),`/swarm/${b.dataset.step}-1366.webp`);setPicture($('.shot .phone'),`/swarm/${b.dataset.step}-390.webp`);};
  b.addEventListener('click',show);b.addEventListener('focus',show);b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show();});
});

$$('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{
  const line=$('#copy-status');
  try{await navigator.clipboard.writeText(b.dataset.copy);line.textContent='Friend code copied.';}
  catch{line.textContent='Could not copy it. Select the code and copy it.';}
}));

choose();follow();paint();root.classList.add('ready');
addEventListener('load',()=>{if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});follow();});
