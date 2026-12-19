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
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        pg=await b.new_page(viewport={'width':900,'height':1000},service_workers='block')
        pg.set_default_timeout(5000)
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        await pg.clock.install(time='2027-01-10T12:05:00+09:00')
        await pg.goto(URL)
        await pg.clock.run_for(2000)
        assert await pg.evaluate(ENTER)=='shrine'
        await pg.evaluate("""()=>{manual=Date.now()+60000;s.away={};s.story=null;s.storyCaption='';
          SanjoLife.advance(s,Date.now()-900000,Date.now(),Env.at)
          const h=s.livingHistory,slot=Math.floor(Date.now()/900000)
          h.hallLeaves=[]
          for(const [who,rite] of [['尊氏','bloom'],['直义','sutra']]){
            h.actors[who]={status:'active',id:'incense',scene:'shrine',rite,riteSlot:slot,since:slot,until:slot+1}
            h.hallLeaves.push({date:garden().date,slot,who,id:rite,season:'冬',paired:true})
          }
          paint()}""")
        await pg.clock.run_for(2600)
        assert await pg.locator('#bro [data-gassho]').count()==1
        if OUT:
            os.makedirs(OUT,exist_ok=True)
            await pg.locator('main > svg').screenshot(path=OUT+'/hall.png')
        assert '展开经卷' in await pg.locator('#hallPractice').text_content()
        assert await pg.locator('#tada').get_attribute('data-action')=='read'
        await pg.evaluate("document.getElementById('gardenCollection').open=true")
        await pg.click('#gardenCollection .stone-open')
        await pg.locator('.stone-mail summary').last.click()
        await pg.locator('.stone-mail textarea').last.fill('我今天好累')
        await pg.locator('.stone-mail button').last.click()
        assert await pg.evaluate("s.livingHistory.stoneInbox['直义'].text==='我今天好累'")
        await pg.locator('.hall-pages details:not(#hallDays) summary').first.click()
        assert await pg.locator('.hall-ink').first.is_visible()
        assert not errors,errors
        await b.close()
        print('OK')
asyncio.run(main())
