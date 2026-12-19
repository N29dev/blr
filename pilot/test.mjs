import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { gzipSync } from 'node:zlib'

const original = readFileSync('../replays/index.html', 'utf8')
const html = readFileSync('dist/index.html', 'utf8')
const files = [...html.matchAll(/src="\/replays\/(assets\/(?:network|demo|studio)-[\w-]+\.js)"/g)]
  .map(match => readFileSync('dist/' + match[1], 'utf8'))
const [demo, network, studio] = files

test('demo contents and bootstrap order match the original', () => {
  assert.equal(files.length, 3)
  assert.ok(demo.startsWith('let recordings=') && original.includes(demo))
  assert.ok(!html.includes('let recordings='))
  assert.ok(studio.includes('ReplayNetwork'))
  const gzip = text => gzipSync(text).length
  console.log('gzip bytes, original / preview HTML / preview including new scripts',
    gzip(original), gzip(html), gzip(html) + gzip(demo) + gzip(network) + gzip(studio))
})

test('built interpolation matches original across frame boundaries', () => {
  const source = original.slice(original.indexOf('function networkVisualFrame('),
    original.indexOf('function disconnectNetworkDemo('))
  const baseline = runInNewContext(source + '\nnetworkVisualFrame')
  const preview = runInNewContext(network + '\nReplayNetwork.networkVisualFrame')
  const a = { t: 0, players: [{id: 1, cf: [1,2,3,4]}, {id: 2, cf: [5,6,7]}],
    ball: {cf: [0,0,0], state: 'free'} }
  const b = { t: .03, players: [{id: 3, cf: [0,1,2]}, {id: 1, cf: [4,NaN,9,0]}],
    ball: {cf: [1,2,3]} }
  for (const next of [undefined, b, {...b, ball:null}, ...[-1,0,.034,.035].map(t => ({...b,t}))]) {
    for (const time of [-1,0,.015,.03,.1]) {
      assert.deepEqual(structuredClone(preview(a,next,time)), structuredClone(baseline(a,next,time)))
    }
  }
})
