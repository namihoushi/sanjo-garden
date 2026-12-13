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
    errors=[]
    ctx.on('request',lambda r: errors.append(r.method) if r.method!='GET' else None)
    def page():
        a=ctx.new_page()
        a.on('pageerror',lambda e:errors.append(str(e)))
        a.on('dialog',lambda d:d.accept())
        a.goto(f'http://127.0.0.1:{server.server_port}/index.html')
        if not a.is_visible("#openLetters"): a.click("#gardenCollection > summary")
        a.click('#openLetters',timeout=4000)
        return a
    a=page()
    a.fill('dialog textarea','白梅<img src=x>')
    a.click('#post')
    expect(a.locator('dialog section')).to_contain_text('磨一砚')
    assert not a.locator('dialog img').count()
    assert not a.evaluate("localStorage.getItem('sanjo-letters-v1')")
    a.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    ctx.set_offline(True)
    a.reload()
    if not a.is_visible("#openLetters"): a.click("#gardenCollection > summary")
    a.click('#openLetters')
    a.click('#keep')
    expect(a.locator('#keep')).to_be_disabled()
    d=page()
    d.click('#keep')
    expect(d.locator('#keep')).to_be_disabled()
    for tab in (a,d):
        tab.fill('dialog textarea','白梅')
    a.click('#post')
    d.click('#post')
    expect(a.locator('dialog section')).to_contain_text('又说起')
    a.select_option('#recipient','tadayoshi')
    expect(a.locator('dialog section')).to_be_empty()
    a.fill('dialog textarea','白梅')
    a.click('#post')
    expect(a.locator('dialog section')).to_contain_text('花期')
    assert not a.evaluate("localStorage.getItem('sanjo-life-v2').includes('磨一砚')")
    a.reload()
    if not a.is_visible("#openLetters"): a.click("#gardenCollection > summary")
    a.click('#openLetters')
    a.click('#keep')
    expect(a.locator('dialog section p')).to_have_count(2)
    a.evaluate("const orig=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){if(k==='sanjo-letters-v1')throw Error();return orig.call(this,k,v)};void 0")
    a.fill('dialog textarea','test')
    a.click('#post')
    expect(a.locator('dialog [role=status]')).to_contain_text('未完成')
    expect(a.locator('dialog textarea')).to_have_value('test')
    d.click('#erase')
    expect(a.locator('dialog section')).to_be_empty()
    assert not a.evaluate("localStorage.getItem('sanjo-letters-v1')")
    d.click('dialog summary')
    d.click('#brief')
    brief=d.locator('#topic').inner_text()
    assert '白梅' not in brief
    import json
    data=json.loads(brief[brief.index('{'):])
    data['text']='<img src=x>纸上所望'
    d.fill('dialog textarea',json.dumps(data,ensure_ascii=False))
    d.click('#importNote')
    expect(d.locator('#notes')).to_contain_text('建设部代拟')
    assert not d.locator('dialog img').count()
    d.select_option('#recipient','tadayoshi')
    expect(d.locator('#notes')).to_be_empty()
    # No actual downloads. Fail one generation after the ready handshake.
    d.evaluate('''window.Worker=class {
      constructor(){setTimeout(()=>this.onmessage({data:{ready:true}}),10)}
      postMessage(){window.calls=(window.calls||0)+1; this.onmessage({data:{error:true}})}
      terminate(){}
    };void 0''')
    d.click('#loadMind')
    expect(d.locator('#mindState')).to_contain_text('已就绪')
    d.fill('dialog textarea','白梅')
    d.click('#post')
    expect(d.locator('dialog section')).to_contain_text('模拟回信')
    assert d.evaluate('window.calls')==1
    assert not errors,errors
    b.close()
    print('offline letters passed')
