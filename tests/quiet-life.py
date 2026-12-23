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
        await pg.evaluate("""()=>{
          s.away={};s.story=null;s.storyCaption='';
          const h=s.livingHistory;
          h.actors={'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'reading',scene:'study',status:'active'}};
          h.quiet={seats:{},visits:{},papers:{bro:{kind:'jizo',step:3},tada:{kind:'reading',step:2}},margin:'bro'};
          h.garden.cat={scene:'study',action:'near'};
          h.depth.items.stone={place:'study',date:garden().date,author:'尊氏',source:'stream'};
          SanjoPresentation.openScene('study');paint()
        }""")
        await pg.clock.run_for(2200)
        async def capture(name):
            if OUT:
                os.makedirs(OUT,exist_ok=True)
                await pg.locator('main > svg').screenshot(path=os.path.join(OUT,name+'.png'))
        async def pose(beat):
            await pg.evaluate("""beat=>{const wanted=beat===11?'glance':'work';
              for(let k=0;k<150;k++){
                const t=Math.floor(simMs()/1000)+k;
                const gaze=['bro','tada'].map(id=>SanjoQuiet.attention({id,visible:true,pose:'read'},{visible:true},{visible:false},t,null));
                if(gaze.every(g=>g===wanted)){s.t+=k;break}
              }
              paint()}""",beat)
            await pg.wait_for_timeout(950)
            print(await pg.evaluate("""()=>[...document.querySelectorAll('#bro,#tada')].map(n=>[n.dataset.action,n.dataset.attention])"""))
        await pg.evaluate("s.livingHistory.garden.cat.action='sleep';paint()")
        await pose(6)
        async def attached():
            assert await pg.evaluate('''()=>['bro','tada'].every(id=>{
              const n=document.getElementById(id),face=n.querySelector('.sanjo-neck path').getBoundingClientRect(),
                robe=n.querySelector('[data-layer=robe] path').getBoundingClientRect();
              return Math.abs(face.bottom-robe.top)<face.height*.38&&face.left>robe.left&&face.right<robe.right
            })''')
        await capture('work')
        await attached()
        assert await pg.locator('#quietDesk [data-sketch="3"]').count()==1
        assert await pg.locator('#quietDeskFront [data-paperweight]').count()==1
        assert await pg.locator('path[d^="M320 360q6-10"]').count()==0
        assert await pg.locator("#quietDesk [data-inkstone]").count()==1
        await pose(11)
        assert await pg.locator('#bro[data-attention=glance],#tada[data-attention=glance]').count()==2
        await capture('glance')
        await attached()
        await pg.emulate_media(reduced_motion='reduce')
        await pg.evaluate('paint()')
        assert await pg.locator('#bro[data-attention=still],#tada[data-attention=still]').count()==2
        await pg.evaluate("""()=>{for(const a of Object.values(s.livingHistory.actors))a.scene='veranda';
          s.livingHistory.garden.cat.scene='veranda';paint()}""")
        await capture('empty')
        assert await pg.locator('#quietDesk [data-sketch]').count()==1
        assert await pg.evaluate("document.querySelector('#bro').style.opacity==='0'")
        await pg.evaluate("SanjoPresentation.openScene('veranda');paint()")
        assert not await pg.locator('#quietDesk').is_visible()
        assert not await pg.locator('#quietDeskFront').is_visible()
        await pg.evaluate("SanjoPresentation.openScene('bedroom');paint()")
        assert await pg.locator('[data-quilt]').count()==2
        await capture('folded')
        assert not errors,errors
        await b.close()

asyncio.run(main())
