# Browser fixture for the real shrine and private letter form.
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="shrine"]');if(!r)return 'no-roof';
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('.mountain-context button')].find(x=>x.textContent==='进入小佛堂');
  if(!b)return 'no-button';b.click();return SanjoMountain.indoor()})()'''
from datetime import datetime, timezone
async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for kind,slot in [('sleeve',2000084),('lap',2009849)]:
            pg=await browser.new_page(viewport={'width':900,'height':1000},service_workers='block')
            errors=[]
            pg.on('pageerror',lambda e:errors.append(str(e)))
            await pg.clock.install(time=datetime.fromtimestamp(slot*900+300,timezone.utc))
            await pg.goto(URL)
            await pg.evaluate("""()=>{manual=Date.now()+90000;s.away={};s.story=null;s.storyCaption='';
              const copy={};SanjoLife.advance(copy,Date.parse('2027-01-01T00:00:00+09:00'),Date.now(),Env.at)
              s.livingHistory=copy.livingHistory;paint()}""")
            assert await pg.evaluate(ENTER)=='shrine'
            await pg.clock.run_for(2300)
            print(kind,errors,await pg.evaluate("()=>[SanjoLife.moment(s,simMs())?.id,document.querySelector('#hallPractice')?.textContent]"))
            assert await pg.evaluate("SanjoLife.moment(s,simMs())?.id")==kind
            if OUT:await pg.locator('main > svg').screenshot(path=OUT+'/'+kind+'.png')
            if kind=='sleeve':
                assert await pg.locator('[data-doorway]').count()
            else:
                assert await pg.locator('#cat').evaluate("n=>n.style.opacity==='1'")
            await pg.clock.run_for(11800)
            msg=await pg.locator('#hallPractice').text_content()
            print(msg)
            assert ('三次' if kind=='sleeve' else '尚未醒') in msg
            if OUT:await pg.locator('main > svg').screenshot(path=OUT+'/'+kind+'-answer.png')
            assert not errors,errors
            await pg.close()
        await browser.close()
asyncio.run(main())
