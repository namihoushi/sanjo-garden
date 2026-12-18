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
        b=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        pg=await b.new_page(viewport={'width':390,'height':844},service_workers='block')
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        await pg.clock.install(time='2027-01-13T13:05:00+09:00')
        await pg.goto(URL)
        await pg.clock.run_for(2400)
        await pg.evaluate("""()=>{
          const t=Date.parse('2027-01-01T00:00+09:00'),state={};
          SanjoDaybook.enable(state,t,Env.at);
          SanjoLife.advance(state,t,t+90*864e5,Env.at);
          s.daybook=state.daybook;
          for(const d of document.querySelectorAll('details'))if(d.contains(document.querySelector('#daybook')))d.open=true;
          renderDaybook(s);
        }""")
        for name,file in [('写生小册','art'),('溪边对读','water')]:
            box=pg.locator('#daybook details').filter(has_text=name)
            await box.locator('summary').click(timeout=4000)
            await box.locator('select').select_option(index=1,timeout=4000)
            assert await box.evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
            if file=='art':
                assert await box.locator('svg').is_visible()
            if OUT:
                os.makedirs(OUT,exist_ok=True)
                await box.screenshot(path=os.path.join(OUT,file+'.png'),timeout=5000)
            await box.locator('button').click(timeout=4000)
        assert not errors,errors
        await b.close()
        print('Mobile albums OK')
asyncio.run(main())
