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
        assert not errors,errors
        await pg.evaluate("document.querySelector('.mountain-zoom button').click()")
        assert await pg.locator('[data-resident] .dango').count()==2
        if OUT:
            os.makedirs(OUT,exist_ok=True)
            await pg.locator('.mountain-shell').screenshot(path=os.path.join(OUT,'map.png'))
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
        assert not errors,errors
        await scene('study','jizo','reading')
        assert await pg.locator('#bro .dg-pen').count()==1,errors
        await scene('tea','tea','sutra')
        assert await pg.locator('#bro .dg-tea').count()==1
        await scene('nap','nap','tea')
        assert await pg.locator('#bro .dg-nod').count()==1
        await scene('meal','supper','supper')
        assert await pg.locator('main > svg .dg-tea').count()==2
        await pg.evaluate('''()=>{
          for(const a of Object.values(s.livingHistory.actors))Object.assign(a,{id:'incense',scene:'shrine'});
          SanjoPresentation.openScene('shrine');paint()
        }''')
        assert await pg.locator('#bro .dg-nod').count()>=1
        if OUT:
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT,'shrine.png'))
        before=await pg.evaluate('s.livingHistory.outfit.v')
        await pg.evaluate("document.querySelector('.mountain-return button:last-child').click()")
        assert not await pg.locator('main > svg .dango').count()
        assert before==await pg.evaluate('s.livingHistory.outfit.v')
        await pg.evaluate("document.querySelector('.mountain-return button:last-child').click()")
        await pg.evaluate("""()=>{SanjoCompanionship.current=()=>({room:'bedroom',sleep:{near:true,bro:true,tada:true,cat:true}});
          SanjoPresentation.openScene('bedroom');paint()}""")
        assert await pg.locator('[data-layer=fusuma]').count()==2,errors
        if OUT:
            await pg.locator('main > svg').screenshot(path=os.path.join(OUT,'bed.png'))
        await pg.emulate_media(reduced_motion='reduce')
        assert await pg.evaluate("Array.from(document.querySelectorAll('.dango *')).every(n=>getComputedStyle(n).animationName==='none')")
        await pg.set_viewport_size({'width':390,'height':844})
        assert await pg.evaluate("document.querySelector('.mountain-return button:last-child').getBoundingClientRect().right<=390")
        await pg.reload()
        await pg.wait_for_selector('[data-resident] .dango',state='attached',timeout=6000)
        assert not errors,errors
        await browser.close()
        print('PASS map, detail, pen, tea, nap, restore and reload')
asyncio.run(main())
