import test from 'node:test';
import assert from 'node:assert/strict';
import {rewrite,versionedAsset} from './build-site.mjs';
const build='a'.repeat(40),files=new Set(['site-experience.js','replays/import.js','replays/worker.js','style.css','replays/main.mjs','site-updater.js']);
test('versions local code but preserves media, external links, existing query and fragment',()=>{
 const src='<head><link href="/style.css"><script src="import.js?v=16#x"></script><script src="https://example.com/x.js"></script><img src="/ball.png"></head>';
 const output=rewrite(src,'replays/index.html',files,build);
 assert.ok(output.includes('/style.css?__build='+build));
 assert.ok(output.includes('import.js?v=16&__build='+build+'#x'));
 assert.ok(output.includes('https://example.com/x.js'));
 assert.ok(output.includes('/ball.png'));
 assert.ok(output.includes('name="blr-build" content="'+build+'"'));
});
test('versions local dynamic imports and workers without changing external or missing files',()=>{
 const source="import('./main.mjs'); new Worker('/replays/worker.js?v=2'); import('missing.js');";
 const output=rewrite(source,'replays/import.js',files,build);
 assert.ok(output.includes('./main.mjs?__build='+build));
 assert.ok(output.includes('/replays/worker.js?v=2&__build='+build));
 assert.ok(output.includes("import('missing.js')"));
 assert.equal(versionedAsset('/style.css?__build=old','index.html',files,build),'/style.css?__build='+build);
});

test('global navigation assets are injected into public pages, including legacy archives',()=>{
 const assets=new Set([...files,'site-transitions.css','site-transitions.js']);
 const html='<html><head><title>Hub</title></head><body><main>Page</main></body></html>';
 for(const path of ['index.html','styles/index.html','styles/nagi/index.html','flows/trap/index.html','players/index.html','matches/index.html','servers/index.html','tech/index.html','replays/index.html','experiments/index.html']){
  const output=rewrite(html,path,assets,build);
  assert.ok(output.includes('/site-transitions.css?__build='+build),path);
  assert.ok(output.includes('/site-transitions.js?__build='+build),path);
 }
 for(const path of ['embed/index.html','tech/admin/index.html','leaderboard/admin.html','replays-dev/index.html','replays/vfx-lab/index.html']){
  assert.ok(!rewrite(html,path,assets,build).includes('/site-transitions.css'),path);
 }
 assert.ok(!rewrite('<head><meta http-equiv="refresh" content="0;url=/"></head><body></body>','wiki/index.html',assets,build).includes('/site-transitions.css'));
});
