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
async def visit(b, t, scene, setup):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=t)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate("()=>{ if (window.SanjoMountain && SanjoMountain.indoor()) document.querySelector('.mountain-return button')?.click(); }")
    await pg.evaluate(ENTER)
    await pg.evaluate('''([scene,setup])=>{s.pose=setup;s.livingHistory.actors={};s.away={};
      SanjoPresentation.openScene(scene);paint();}''', [scene, setup])
    await pg.clock.run_for(2000); await pg.evaluate('paint()')
    await pg.wait_for_timeout(1400)
    info = await pg.evaluate("JSON.parse(document.querySelector('#studyBay').dataset.state)")
    # 障子 under the light (Claude, 2026-12-17): art, bay paper, shoji sun, plum shadow ... bay view over them
    order = await pg.evaluate('''()=>{const k=[...document.querySelector('main > svg').children],i=id=>k.findIndex(n=>n.id===id),
      art=k.findIndex(n=>n.tagName==='image'&&(n.getAttribute('href')||'').startsWith('assets/'));
      return [art,i('studyBayPaper'),i('closeSun'),i('closeTenniUme'),i('studyBay')]}''')
    assert order[1] == order[0] + 1 and order[2] == order[1] + 1 and order[3] > order[2] and order[4] > order[3], order
    if OUT:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, f'bay-{t[8:10]}-{setup}.png'))
    await ctx.close()
    return info, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for day, pose, expected in [(13,'study',(True,135,True)), (10,'study',(False,19,True)), (13,'walk',(False,19,False))]:
            state, errors = await visit(b, f'2026-06-{day}T12:00:00+09:00', 'study', pose)
            print(day, pose, state, errors)
            assert not errors and state == dict(zip(('open','drop','papers'),expected))
        await b.close()

asyncio.run(main())
