import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { pipeline } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { createGunzip } from 'node:zlib';
import { readPack } from './library.mjs';

const staticFiles = new Map([
  ['/', ['./index.html', 'text/html; charset=utf-8']],
  ['/preview.css', ['./preview.css', 'text/css; charset=utf-8']],
  ['/preview.mjs', ['./preview.mjs', 'text/javascript; charset=utf-8']],
  ['/cache.mjs', ['./cache.mjs', 'text/javascript; charset=utf-8']],
  ['/playback.mjs', ['./playback.mjs', 'text/javascript; charset=utf-8']],
  ['/motion.js', ['../motion.js', 'text/javascript; charset=utf-8']],
  ['/avatars.js', ['../avatars.js', 'text/javascript; charset=utf-8']]
]);
const json = 'application/json; charset=utf-8';

export async function servePreview(directory, port = 0) {
  const manifest = readPack(directory);
  const available = new Set(manifest.items.filter(item => item.source).map(item => item.id));
  const catalogue = JSON.stringify(manifest);
  const coverage = manifest.coverage ? new Map([
    ['/api/coverage', ['coverage.json', json]],
    ['/coverage', ['coverage.html', 'text/html; charset=utf-8']]
  ]) : new Map();
  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + server.address().port;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)
        || ['cross-site', 'same-site'].includes(req.headers['sec-fetch-site'])) {
      res.writeHead(403).end('Local preview only');
      return;
    }
    if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET' }).end();
      return;
    }
    const path = req.url.split('?')[0];
    try {
      if (path === '/api/catalogue') {
        res.writeHead(200, { 'Content-Type': json }).end(catalogue);
        return;
      }
      if (coverage.has(path)) {
        const [file, contentType] = coverage.get(path);
        const body = await readFile(join(directory, file));
        res.writeHead(200, { 'Content-Type': contentType }).end(body);
        return;
      }
      const match = /^\/api\/clips\/([1-9]\d{0,15})$/.exec(path);
      if (match && available.has(match[1])) {
        const file = createReadStream(join(directory, 'clips', match[1] + '.json.gz'));
        file.once('error', () => {
          if (!res.headersSent) res.writeHead(404).end('Animation file unavailable');
        });
        file.once('open', () => {
          const gzip = /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'] ?? '');
          res.setHeader('Content-Type', json);
          if (gzip) {
            res.setHeader('Content-Encoding', 'gzip');
            pipeline(file, res, () => {});
          } else {
            pipeline(file, createGunzip(), res, () => {});
          }
        });
        return;
      }
      if (staticFiles.has(path)) {
        const [file, contentType] = staticFiles.get(path);
        const body = await readFile(new URL(file, import.meta.url));
        res.writeHead(200, { 'Content-Type': contentType }).end(body);
        return;
      }
      res.writeHead(404).end('Not found');
    } catch {
      res.writeHead(500).end('Could not read preview file');
    }
  });
  await new Promise((ready, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', ready);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [directory, port = '8765'] = process.argv.slice(2);
  if (!directory) {
    console.error('Usage: node replays/animation-preview/serve.mjs <private-pack-dir> [port]');
    process.exitCode = 1;
  } else {
    try {
      const server = await servePreview(resolve(directory), Number(port));
      console.log('BL:R Hub animation preview at http://127.0.0.1:' + server.address().port + '/');
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
