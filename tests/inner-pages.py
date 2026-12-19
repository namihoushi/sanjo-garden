import functools, http.server, threading, pathlib, shutil
from playwright.sync_api import sync_playwright, expect

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

root=pathlib.Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'))
    import sys
    out=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else None
    if out: out.mkdir(parents=True,exist_ok=True)
    m=b.new_page(service_workers='block')
    m.set_default_timeout(6000)
    errors=[]
    m.on('pageerror',lambda e:errors.append(str(e)))
    def check(page):
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),page.url
    def shot(item,name):
        if out: item.screenshot(path=out/(name+'.png'))
    for name in ('wardrobe','theater','index'):
        m.goto(f'http://127.0.0.1:{server.server_port}/{name}.html')
        for width in (280,320,768,390):
            m.set_viewport_size(dict(width=width,height=844))
            check(m)
        if name!='index':
            shot(m.locator('main'),name)
            continue
        m.click('#gardenCollection>summary')
        m.click('#openLetters')
        shot(m.locator('dialog[open]'),'letters')
        m.locator('dialog[open] form button').click()
        for selector in ('#robeChest','#dangoTheater','#sougyokuShiki','#seishinZou','#ijikouGe','details:has(>.stories-heading)'):
            item=m.locator(selector)
            item.locator(':scope>summary').click()
            if selector in ('#robeChest','#dangoTheater'):
                frame=item.frame_locator('iframe')
                frame.locator('nav button').first.wait_for()
                check(item.locator('iframe').element_handle().content_frame())
            if selector=='#sougyokuShiki': shot(item,'seasons')
            if selector=='#ijikouGe':item.locator('.ig-tale summary').first.click()
            if 'stories' in selector:item.locator('details summary').first.click()
            for width in (320,390):
                m.set_viewport_size(dict(width=width,height=844))
                check(m)
            item.locator(':scope>summary').click()
    assert not errors,errors
    print('Subpages OK')
    b.close()
