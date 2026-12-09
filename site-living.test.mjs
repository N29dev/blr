import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('Living UI is opt-in and preserves wiki controls',()=>{
 for(const [path,kind] of [['./index.html','home'],['./styles/index.html','styles'],['./flows/index.html','flows']]){
  const html=read(path);
  assert.ok(html.includes('data-page="wiki" data-living="'+kind+'"'));
  assert.ok(html.includes('class="living-art" aria-hidden="true"'));
  assert.ok(html.includes('/site-living.css?v=1'));
  assert.ok(html.includes('/site-living.js?v=1'));
  if(kind!=='home')for(const id of ['kb-filter','kb-rarity','kb-directory'])assert.ok(html.includes('id="'+id+'"'));
 }
 assert.ok(!read('./servers/index.html').includes('data-living='));
});
test('decorative animation respects reduced motion and visibility',()=>{
 const css=read('./site-living.css'),js=read('./site-living.js');
 assert.ok(css.includes('prefers-reduced-motion:reduce'));
 assert.ok(css.includes('animation-play-state:paused'));
 assert.ok(js.includes('IntersectionObserver'));
 assert.ok(js.includes('document.hidden'));
});

test('wiki uses the shared hub tokens and collapsible navigation',()=>{const css=read('./wiki/wiki.css');assert.ok(css.includes('var(--n29-main,#070b12)'));assert.ok(css.includes('.kb-layout:has(.kb-mobile-nav)>.kb-sidebar{display:none}'));assert.ok(!read('./site-living.css').includes('.kb-tile'));});
