/* Native cross-document transitions first; arrival-only fallback if unavailable.
   Do not intercept clicks, fetch replacement DOM, delay navigation or change history. */
(()=>{
 'use strict';
 if(window.top!==window.self)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let native=false;
 function handle(event){
  const transition=event.viewTransition;
  if(!transition)return;
  if(reduced.matches){transition.skipTransition();return}
  native=true;
 }
 window.addEventListener('pagereveal',handle);
 window.addEventListener('pageswap',handle);
 function arrive(event){
  if(native||reduced.matches||event.persisted||!document.referrer)return;
  let from;
  try{from=new URL(document.referrer)}catch{return}
  if(from.origin!==location.origin||from.pathname===location.pathname)return;
  const type=performance.getEntriesByType('navigation')[0]?.type;
  if(type&&type!=='navigate')return;
  const target=document.querySelector('main,#main')||document.querySelector('.wrap,.container');
  if(!target||target.contains(document.querySelector('.n29-nav')))return;
  target.classList.add('n29-route-arrival');
  target.addEventListener('animationend',()=>target.classList.remove('n29-route-arrival'),{once:true});
 }
 window.addEventListener('pageshow',arrive);
})();
