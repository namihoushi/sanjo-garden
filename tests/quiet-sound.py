import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="study"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b.click()})()'''

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                   args=['--autoplay-policy=no-user-gesture-required'])
        page=await b.new_page(service_workers='block')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        await page.clock.install(time='2027-01-13T13:05:00+09:00')
        await page.goto(URL)
        await page.evaluate(ENTER)
        await page.mouse.click(4,4)
        await page.evaluate("""()=>{
          window.paperFilters=[];
          const proto=AudioBufferSourceNode.prototype, stop=proto.stop;
          proto.stop=function(...args){
            if(new Error().stack.includes('paperSound'))window.paperFilters.push(args[0]);
            return stop.apply(this,args);
          };
          Math.random=()=>.20;
          const h=s.livingHistory;
          s.away={};s.story=null;s.storyCaption='';
          h.actors={'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'reading',scene:'study',status:'active'}};
          h.garden.cat.scene='veranda';paint()
        }""")
        await page.clock.fast_forward(25000)
        await page.clock.fast_forward(5000)
        count=await page.evaluate('paperFilters.length')
        print('Paper noise bursts:',count)
        assert count==2,await page.evaluate("[SanjoMountain.indoor(), document.querySelector('#tada').dataset.attention]")
        await page.evaluate("document.getElementById('ambientToggle').click()")
        await page.clock.fast_forward(40000)
        assert await page.evaluate('paperFilters.length')==count
        assert not errors,errors
        await b.close()

asyncio.run(main())
