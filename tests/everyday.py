import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="veranda"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''

async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        pg=await browser.new_page(viewport={'width':950,'height':1040},service_workers='block')
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        await pg.clock.install(time='2027-09-17T15:45:00+09:00')
        await pg.goto(URL)
        await pg.clock.run_for(1600)
        await pg.evaluate(ENTER)
        async def scene(name,bro,tada,portion=0):
            await pg.evaluate("""([bro,tada,portion])=>{
              s.away={};s.story=null;s.storyCaption='';
              const h=s.livingHistory;
              const actor=id=>({id,scene:'veranda',status:'active',since:h.cursor-portion,until:h.cursor+2});
              h.actors={'尊氏':actor(bro),'直义':actor(tada)};
              h.garden.cat={scene:'veranda',action:'sleep'};
              SanjoPresentation.openScene('veranda');paint()
            }""",[bro,tada,portion])
            await pg.wait_for_timeout(1100)
            if OUT:
                os.makedirs(OUT,exist_ok=True)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT,name+'.png'))
        await scene('supper','supper','supper')
        assert await pg.locator('#dailyProps [data-portion="0"]').count()==2
        assert await pg.locator('.meal-hand').count()==2
        await scene('late','supper','rest',1)
        assert await pg.locator('#dailyProps [data-portion="1"]').count()==1
        await scene('nap','nap','reading')
        assert await pg.locator('#dailyProps [data-portion]').count()==0
        assert await pg.locator('#bro[data-action=doze][data-attention=still]').count()==1
        await scene('air','rest','airing')
        assert await pg.locator('#dailyProps [data-airing]').count()==1
        await pg.evaluate("SanjoPresentation.openScene('study');paint()")
        assert await pg.locator('#dailyProps g').count()==0
        assert not errors,errors
        await browser.close()
        print('PASS supper, portions, doze, airing, scene changes')

asyncio.run(main())
