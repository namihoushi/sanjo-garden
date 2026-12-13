# Formal entry (Claude): the mailbox on index.html answers greetings with the shipped core, offline too.
import functools, http.server, threading, pathlib, shutil
from playwright.sync_api import sync_playwright, expect

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

root=pathlib.Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'))
    ctx=b.new_context(viewport={'width':390,'height':800})
    a=ctx.new_page()
    errors=[]
    a.on('pageerror',lambda e:errors.append(str(e)))
    a.goto(f'http://127.0.0.1:{server.server_port}/index.html')
    assert a.evaluate("[...document.scripts].some(s=>s.src.endsWith('cognition/core.js?v=3'))")
    a.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    a.wait_for_timeout(500)
    ctx.set_offline(True)
    a.reload()
    def send(who,text,want):
        if not a.is_visible('#openLetters'): a.click('#gardenCollection > summary')
        if not a.is_visible('dialog textarea'): a.click('#openLetters')
        a.select_option('#recipient',who)
        a.fill('dialog textarea',text)
        a.click('#post')
        expect(a.locator('dialog section')).to_contain_text(want)
    send('tadayoshi','直义，生日快乐！','生辰')
    send('takauji','尊氏，早安！','安好')
    send('tadayoshi','谢谢','客气')
    assert '再想一想' not in a.locator('dialog section').inner_text()
    assert not errors, errors
    print('letters greeting (formal entry, offline): passed')
    b.close()
server.shutdown()
