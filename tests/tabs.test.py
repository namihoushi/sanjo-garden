# 运行：python3 tests/tabs.test.py   （需要 playwright：pip install playwright && playwright install chromium webkit）
# 在真实浏览器里开两个标签页，检查：只有一个主标签页、跟随者不写存档、主标签页关闭后交接、旧存档迁移。
import asyncio, functools, http.server, json, os, sys, threading, time
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
OLD = json.dumps({'day': 7, 't': 100, 'items': {'河石': {'icon': '🪨', 'n': 2}}, 'log': ['旧记录'], 'away': {}, 'last': int(time.time() * 1000) - 600000})
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

async def run(p, engine, nolocks):
    b = await getattr(p, engine).launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if engine == 'chromium' and 'CHROMIUM_PATH' in os.environ else {})); ctx = await b.new_context()
    if nolocks: await ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
    await ctx.add_init_script(f"if(!sessionStorage.getItem('seeded')&&!localStorage.getItem('seeded')){{localStorage.setItem('sanjo-life-v2',{json.dumps(OLD)});localStorage.setItem('seeded','1')}}")
    errs = []
    pages = []
    for _ in range(2):
        pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1500); pages.append(pg)
    a, bp = pages
    leaders = [await pg.evaluate('isLeader') for pg in pages]
    tag = f'{engine}{"（无 Web Locks）" if nolocks else ""}'
    check(leaders == [True, False], f'{tag} 只有第一个标签页是主标签页 {leaders}')
    backup = await a.evaluate("localStorage.getItem('sanjo-life-backup-v1')")
    check(backup == OLD, f'{tag} 旧存档被原样备份')
    v = await a.evaluate("JSON.parse(localStorage.getItem('sanjo-life-v2')).version")
    check(v == 3, f'{tag} 存档版本为 3')
    # 跟随者改内存也不会写进存档
    await bp.evaluate("s.day=9999;save()")
    await a.wait_for_timeout(300)
    d = await a.evaluate("JSON.parse(localStorage.getItem('sanjo-life-v2')).day")
    check(d != 9999, f'{tag} 跟随者调用 save() 不会写入（存档 day={d}）')
    await a.close(); await bp.wait_for_timeout(12500 if nolocks else 1500)
    check(await bp.evaluate('isLeader'), f'{tag} 关闭主标签页后，另一个接手')
    check(not errs, f'{tag} 没有页面报错 {errs[:2]}')
    await b.close()

async def main():
    async with async_playwright() as p:
        engines = sys.argv[1:] or ['chromium']
        for e in engines:
            await run(p, e, False)
            await run(p, e, True)
asyncio.run(main())
print('全部通过' if not fails else f'{fails} 项失败')
sys.exit(1 if fails else 0)
