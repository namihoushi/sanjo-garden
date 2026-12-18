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
        b=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        pg=await b.new_page(viewport={'width':950,'height':1050},service_workers='block')
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        await pg.clock.install(time='2027-01-13T13:05:00+09:00')
        await pg.goto(URL)
        await pg.clock.run_for(2400)
        await pg.evaluate(ENTER)
        if OUT: os.makedirs(OUT,exist_ok=True)
        async def separate():
            assert await pg.evaluate('''()=>{
              const art=document.querySelector('main > svg [data-landscape]').getBoundingClientRect();
              const idol=document.querySelector('#jizo').getBoundingClientRect();
              const svg=document.querySelector('main > svg');
              const edge=new DOMPoint(484,0).matrixTransform(svg.getScreenCTM());
              return art.width>0 && art.left>edge.x && art.left>idol.right;
            }''')
        for scene in ['study','bedroom','shrine','robata','veranda']:
            await pg.evaluate("""name=>{
              s.away={};s.story=null;s.storyCaption='';
              const h=s.livingHistory;
              if(name==='study')h.actors={'尊氏':{id:'jizo',scene:name,status:'active'},'直义':{id:'reading',scene:name,status:'active'}};
              SanjoPresentation.openScene(name);paint()
            }""",scene)
            await pg.wait_for_timeout(1350)
            assert (await pg.locator('#roomPrint').get_attribute('data-key')).startswith(scene+'/') and not errors,errors
            if scene=='study': await separate()
            if OUT: await pg.locator('main > svg').screenshot(path=os.path.join(OUT,scene+'.png'),timeout=5000)
        await pg.set_viewport_size({'width':390,'height':844})
        await pg.evaluate("SanjoPresentation.openScene('study');paint()")
        await pg.wait_for_timeout(1400)
        await separate()
        if OUT: await pg.locator('main > svg').screenshot(path=os.path.join(OUT,'phone.png'))
        assert not errors,errors
        await b.close()
        print('room smoke OK')
asyncio.run(main())
