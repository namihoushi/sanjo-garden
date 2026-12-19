import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        ctx = await b.new_context(viewport={'width':390,'height':844},is_mobile=True,service_workers='block')
        errors = []
        async def start(t):
            page = await ctx.new_page()
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.on('pageerror',lambda e:errors.append(str(e)))
            await page.clock.install(time=t)
            await page.goto(URL)
            await page.wait_for_function("typeof isLeader==='boolean' && s.daybook")
            return page
        a = await start('2027-01-01T20:59:50+09:00')
        await a.close()
        t='2027-01-31T22:00:00+09:00'
        a=await start(t)
        a.set_default_timeout(8000)
        await a.wait_for_function("isLeader&&s.daybook.last==='2027-01-31'")
        await a.click('#gardenCollection>summary')
        await a.click('#hana>summary')
        grid=a.locator('#hana .hana-grid')
        await grid.locator('.found').first.wait_for()
        print(await a.locator('#hana summary').inner_text())
        original=await a.evaluate('JSON.stringify(s.daybook)')
        if OUT:
            os.makedirs(OUT,exist_ok=True)
            await a.evaluate('scrollTo(0,0)')
            await a.screenshot(path=OUT+'/home.png')
            await a.locator('#gardenCollection').screenshot(path=OUT+'/shelf.png')
        await grid.locator('.found').first.click()
        dlg=a.locator('#hanaReader')
        await dlg.get_by_text('读札背').click()
        assert '2027-01' in await dlg.inner_text()
        await dlg.get_by_text('设为匣面').click()
        chosen=await a.evaluate('s.hanaCover')
        await dlg.get_by_text('看画').click()
        if OUT: await a.screenshot(path=OUT+'/reader.png')
        await dlg.get_by_text('后札').click()
        await dlg.get_by_text('合上').click()
        assert original==await a.evaluate('JSON.stringify(s.daybook)')
        await a.locator('#hana select').select_option('1')
        await grid.locator('.trace').first.click()
        assert not await dlg.locator('button').last.is_visible()
        await dlg.get_by_text('合上').click()
        for w in (320,390,1024):
            await a.set_viewport_size(dict(width=w,height=844))
            assert await a.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        await a.reload()
        await a.wait_for_function('Number.isInteger(s.hanaCover)')
        assert chosen==await a.evaluate('s.hanaCover')
        assert await a.evaluate("""async()=>{const all=Array.from({length:60},(_,i)=>{
          const img=new Image();img.src='assets/hanagoyomi/'+String(1+Math.floor(i/5)).padStart(2,'0')+'-'+(1+i%5)+'.svg';return img.decode()
        });await Promise.all(all);return true}""")
        assert not errors,errors
        print('Album passed')
        await b.close()
asyncio.run(main())
