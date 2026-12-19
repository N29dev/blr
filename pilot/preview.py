"""Serve the built replay over the original static site on localhost."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'pilot/dist'


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def translate_path(self, path):
        url = urlsplit(path).path
        if url in ('/replays/', '/replays/index.html'):
            return str(DIST / 'index.html')
        if url.startswith('/replays/assets/'):
            asset = DIST / 'assets' / Path(url).name
            if asset.is_file():
                return str(asset)
        return super().translate_path(path)


if __name__ == '__main__':
    print('Preview at http://127.0.0.1:4173/replays/')
    ThreadingHTTPServer(('127.0.0.1', 4173), Preview).serve_forever()
