"""Browser smoke test: the page paints without uncaught errors.

#240 / #244 let `false?.observers.includes(..)` throw inside presentation.paint();
the exception escaped every later paint wrapper, so the overview froze without
light or people while all node tests (which slice the source) stayed green.
This loads the real page in Chromium at several dates/hours, enters the veranda
and study close-ups and lets the clock run, failing on any pageerror.

  python3 tests/paint-smoke.py
"""
import asyncio, functools, http.server, os, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ENTER = '''(scene)=>{const r=document.querySelector('.mountain-roof[data-cover="'+scene+'"]');
  if(!r)return false;
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);
  if(!b)return false;b.click();return true}'''
LEAVE = '''()=>{const b=[...document.querySelectorAll('button')].find(x=>/全景|返回|山居/.test(x.textContent)&&x.offsetParent);if(b)b.click()}'''
DESK = """m=>{s.away={};s.story=null;s.storyCaption='';const h=s.livingHistory;
  h.actors={'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'reading',scene:'study',status:'active'}};
  h.quiet={...(h.quiet||{}),papers:{bro:{kind:'jizo',step:3},tada:{kind:'reading',step:2}},margin:m};
  paint()}"""
TIMES = ['2026-12-23T10:00:00+09:00', '2027-01-13T13:05:00+09:00', '2027-04-02T06:20:00+09:00',
         '2027-07-20T18:40:00+09:00', '2027-10-15T22:30:00+09:00']

async def main():
    failures = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for t in TIMES:
            for style in ['scroll', 'dango']:
                pg = await b.new_page(viewport={'width': 950, 'height': 1050}, service_workers='block')
                errors = []
                pg.on('pageerror', lambda e: errors.append(str(e).split('\n')[0]))
                if style == 'dango':
                    await pg.add_init_script("try{localStorage.setItem('sanjo-dango','1')}catch(e){}")
                await pg.clock.install(time=t)
                await pg.goto(URL)
                async def run(ms):
                    try: await pg.clock.run_for(ms)
                    except Exception as e: errors.append('run_for: ' + str(e).split('\n')[0][:160])
                await run(6000)
                entered = []
                for scene in ['veranda', 'study']:
                    ok = await pg.evaluate(ENTER, scene)
                    entered.append(ok)
                    await run(20000)
                    await pg.evaluate(LEAVE)
                    await run(3000)
                await run(30000)
                if not all(entered):
                    failures.append(f'{t} {style}: scene not entered {entered}')
                # Rare desk courtesies (#283/#285): every recorded margin stage must paint
                # without errors; leave-margin must show the moved inkstone, and the later courtesy must retain it.
                desk = []
                if await pg.evaluate(ENTER, 'study'):
                    # A real map-room entry must keep the camera pinned without disabling live selectors.
                    await pg.evaluate(DESK, None)
                    live = await pg.evaluate("""()=>{let calls=0;const fn=SanjoQuiet.deskMarginMotion;
                      SanjoQuiet.deskMarginMotion=(...args)=>{calls++;return fn(...args)};
                      try {paint();const roomLive=!SanjoPresentation.browsing()&&SanjoPresentation.scene()==='study'&&calls>0;
                        calls=0;SanjoPresentation.openScene('study');
                        const staticScout=SanjoPresentation.browsing()&&calls===0;
                        calls=0;SanjoPresentation.openScene('study',{follow:true});
                        const resumed=!SanjoPresentation.browsing()&&calls>0;
                        return [roomLive,staticScout,resumed];
                      } finally {SanjoQuiet.deskMarginMotion=fn}}""")
                    if live != [True, True, True]:
                        failures.append(f'{t} {style}: room live gate {live}')
                    for margin in [None, 'bro', 'tada']:
                        await pg.evaluate(DESK, margin)
                        await run(2500)
                        desk.append(await pg.evaluate("document.querySelectorAll('#quietDesk [data-inkstone]').length"))
                    if t == TIMES[0] and style == 'scroll':
                        # Real map entry to an empty hearth must not leak invitations or replies.
                        await pg.evaluate(LEAVE)
                        if not await pg.evaluate(ENTER, 'robata'):
                            failures.append('invitation regression: hearth not entered')
                        else:
                            voices = await pg.evaluate("""()=>{const h=s.livingHistory;
                              const saved={actors:h.actors,invitation:h.invitation,response:h.response,scene:s.scene,manual};
                              const lines=[];
                              try {
                                manual=0;s.scene=['',''];h.actors={'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'reading',scene:'study',status:'active'}};
                                for(const accepted of [undefined,true,false]){
                                  h.invitation=accepted===undefined?{from:'尊氏',id:'tea',slot:Math.floor(simMs()/SanjoLife.SLOT)}:null;
                                  h.response=accepted===undefined?null:{from:'直义',accepted,slot:Math.floor(simMs()/SanjoLife.SLOT)};
                                  paint();lines.push(document.getElementById('dialog').textContent);
                                }
                                return {live:!SanjoPresentation.browsing(),room:SanjoPresentation.scene(),lines};
                              } finally {h.actors=saved.actors;h.invitation=saved.invitation;h.response=saved.response;s.scene=saved.scene;manual=saved.manual;paint()}
                            }""")
                            if not voices['live'] or voices['room'] != 'robata' or any('尊氏 ·' in line or '直義 ·' in line for line in voices['lines']):
                                failures.append(f'invitation regression: {voices}')
                    await pg.evaluate(LEAVE)
                    await run(2000)
                if desk != [0, 1, 1]:
                    failures.append(f'{t} {style}: desk margin inkstones {desk}')
                if errors:
                    failures.append(f'{t} {style}: {sorted(set(errors))[:3]}')
                print(t, style, 'entered', entered, 'desk', desk, 'errors', len(errors))
                await pg.close()
        await b.close()
    assert not failures, '\n'.join(failures)
    print('paint smoke: no uncaught errors in', len(TIMES) * 2, 'runs')

asyncio.run(main())
