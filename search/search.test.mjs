import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {makeSearch} from './rank.mjs';
import {catalog} from './catalog.mjs';
const readText=path=>readFileSync(path,'utf8');
const articles=await catalog(path=>JSON.parse(readText(path)),readText);
const find=makeSearch(articles);
test('current wiki records are searchable by effect, owner, stats and text',()=>{
  assert.equal(find('iframes')[0].url,'/mechanics/#protection');
  assert.equal(find('plan for heel center')[0].url,'/guides/#return');
  assert.equal(find('Nagi')[0].url,'/styles/nagi/');
  assert.equal(find('deflects an incoming shot')[0].name,'Mirror Shield');
  assert.ok(!find('Mirror Shield').some(r=>r.body.includes('DragonicVolley')));
  assert.equal(find('roulette shot 22.95')[0].name,'Roulette Shot');
  assert.ok(find('receiver speed').some(r=>r.url==='/flows/ice/'));
  assert.ok(find('Nagi trap shot cooldown')[0].url.includes('#move-'));
  assert.equal(find('NEL offers')[0].url,'/nel/#teams');
  assert.deepEqual(find('   '),[]);
});
test('search points to local pages and the old chat redirects',()=>{
  for(const item of articles){
    assert.ok(item.url.startsWith("/") && !item.url.startsWith("//"));
    const path=item.url.split(/[?#]/)[0];
    assert.ok(existsSync('.'+path+(path.endsWith('/')?'index.html':'')),item.url);
  }
  assert.match(readFileSync('ai/index.html','utf8'),/location.replace\('\/search\//);
  for(const path of ['site-experience.js','index.html','ai/index.html']){
    assert.doesNotMatch(readFileSync(path,'utf8'),/Ask BL:R|chat\.mjs|href="\/ai\//);
  }
});
