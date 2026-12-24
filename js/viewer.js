// Enlarged photographs, shared by Home and Photography.
(()=>{
const viewer=document.querySelector('#photo-viewer'),full=document.querySelector('#photo-full');if(!viewer)return;
const get=id=>document.querySelector('#photo-'+id);
let list=[],index=0,start=null;
function show(i){
  index=(i+list.length)%list.length;const card=list[index],img=card.querySelector('img');
  viewer.dataset.ph=card.dataset.ph;
  full.width=Number(img.getAttribute('width'));full.height=Number(img.getAttribute('height'));full.src=card.dataset.full;full.alt=img.alt;
  get('caption').textContent=img.alt+(card.dataset.photoNote?' · '+card.dataset.photoNote:'');
  get('context-value').textContent=card.dataset.photoContext;get('context').hidden=!card.dataset.photoContext;
  get('original').href=card.dataset.original;get('position').textContent=(index+1)+' / '+list.length;
  for(const id of ['prev','next'])get(id).disabled=list.length<2;
}
document.querySelectorAll('[data-photo]').forEach(card=>card.addEventListener('click',()=>{
  list=[...document.querySelectorAll('[data-photo]')].filter(c=>c.offsetParent);
  show(list.indexOf(card));viewer.showModal();document.documentElement.classList.add('photo-open');
}));
get('close').addEventListener('click',()=>viewer.close());
get('prev').addEventListener('click',()=>show(index-1));get('next').addEventListener('click',()=>show(index+1));
viewer.addEventListener('close',()=>document.documentElement.classList.remove('photo-open'));
viewer.addEventListener('keydown',e=>{
  const to={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:list.length-1}[e.key];
  if(to===undefined)return;e.preventDefault();show(to);
});
full.addEventListener('touchstart',e=>{start=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
full.addEventListener('touchend',e=>{
  if(!start||e.touches.length){start=null;return;}
  const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;start=null;
  if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.8)show(index+(dx<0?1:-1));
},{passive:true});
full.addEventListener('touchcancel',()=>start=null,{passive:true});
})();
