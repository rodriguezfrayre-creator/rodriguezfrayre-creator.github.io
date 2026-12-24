// Page color, fitted titles, color bar, games list, Linux wallpaper and Swarm steps.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement,compact=matchMedia('(max-width:800px)'),still=matchMedia('(prefers-reduced-motion:reduce)');

/* Section links shared before the redesign keep working. */
const aliases={'#inicio':'#home','#fotografia':'#photography','#videojuegos':'#games','#favorites':'#games','#coleccion':'#collection','#perfiles':'#about','#profiles':'#about','#sobre-mi':'#about','#projects':'#swarm','#proyectos':'#swarm'};
function resolveAlias(){
  const target=aliases[location.hash],section=target&&$(target);if(!section)return;
  const url=new URL(location.href);url.hash=target;history.replaceState(history.state,'',url);
  section.scrollIntoView({behavior:'instant'});
}
resolveAlias();addEventListener('hashchange',resolveAlias);

/* Color */
const tone=el=>{const s=getComputedStyle(el);return [s.getPropertyValue('--f').trim(),s.getPropertyValue('--c').trim()];};
function tint([field,ink]){if(!field||!ink)return;root.style.setProperty('--field',field);root.style.setProperty('--ink',ink);$('meta[name="theme-color"]').content=field;}
function mark(name,index){
  $$('.seg[data-s]').forEach(seg=>{
    const on=seg.dataset.s===name;seg.classList.toggle('on',on);
    if(document.body.dataset.page==='home'){const a=$('a',seg);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}
    $$('i',seg).forEach((strip,i)=>strip.classList.toggle('on',on&&i===index));
  });
}
let current=null;
function paint(section){
  current=section;tint(tone(section));
  const d=section.dataset;let index=0;
  if(d.s==='photos'){const id=d.ph??$('[data-photo]',section)?.dataset.ph;index=$$('.seg[data-s=photos] i').findIndex(i=>i.dataset.ph===id);}
  else if(d.s==='games')index=Number(d.game??-1);
  else index=Number(d.lx??d.sw??d.wk??0);
  mark(d.s,index);
}
const watcher=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)paint(e.target);}),{rootMargin:'-49% 0px -50% 0px'});
$$('[data-s]:not(.seg)').forEach(section=>watcher.observe(section));

/* A title grows in width first and then in size until it fills its box.
   In a tall, narrow gap it turns on its side. */
function fit(el,w,h,ratio=.98){
  const upright=el.classList.contains('word')&&h>w*1.2&&(el.textContent.length>7||(compact.matches&&!!el.closest('.pair')));
  el.classList.toggle('v',upright);if(upright)[w,h]=[h,w];
  let size=Math.min(h/ratio,760);
  const measure=(s,stretch)=>{el.style.fontSize=s+'px';el.style.fontStretch=stretch+'%';return upright?el.offsetHeight:Math.max(el.scrollWidth,el.offsetWidth);};
  el.style.width=upright?'auto':'max-content';el.style.height='max-content';
  const narrow=measure(size,50);
  if(narrow>w){measure(size*w/narrow*.995,50);return;}
  let low=50,high=150;for(let i=0;i<9;i++){const mid=(low+high)/2;if(measure(size,mid)>w)high=mid;else low=mid;}
  measure(size,low);
}
const beforeFit=[];
function fitAll(){
  beforeFit.forEach(f=>f());
  $$('.fit').forEach(box=>{
    const el=box.firstElementChild;el.style.fontSize='10px';
    const s=getComputedStyle(box),w=box.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight);
    if(w>0&&box.clientHeight>0)fit(el,w,box.clientHeight);
  });
}
let queued=0,lastWidth=0,lastHeight=0;
// Phones change the height while the address bar hides; only a new width matters there.
addEventListener('resize',()=>{if(compact.matches&&innerWidth===lastWidth&&Math.abs(innerHeight-lastHeight)<140)return;cancelAnimationFrame(queued);queued=requestAnimationFrame(run);});
function run(){lastWidth=innerWidth;lastHeight=innerHeight;fitAll();}

