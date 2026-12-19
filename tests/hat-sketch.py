# 直义 · 乌帽子小图（#170）：日记附录里的淡墨折烏帽子（Claude 改为与草木小图同一路没骨淡墨笔触）。
# 检查：iPhone 视口下附录能打开、图在屏内、滤镜 id 唯一、与草木小图同页不冲突、「看当日手记」能跳回该页、无页面报错。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'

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
        # 测试用页面数据：倒数第二天有乌帽子小图，最后一天有草木小图（同时打开两个附录）。
        hat_date = await page.evaluate("""()=>{for(const p of Object.values(s.daybook.pages))if(p.home){delete p.home.hatSketch;delete p.home.plantSketch}
          const ds=Object.keys(s.daybook.pages).sort();const h=ds.at(-2),q=ds.at(-1);
          s.daybook.pages[h].home=s.daybook.pages[h].home||{};s.daybook.pages[h].home.hatSketch='hat';
          s.daybook.pages[q].home=s.daybook.pages[q].home||{};s.daybook.pages[q].home.plantSketch='leaf';save();return h}""")
        await page.reload()
        await page.wait_for_function('isLeader && s.daybook.last==="2027-04-20"',timeout=60000)
        await page.evaluate("""()=>{for(const d of document.querySelectorAll('details'))if(d.contains(document.querySelector('#daybook')))d.open=true}""")
        album = page.locator('#daybook details').filter(has_text='乌帽子小图')
        await album.locator('summary').first.scroll_into_view_if_needed()
        await album.locator('summary').first.click()
        plants = page.locator('#daybook details').filter(has_text='草木小图')
        await plants.locator('summary').first.click()
        ok(hat_date in await album.inner_text(), f'附录写着当日日期 {hat_date}')
        svg = album.locator('svg')
        ok(await svg.is_visible(), '乌帽子小图显示')
        info = await svg.evaluate("""n=>({w:n.getBoundingClientRect().width,r:n.getBoundingClientRect().right,label:n.getAttribute('aria-label'),
          filt:n.querySelector('filter')?.id,used:n.querySelector('g[filter]')?.getAttribute('filter'),
          ids:document.querySelectorAll('[id="'+n.querySelector('filter')?.id+'"]').length,
          all:[...document.querySelectorAll('filter')].map(f=>f.id)})""")
        ok(info['label'] == '两顶乌帽子，一正一斜', f"图注 {info['label']}")
        ok(info['filt'] == 'hatInk' and info['used'] == 'url(#hatInk)' and info['ids'] == 1, '淡墨滤镜有效且 id 唯一')
        ok(len(info['all']) == len(set(info['all'])), f"页面上所有滤镜 id 不重复（{len(info['all'])} 个）")
        ok(0 < info['w'] <= 390 and info['r'] <= 390, f"宽度在屏内（{info['w']:.0f}px）")
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            await album.screenshot(path=os.path.join(OUT, 'hat-sketch.png'))
        await album.get_by_role('button', name='看当日手记').click()
        await page.wait_for_timeout(300)
        ok(hat_date in await page.locator('#daybook').inner_text(), '「看当日手记」跳到该页')
        ok(await page.locator('#daybook').evaluate('n=>n.scrollWidth<=n.clientWidth+1'), '日记框没有横向溢出')
        ok(not errors, f'无页面报错 {errors}')
        await b.close()
    print('全部通过')

asyncio.run(main())
