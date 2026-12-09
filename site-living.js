/* Pause decorative animation outside the viewport or while the page is hidden. */
(()=>{
 const art=document.querySelector('[data-living] .living-art');
 if(!art||!('IntersectionObserver' in window))return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let visible=false;
 const sync=()=>art.classList.toggle('is-active',visible&&!document.hidden&&!reduced.matches);
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{threshold:.01});
 observer.observe(art);
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener?.('change',sync);
})();
