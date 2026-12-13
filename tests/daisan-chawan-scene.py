# 运行：python3 tests/daisan-chawan-scene.py [输出目录]   （需要 playwright 和 chromium）
# 蔵品《第三只茶碗》（Claude，2026-12-13）：在正式页的书匣『山居異事考』下巻里
#   1. 两件蔵品各自的图都真的载入了（naturalWidth > 0），御不満之像仍是 gofuman.svg；
#   2. 《第三只茶碗》短评照录；3. 不新增 localStorage 键；全程无页面报错。
# 给了输出目录就把蔵品部分截图存下来（看图检查用）。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.clock.install(time='2026-12-13T15:00:00+09:00')
        await pg.goto(URL); await pg.clock.run_for(3000)
        keys0 = await pg.evaluate('Object.keys(localStorage).sort()')
        await pg.evaluate("document.querySelectorAll('#ijikouGe img').forEach(i=>i.loading='eager');"
                          "document.getElementById('gardenCollection').open=true;document.getElementById('ijikouGe').open=true")
        await pg.wait_for_function("[...document.querySelectorAll('#ijikouGe .ig-treasure img')].every(i=>i.complete&&i.naturalWidth>0)", timeout=8000)
        tr = await pg.evaluate('''[...document.querySelectorAll('#ijikouGe .ig-treasure')].map(f=>({id:f.dataset.id,
            src:f.querySelector('img').getAttribute('src'),w:f.querySelector('img').naturalWidth,
            note:f.querySelector('q').textContent,h:f.querySelector('img').getBoundingClientRect().height}))''')
        print('  蔵品：', [(t['id'], t['src'], t['w'], round(t['h'])) for t in tr])
        by = {t['id']: t for t in tr}
        check(by.get('gofuman-no-zou', {}).get('src') == 'assets/gofuman.svg', '御不満之像仍是原图')
        bowl = by.get('daisan-no-chawan')
        check(bool(bowl) and bowl['src'] == 'assets/daisan-chawan.svg' and bowl['w'] > 0, '第三只茶碗的色紙载入了')
        check(bool(bowl) and bowl['note'] == '院中仅有二人，此碗来历不明。', '短评照录')
        check(bool(bowl) and 125 < bowl['h'] < 145, '色紙按 240×270 比例显示（不被拉成掛幅）')
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            el = await pg.query_selector('#ijikouGe .ig-treasure[data-id="gofuman-no-zou"]')
            await el.scroll_into_view_if_needed()
            box1 = await el.bounding_box(); box2 = await (await pg.query_selector('#ijikouGe .ig-treasure[data-id="daisan-no-chawan"]')).bounding_box()
            await pg.screenshot(path=os.path.join(OUT, 'daisan-chawan.png'), clip={'x': box1['x'] - 10, 'y': box1['y'] - 10,
                'width': max(box1['width'], box2['width']) + 20, 'height': box2['y'] + box2['height'] - box1['y'] + 20})
        await pg.clock.run_for(2000)
        keys1 = await pg.evaluate('Object.keys(localStorage).sort()')
        check(set(keys1) <= set(keys0) | {k for k in keys1 if k.startswith('sanjo')} and not any('chawan' in k for k in keys1), '不新增存档键')
        check(not errs, '无页面报错' + (('：' + errs[0]) if errs else ''))
        await b.close()
asyncio.run(main())
print('daisan-chawan-scene: ' + ('全部通过' if not fails else f'{fails} 项未通过'))
sys.exit(1 if fails else 0)
