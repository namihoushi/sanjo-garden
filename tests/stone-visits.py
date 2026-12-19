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
        a=await b.new_page(viewport={'width':390,'height':844},service_workers='block')
        a.set_default_timeout(5000)
        errors=[]
        a.on('pageerror',lambda e:errors.append(str(e)))
        await a.clock.install(time='2027-01-10T12:00:00+09:00')
        # Hold a solo creek visit while testing the close-up.
        await a.route('**/content/scene-dialogues.js*',lambda r:r.fulfill(body='window.SanjoDialogue=[]',content_type='application/javascript'))
        await a.goto(URL)
        await a.evaluate("""()=>{manual=Date.now()+60000;s.away={};s.story=null;s.storyCaption='';s.pose='sit';
          SanjoLife.advance(s,Date.now()-900000,Date.now(),Env.at)
          const h=s.livingHistory,slot=h.cursor=Math.floor(Date.now()/900000)
          delete h.invitation
          h.actors={'直义':{status:'active',id:'listen',scene:'stream',stoneVisit:slot,since:slot,until:slot+1},
                    '尊氏':{status:'active',id:'tea',scene:'veranda',since:slot,until:slot+1}}
          h.stoneWords=[{slot,date:garden().date,who:'直义',id:'read'}];paint()
          document.querySelector('#dialog').nextElementSibling.textContent=''}""")
        await a.click('#mountainTargets .mountain-target[aria-label^="溪边"]')
        await a.get_by_text('到溪边近看',exact=True).click()
        await a.clock.run_for(7200)
        line=a.locator('#stoneWhisper')
        if OUT:await a.screenshot(path=OUT+'/visit.png')
        assert await line.is_visible()
        await a.evaluate("s.livingHistory.actors['尊氏'].scene='stream'")
        await a.clock.run_for(1100)
        assert not await line.is_visible()
        await a.click('[aria-label="近看漱玉"]')
        await a.click('#inspectionNote .stone-open')
        await a.click('#stoneLetters summary')
        assert '哪个字上笑' in await a.inner_text('#stoneLetters')
        assert not errors,errors[:3]
        await b.close()
        print('OK')
asyncio.run(main())
