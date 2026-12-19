# 直义 · 草木小图：日记附录里的淡墨小图（#158 的五个形态，Claude 改为没骨淡墨笔触）。
# 检查：五个形态都能在正式页面的日记附录里显示、不溢出、滤镜 id 唯一、无页面报错。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
STAGES = ['shoot','leaf','flower','fruit','dormant']

def ok(cond, msg):
    print(('  ok   ' if cond else '  FAIL ') + msg)
    if not cond: raise SystemExit(1)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        ctx = await b.new_context(viewport={'width':390,'height':844},is_mobile=True,service_workers='block')
        errors = []
        async def start(t):
            page = await ctx.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            await page.clock.install(time=t)
            await page.goto(URL)
            await page.wait_for_function("typeof isLeader==='boolean' && s.daybook")
            return page
        page = await start('2027-04-14T20:59:50+09:00')
        await page.clock.fast_forward(12000)
        await page.wait_for_function('s.daybook.last==="2027-04-14"')
        await page.close()
        page = await start('2027-04-20T22:00:00+09:00')
        await page.wait_for_function('s.daybook.last==="2027-04-20"',timeout=90000)
        # 把五个形态写进最近五天的手记页（只是测试用的页面数据）。
        await page.evaluate("""(stages)=>{const ds=Object.keys(s.daybook.pages).sort().slice(-5);
          ds.forEach((d,i)=>{const p=s.daybook.pages[d];p.home=p.home||{};p.home.plantSketch=stages[i]});save()}""", STAGES)
        await page.reload()
        await page.wait_for_function('isLeader && s.daybook.last==="2027-04-20"',timeout=60000)
        await page.evaluate("""()=>{for(const d of document.querySelectorAll('details'))if(d.contains(document.querySelector('#daybook')))d.open=true}""")
        album = page.locator('#daybook details').filter(has_text='草木小图')
        await album.locator('summary').first.scroll_into_view_if_needed()
        await album.locator('summary').first.click()
        n = await album.locator('option').count()
        ok(n == 5, f'附录里有 5 张草木小图（{n}）')
        seen = set()
        for i in range(n):
            await album.locator('select').select_option(str(i))
            svg = album.locator('svg')
            ok(await svg.is_visible(), f'第 {i+1} 张显示')
            info = await svg.evaluate("""n=>({w:n.getBoundingClientRect().width,label:n.getAttribute('aria-label'),
              filt:n.querySelector('filter')?.id,used:n.querySelector('g[filter]')?.getAttribute('filter'),
              ids:document.querySelectorAll('[id="'+n.querySelector('filter')?.id+'"]').length})""")
            ok(info['filt'] and info['used'] == f"url(#{info['filt']})" and info['ids'] == 1, f"滤镜 {info['filt']} 有效且 id 唯一")
            ok(0 < info['w'] <= 390, f"宽度在屏内（{info['w']:.0f}px）")
            seen.add(info['label'])
            if OUT:
                os.makedirs(OUT, exist_ok=True)
                await album.screenshot(path=os.path.join(OUT, f'plant-{i}.png'))
        ok(len(seen) == 5, '五种形态各不相同')
        ok(await page.locator('#daybook').evaluate('n=>n.scrollWidth<=n.clientWidth+1'), '日记框没有横向溢出')
        ok(not errors, f'无页面报错 {errors}')
        await b.close()
    print('全部通过')

asyncio.run(main())
