'use strict';
const chapters=[...document.querySelectorAll('.chapter')];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const current=new Set();
const chapterObserver=new IntersectionObserver(entries=>{
  for(const e of entries){ if(e.isIntersecting)current.add(e.target);else current.delete(e.target); }
},{rootMargin:'100px 0px'});
chapters.forEach(ch=>chapterObserver.observe(ch));
let scheduled=false;
function paintChapters(){
  scheduled=false;
  if(reducedMotion)return;
  for(const ch of current){
    const b=ch.getBoundingClientRect();
    const total=Math.max(1,b.height-innerHeight);
    const p=Math.max(0,Math.min(1,-b.top/total));
    ch.style.setProperty('--zoom',(0.83+p*.45).toFixed(3));
    ch.style.setProperty('--rotation',((p-.5)*12).toFixed(2)+'deg');
  }
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(paintChapters)}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});schedule();
document.querySelectorAll('.trick').forEach(b=>b.addEventListener('click',()=>toast(b.dataset.message)));
