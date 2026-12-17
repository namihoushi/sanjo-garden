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
            page.on('pageerror',lambda e:errors.append(str(e)))
            await page.clock.install(time=t)
            await page.goto(URL)
            await page.wait_for_function("typeof isLeader==='boolean' && s.daybook")
            return page
        a = await start('2027-01-01T20:59:50+09:00')
        assert await a.evaluate('isLeader && !s.daybook.last')
        await a.evaluate("diaryEntry('直义','旧文还在','旧稿');save()")
        await a.clock.fast_forward(12000)
        await a.wait_for_function('s.daybook.last==="2027-01-01"')
        first = await a.evaluate('s.daybook.pages')
        await a.clock.fast_forward(3*3600*1000)
        assert first == await a.evaluate('s.daybook.pages')
        await a.close()
        t='2027-01-31T22:00:00+09:00'
        a = await start(t)
        await a.wait_for_function('s.daybook.last==="2027-01-31"',timeout=90000)
        pages=await a.evaluate('s.daybook.pages')
        assert len(pages)==31 and pages['2027-01-01']==first['2027-01-01']
        assert '旧文还在' in await a.locator('#diary').text_content()
        f=await start(t)
        assert not await f.evaluate('isLeader')
        assert await f.evaluate('s.daybook.pages')==pages
        await a.evaluate("""()=>{for(const d of document.querySelectorAll('details'))if(d.contains(document.querySelector('#daybook')))d.open=true}""")
        box=a.locator('#daybook')
        await box.scroll_into_view_if_needed(timeout=5000)
        await box.locator('select').nth(1).select_option('3')
        await box.locator('select').nth(2).select_option('1')
        assert await box.locator('article').count()==1
        await box.locator('select').nth(2).select_option('0')
        await box.locator('nav button').last.click()
        assert await box.locator('select').nth(1).input_value()=='4'
        assert await box.evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
        if OUT:
            os.makedirs(OUT,exist_ok=True)
            await box.screenshot(path=os.path.join(OUT,'phone.png'))
        recap=box.locator('#absenceSummary')
        assert '60篇手记' in await recap.inner_text()
        await recap.locator('button').click()
        assert await box.locator('select').nth(1).input_value()=='1'
        album=box.locator('details').filter(has_text='尊氏画册')
        await album.locator('summary').click()
        assert await album.locator('svg').is_visible()
        if OUT:
            await album.screenshot(path=os.path.join(OUT,'album.png'))
        date=await album.locator('option:checked').inner_text()
        await album.locator('button').click()
        assert int(await box.locator('select').nth(1).input_value())==int(date[-2:])-1
        await a.close()
        await f.wait_for_function('isLeader')
        await f.reload()
        await f.wait_for_function('isLeader')
        assert await f.evaluate('s.daybook.pages')==pages
        assert not errors,errors
        print('PASS JST evening, midnight, 30 days offline, old diary, reader, ownership transfer, reload')
        await b.close()

asyncio.run(main())