/* Favorite games */
const games=$('.games');
if(games){
  const cover=$('.cover img',games),caption=$('.cover p',games),buttons=$$('[data-g]',games);let wanted=0;
  const pick=button=>{
    const i=Number(button.dataset.g);if(i===wanted&&games.dataset.game===String(i))return;wanted=i;
    games.dataset.game=i;$$('li',games).forEach(li=>li.classList.toggle('on',li.contains(button)));
    if(current===games)paint(games);
    const next=new Image();next.src=button.dataset.src;
    const show=()=>{if(wanted!==i)return;cover.src=next.src;caption.textContent=button.dataset.title+' · '+button.dataset.edition;};
    next.decode().then(show,show);
  };
  buttons.forEach(b=>{b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')pick(b);});b.addEventListener('focus',()=>pick(b));b.addEventListener('click',()=>pick(b));});
  beforeFit.push(()=>{
    const list=$('.t10',games),titles=$$('.gt',list),h=compact.matches?46:list.clientHeight/10*.98,w=list.clientWidth-40;
    titles.forEach(t=>t.style.fontSize='10px');titles.forEach(t=>fit(t,w,h*.8,.76));
  });
}

/* Photography: rows by proportion, with the series title filling the rest of one row. */
const series=$$('.series');
if(series.length){
  // Numbers are positions in dist/data/photographs.json; 'w' is the title. [wide screens, phones]
  const plans={nature:[[['w>',0,5]],[[0],['w>',5]]],architecture:[[['w',6,8]],[[6],['w',8]]],objects:[[['w>',10,11,12],[1,9],[2,3,4]],[['w>',10],[11],[9],[12],[1],[2],[3],[4]]],food:[[['w',14,13]],[[13],['w',14]]],industry:[[['w>',7,15,16]],[[15],['w>',7],[16]]]};
  const ratio=b=>Number(b.dataset.ratio);
  const parts=series.map(section=>({section,title:$('.fit',section),photos:$$('[data-photo]',section)}));
  let wide=null;
  const arrange=()=>{
    wide=!compact.matches;
    for(const {section,title,photos} of parts){
      const left=new Map(photos.map(b=>[b.dataset.ph,b])),rows=[];
      for(const plan of plans[section.id]?.[wide?0:1]||[]){
        const row=plan.map(x=>{if(typeof x==='string')return x;const b=left.get(String(x));left.delete(String(x));return b;}).filter(Boolean);
        if(row.length)rows.push(row);
      }
      if(!rows.some(r=>typeof r[0]==='string'))rows.unshift(['w>',...left.size?[left.values().next().value]:[]]),left.delete(rows[0][1]?.dataset.ph);
      let row=[],sum=0;for(const b of left.values()){row.push(b);sum+=ratio(b);if(sum>=(wide?3.4:1.3)){rows.push(row);row=[];sum=0;}}
      if(row.length)rows.push(row);
      const nodes=rows.map(items=>{const div=document.createElement('div');div.className='row';for(const x of items){if(typeof x==='string'){title.classList.toggle('end',x==='w>');div.append(title);}else div.append(x);}return div;});
      $$('.row',section).forEach(r=>r.remove());section.append(...nodes);
    }
  };
  beforeFit.push(()=>{
    if(wide!==!compact.matches)arrange();
    const gap=compact.matches?6:10,W=Math.min(document.body.clientWidth,2080);
    $$('.row').forEach(row=>{
      const items=$$('[data-photo]',row);if(!items.length)return;
      const sum=items.reduce((a,b)=>a+ratio(b),0),full=(W-gap*(items.length-1))/sum;
      const height=$('.fit',row)?Math.min(W*(compact.matches?.66:.76)/sum,compact.matches?1e4:innerHeight*.84):Math.min(full,compact.matches?1e4:Math.max(innerHeight*.9,320));
      items.forEach(b=>{b.style.height=height+'px';b.style.width=height*ratio(b)+'px';});
    });
  });
  const feature=b=>{const [f,c]=tone(b),section=b.closest('.series');section.style.setProperty('--sf',f);section.style.setProperty('--sc',c);tint([f,c]);mark('photos',$$('.seg[data-s=photos] i').findIndex(i=>i.dataset.ph===b.dataset.ph));};
  $$('.series [data-photo]').forEach(b=>{b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')feature(b);});b.addEventListener('focus',()=>feature(b));});
  // Old filtered addresses open their series.
  const topic=new URLSearchParams(location.search).get('topic');
  if(topic&&!location.hash)addEventListener('load',()=>document.getElementById(topic)?.scrollIntoView({behavior:'instant'}));
}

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
    const apply=()=>{root.dataset.wall=next;s.pictures.forEach(([img,src])=>setPicture(img,src));$('#other-wall img').src=s.other;showLock();wallButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.w===next)));if(current)paint(current);};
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

// Titles are measured with their own typeface, then shown.
Promise.race([document.fonts.load('720 80px Anybody','.eter'),new Promise(r=>setTimeout(r,1800))]).then(()=>{run();root.classList.add('ready');if(aliases[location.hash]||location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});});
document.fonts.ready.then(run);addEventListener('load',run);
