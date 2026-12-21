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

test('homepage search and directory shortcuts precede the dated patch feature',()=>{
 const home=read('./index.html');
 const heading=home.match(/<header class="kb-heading">([\s\S]*?)<\/header>/)?.[1] || '';
 assert.match(heading,/<form [^>]*action="\/search\/"/);
 assert.match(heading,/<label for="kb-search">/);
 assert.match(heading,/<input id="kb-search" name="q"/);
 const shortcuts=home.match(/<div class="kb-hero-actions">([\s\S]*?)<\/div>/)?.[1] || '';
 for(const path of ['styles','flows','servers','replays','search','experiments']){
  assert.ok(shortcuts.includes('href="/'+path+'/"'),path);
 }
 assert.ok(home.indexOf('kb-preview')>home.indexOf('kb-hero-actions'));
 assert.ok(home.indexOf('kb-featured-update')>home.lastIndexOf('kb-preview'));
});

test('home keeps game icons and groups the directory into compact sections',()=>{
 const home=read('./index.html');
 for(const type of ['styles','flows']){
  assert.equal(home.split('class="kb-icon kb-'+type+'"').length-1,6);
 }
 const directory=home.match(/<nav class="hub-index"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
 assert.equal(directory.split('<section>').length-1,4);
 const routes=[...directory.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(routes).size,16);
 for(const path of ['/matches/','/players/','/tech/#support','/nel/','/codes/'])assert.ok(routes.includes(path));
 assert.ok(home.includes('list="hub-suggestions"')&&home.includes('id="hub-suggestions"'));
});
