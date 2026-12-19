import { readFileSync } from 'node:fs'
import { defineConfig, transformWithEsbuild } from 'vite'

// Build a preview overlay. The existing page remains the baseline for comparison.
export default defineConfig({
  build: {
    target: 'es2022',
    lib: { entry: 'network.ts', name: 'ReplayNetwork', formats: ['iife'] },
    rollupOptions: { output: { assetFileNames: 'assets/[name]-[hash][extname]', entryFileNames: 'assets/network-[hash].js' } }
  },
  plugins: [{
    name: 'replay-preview',
    async generateBundle(_, bundle) {
      const original = readFileSync('../replays/index.html', 'utf8')
      const demo = /^let recordings=(\[.*\]);$/m.exec(original)
      const fn = /^function networkVisualFrame\(a,b,at\)\{[^]*?^\}/m.exec(original)
      const entry = Object.values(bundle).find(file => file.isEntry)
      if (!demo || !fn || !entry || !original.includes('<script>\nconst $=id=>'))
        this.error('Replay bootstrap changed. Review the pilot extraction.')
      JSON.parse(demo[1])
      const id = this.emitFile({ type: 'asset', name: 'demo.js', source: demo[0] })
      // Classic scripts share globals with the page and plugins. Keep all identifiers.
      const start = original.indexOf('<script>\nconst $=id=>')
      const end = original.indexOf('</script>', start)
      const source = original.slice(start + 8, end)
      if (!source.includes(demo[0]) || !source.includes(fn[0])) this.error('Wrong bootstrap')
      const { code } = await transformWithEsbuild(
        source.replace(demo[0], '').replace(fn[0], 'const { networkVisualFrame } = ReplayNetwork;'),
        'studio.js', { minifyWhitespace: true, minifySyntax: true, target: 'es2022' }
      )
      const studio = this.emitFile({ type: 'asset', name: 'studio.js', source: code })
      const assets = [this.getFileName(id), entry.fileName, this.getFileName(studio)]
      const scripts = assets.map(file => '<script src="/replays/' + file + '"></script>').join('')
      const hints = assets.map(file =>
        '<link rel="preload" as="script" href="/replays/' + file + '">').join('')
      const html = original.slice(0, start).replace('</head>', hints + '</head>') +
        scripts + original.slice(end + 9)
      this.emitFile({ type: 'asset', fileName: 'index.html', source: html })
    }
  }]
})
