"""Service worker: a returning visitor never mixes a fresh page with stale scripts.

GitHub Pages answers every file with Cache-Control: max-age=600.  The service worker
is network-first, but a plain fetch() inside it still lets the browser's HTTP cache
answer, so after a deploy a phone could run a new index.html with a ten-minute-old
unversioned env.js / almanac.js (or an old index.html with new ?v= scripts, since a
static host ignores the query) and stop at the raw first paint.

This serves the real page with max-age=600 and a content ETag, lets sw.js take
control, then changes almanac.js on the "server" and navigates again: the page must
see the new file (revalidated with 304/200), not the HTTP-cached one.  It also checks
the offline fallback still works, and that nothing in localStorage is touched.

  python3 tests/sw-revalidate.py            (current sw.js)
  python3 tests/sw-revalidate.py old.js     (negative control: serve another sw.js)
"""
import asyncio, functools, hashlib, http.server, os, shutil, sys, tempfile, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ALT_SW = sys.argv[1] if len(sys.argv) > 1 else None
STATE = {'rev': 0, 'hits': 0}

class Pages(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600')
        super().end_headers()
    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/almanac.js' or (ALT_SW and path == '/sw.js'):
            if path == '/almanac.js':
                STATE['hits'] += 1
                body = open(os.path.join(ROOT, 'almanac.js'), 'rb').read() + \
                    (';window.__almanacRev=%d;\n' % STATE['rev']).encode()
            else:
                body = open(ALT_SW, 'rb').read()
            tag = '"%s"' % hashlib.sha1(body).hexdigest()[:16]
            if self.headers.get('If-None-Match') == tag:
                self.send_response(304); self.send_header('ETag', tag); self.end_headers(); return
            self.send_response(200)
            self.send_header('Content-Type', 'text/javascript')
            self.send_header('Content-Length', str(len(body)))
            self.send_header('ETag', tag)
            self.end_headers(); self.wfile.write(body); return
        super().do_GET()

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Pages, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'

async def main():
    fails = []
    def check(ok, name):
        print(('ok   ' if ok else 'NG   ') + name)
        if not ok: fails.append(name)
    errors = []
    profile = tempfile.mkdtemp(prefix='sanjo-sw-')
    async with async_playwright() as p:
        async def visit(js, offline=False, first=False):
            # A fresh browser on the same profile each time, like reopening the home-screen app:
            # the disk HTTP cache and the service worker survive, the in-memory cache does not.
            ctx = await p.chromium.launch_persistent_context(profile, executable_path=os.getenv('CHROMIUM_PATH'),
                                                             viewport={'width': 390, 'height': 844}, offline=offline)
            pg = ctx.pages[0] if ctx.pages else await ctx.new_page()
            pg.on('pageerror', lambda e: errors.append(str(e)))
            await pg.goto(URL)
            if first:
                await pg.evaluate("navigator.serviceWorker.ready")
                await pg.wait_for_function("!!navigator.serviceWorker.controller", timeout=15000)
            await pg.wait_for_timeout(2000)
            out = await pg.evaluate(js); await ctx.close(); return out
        keys = "JSON.stringify(Object.keys(localStorage).sort())"
        before = await visit(keys, first=True)
        check(await visit("window.__almanacRev") == 0, 'controlled page loads almanac.js rev 0')
        STATE['rev'] = 1
        rev = await visit("window.__almanacRev")
        check(rev == 1, f'after a deploy the next visit sees the new file (got rev {rev})')
        hits = STATE['hits']
        rev = await visit("window.__almanacRev")
        check(STATE['hits'] > hits and rev == 1, 'unchanged file is revalidated with the server and still runs')
        check(await visit("document.getElementById('bootStatus').hidden && !!window.SanjoPresentation"),
              'live garden starts (boot status hidden)')
        check(await visit("!!window.SanjoPresentation && document.getElementById('bootStatus').hidden", offline=True),
              'offline: page still starts from the cache')
        check(await visit(keys) == before, 'localStorage keys untouched by the service worker')
        check(not errors, 'no page errors ' + ('; '.join(errors[:2])))
    shutil.rmtree(profile, ignore_errors=True)
    print('ALL OK' if not fails else f'{len(fails)} failed')
    sys.exit(1 if fails else 0)

asyncio.run(main())
