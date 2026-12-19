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
        await a.evaluate("""()=>{manual=Date.now()+150000;s.away={};s.story=null;s.storyCaption='';s.pose='sit';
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
        await line.locator('.stone-write summary').click()
        await line.locator('textarea').fill('等我写完')
        await a.clock.fast_forward(35000)
        assert await line.is_visible()
        assert await line.locator('textarea').input_value()=='等我写完'
        await line.locator('.stone-write summary').click()
        assert await line.locator('.stone-choices > button').count()==2
        await line.locator('.stone-choices > button').first.click()
        await a.clock.run_for(1100)
        assert '倒真是我先笑了' in await line.inner_text()
        assert await a.evaluate("JSON.parse(localStorage.getItem('sanjo-life-v2')).livingHistory.stoneWords.at(-1).reply")==0
        if OUT:await a.screenshot(path=OUT+'/reply.png')
        assert await line.is_visible()
        await a.evaluate("s.livingHistory.actors['尊氏'].scene='stream'")
        await a.clock.run_for(1100)
        assert not await line.is_visible()
        await a.click('[aria-label="近看漱玉"]')
        await a.click('#inspectionNote .stone-open')
        await a.click('#stoneLetters summary')
        assert '哪个字上笑' in await a.inner_text('#stoneLetters')
        assert '倒真是我先笑了' in await a.inner_text('#stoneLetters')
        await a.click('#stoneBook header button')
        await a.evaluate('''()=>{
          const h=s.livingHistory
          ;[h.actors['尊氏'],h.actors['直义']]=[h.actors['直义'],h.actors['尊氏']]
          h.actors['直义'].scene='study'
          h.stoneWords=[{slot:h.cursor,date:garden().date,who:'尊氏',id:'pat'}]
          document.querySelector('#inspectionNote').hidden=true
          paint()
        }''')
        await a.clock.run_for(7200)
        first=line.locator('.stone-choices > button').first
        assert '状纸' in await first.inner_text()
        await a.evaluate('''()=>{
          s.livingHistory.actors['直义'].scene='stream'
          document.querySelector('#stoneWhisper .stone-choices > button').click()
        }''')
        assert await a.evaluate("s.livingHistory.stoneWords[0].reply===undefined")
        await a.clock.run_for(1200)
        await a.evaluate("s.livingHistory.actors['直义'].scene='study'")
        await a.clock.run_for(7100)
        await first.click()
        assert '那一行' in await line.inner_text()
        await line.locator('.stone-dismiss').click()
        await a.clock.run_for(1500)
        assert not await line.is_visible()
        await a.evaluate('''()=>{
          delete s.livingHistory.stoneWords[0].reply
          document.getElementById('gardenCollection').open=true
        }''')
        await a.click('#gardenCollection .stone-open')
        await a.click('#stoneLetters > summary')
        write=a.locator('#stoneLetters .stone-write')
        await write.locator('summary').click()
        await write.locator('textarea').fill('   ')
        assert await write.locator('button').is_disabled()
        await write.locator('textarea').fill('哈哈，明明还想再被摸一次🤣')
        await write.locator('button').click()
        assert '忽然伸手' in await a.inner_text('#stoneLetters')
        if OUT:await a.screenshot(path=OUT+'/ink.png')
        assert await a.evaluate("JSON.parse(localStorage.getItem('sanjo-life-v2')).livingHistory.stoneWords.at(-1).ink.includes('明明')")
        assert not errors,errors[:3]
        await b.close()
        print('OK')
asyncio.run(main())
