# Replay Studio build experiment

Use Node 22.12+ or Node 24, npm and Python 3. From the repository root run

```sh
cd pilot
npm ci
npm test
python3 preview.py
```

Open http://127.0.0.1:4173/replays/ locally. The server overlays the generated page and its three assets on the checkout. All other resources come from the checkout. Keep the server on localhost. The build directory alone is incomplete.

The pilot leaves the production page and deployment unchanged. Vite compiles the TypeScript interpolation function, extracts the original synthetic demo and minifies the classic player script without renaming shared globals. It generates content hashes and preload hints for those three scripts. Existing external scripts keep their original order and URLs.

The build relies on the current inline bootstrap structure. The tests compare interpolation against the original function, verify demo extraction and report gzip sizes excluding unchanged resources. Before wider adoption, move the bootstrap into maintained source modules and remove the temporary source matching. Measure cold and repeat loads on real devices before changing deployment.
