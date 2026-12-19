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
        a=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2 if OUT else 1,service_workers='block')
        a.set_default_timeout(5000)
        errors=[]
        a.on('pageerror',lambda e:errors.append(str(e)))
        await a.clock.install(time='2027-01-10T17:00:00+09:00')
        # Isolate a quiet arrival from the random opening conversation.
        await a.route('**/content/scene-dialogues.js*',lambda r:r.fulfill(body='window.SanjoDialogue=[]',content_type='application/javascript'))
        await a.goto(URL)
        await a.evaluate("""()=>{manual=Date.now()+30000;s.away={};s.story=null;s.storyCaption='';s.pose='sit';paint();
          document.getElementById('dialog').nextElementSibling.textContent=''}""")
        await a.clock.run_for(5100)
        line=a.locator('#quietDusk')
        assert await line.is_visible()
        await a.wait_for_timeout(1600)
        assert await line.evaluate('n=>+getComputedStyle(n).opacity')>.6
        if OUT:
            os.makedirs(OUT,exist_ok=True)
            await a.screenshot(path=OUT+'/dusk.png'); await a.locator('.mountain-shell').screenshot(path=OUT+'/dusk-shell.png')
        await a.evaluate("document.querySelector('#dialog').nextElementSibling.textContent='尊氏 · ……'")
        await a.clock.run_for(1100)
        assert not await line.is_visible()
        await a.evaluate("document.querySelector('#dialog').nextElementSibling.textContent=''")
        await a.clock.run_for(4500)
        assert not await line.is_visible()
        await a.click('#mountainTargets .mountain-target[aria-label^="溪边"]')
        await a.get_by_text('到溪边近看',exact=True).click()
        await a.click('[aria-label="近看漱玉"]')
        await a.click('#inspectionNote .stone-open')
        assert await a.locator('#stoneBook > details:not(#stoneLetters)').count()==4
        await a.locator('#stoneBook > details:not(#stoneLetters) summary').first.click()
        if OUT:await a.screenshot(path=OUT+'/book.png')
        await a.click('#stoneBook header button')
        await a.evaluate("document.getElementById('gardenCollection').open=true")
        await a.click('#gardenCollection .stone-open')
        assert await a.locator('#stoneBook').is_visible()
        assert not errors,errors[:3]
        await b.close()
        print('OK')
asyncio.run(main())
