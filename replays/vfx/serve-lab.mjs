import { createReadStream } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, extname, join, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';

const repository = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.opus': 'audio/ogg',
  '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.gz': 'application/gzip' };
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const allowedLeaf = name => typeof name === 'string' && /^[\w.-]+$/.test(name) && name !== '.' && name !== '..';
const allowedPack = pathname => /^(?:effects|assets)\/[\w.-]+$/.test(pathname) && allowedLeaf(basename(pathname));

export async function serveVisualLab({ sceneDir, animationDir, vfxDir, port = 8771 }) {
  const config = await readJson(join(sceneDir, 'scene.json'));
  const animation = await readJson(join(animationDir, 'catalogue.json'));
  const vfx = await readJson(join(vfxDir, 'vfx-catalogue.json'));
  if (animation.version !== 1 || vfx.version !== 1) throw Error('Unsupported private lab pack.');
  const privateRoutes = new Map([
    ['scene', join(sceneDir, 'scene.json')], ['recording', join(sceneDir, 'recording.json')],
    ['animation-catalogue', join(animationDir, 'catalogue.json')], ['vfx-catalogue', join(vfxDir, 'vfx-catalogue.json')]
  ]);
  for (const entry of animation.items) if (entry.source && /^[1-9]\d{0,15}$/.test(entry.id)) {
    privateRoutes.set('animation/' + entry.id, join(animationDir, 'clips', entry.id + '.json.gz'));
  }
  for (const item of [...vfx.effects, ...vfx.resources]) if (allowedPack(item.path)) {
    privateRoutes.set('vfx/' + item.path, join(vfxDir, item.path));
  }
  for (const item of config.audio ?? []) if (allowedLeaf(item.file)) {
    privateRoutes.set('audio/' + item.file, join(sceneDir, 'audio', item.file));
  }
  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + server.address().port;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'");
    if (req.headers.host !== host || req.headers.origin && req.headers.origin !== 'http://' + host ||
      ['same-site', 'cross-site'].includes(req.headers['sec-fetch-site'])) {
      res.writeHead(403).end();
      return;
    }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
    const path = req.url.split('?')[0];
    if (path === '/' || path === '/visual-lab/') {
      res.writeHead(302, { Location: '/replays/?visualLab=1' }).end();
      return;
    }
    try {
      let file;
      const prefix = '/visual-lab/assets/';
      if (path.startsWith(prefix)) {
        file = privateRoutes.get(path.slice(prefix.length));
      } else if (/^\/(?:replays|assets|field|shared)\/[\w./-]*$|^\/[\w.-]+\.(?:css|js)$/.test(path) && !path.split('/').some(part => part.startsWith('.'))) {
        const candidate = resolve(repository, '.' + path + (path.endsWith('/') ? 'index.html' : ''));
        if (candidate.startsWith(repository + sep)) {
          const verified = await realpath(candidate);
          if (verified.startsWith(repository + sep) && types[extname(verified)]) file = verified;
        }
      }
      if (!file) throw Error('Unavailable');
      const info = await stat(file);
      if (!info.isFile()) throw Error('Unavailable');
      res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Content-Length': info.size });
      if (req.method === 'HEAD') res.end();
      else pipeline(createReadStream(file), res, () => {});
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ready, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', ready);
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [sceneDir, animationDir, vfxDir, port = '8771'] = process.argv.slice(2);
    if (!sceneDir || !animationDir || !vfxDir) throw Error('Usage: node replays/vfx/serve-lab.mjs <scene-dir> <animation-pack> <vfx-pack> [port]');
    const server = await serveVisualLab({ sceneDir, animationDir, vfxDir, port: Number(port) });
    console.log('Visual Research Lab at http://127.0.0.1:' + server.address().port + '/visual-lab/');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
