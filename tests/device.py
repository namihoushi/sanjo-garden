"""Run against pre-downloaded pinned assets, never a remote provider.
Arguments: directory with config, tokenizer and onnx/; Transformers.js dist directory.
"""
import http.server, threading, shutil, pathlib, sys, time
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
class Files(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path=='/cognition/device.js':
            data=(root/'cognition/device.js').read_text()
            for key in ('model','dist'):
                line=next(l for l in data.splitlines() if l.startswith('const '+key+'='))
                data=data.replace(line,"const "+key+"='/"+key+"/';")
            self.send_response(200)
            self.send_header('Content-Type','text/javascript')
            self.end_headers()
            self.wfile.write(data.encode())
        else: super().do_GET()
    def translate_path(self,path):
        for key,base in [('model',sys.argv[1]),('dist',sys.argv[2])]:
            if path.startswith('/'+key+'/'):
                return str(pathlib.Path(base)/super().translate_path(path).split('/'+key+'/')[-1])
        return super().translate_path(path)
    def log_message(self,*args): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Files)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'))
    page=b.new_page(service_workers='block')
    page.on('response',lambda r:print('Missing asset',r.url) if r.status>=400 else None)
    page.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
    page.set_default_timeout(150000)
    page.on('dialog',lambda d:d.accept())
    page.evaluate("SanjoLetters.open()")
    page.click('dialog summary')
    page.click('#keep')
    page.click('#loadMind')
    page.wait_for_function("document.querySelector('#mindState').textContent.includes('就绪')",timeout=150000)
    page.context.set_offline(True)
    for actor in ['tadayoshi','takauji']:
        start=time.time()
        page.select_option('#recipient',actor)
        page.fill('dialog textarea','雨过之后，竹叶上还有水珠。你会拿它做什么？')
        page.click('#post')
        page.wait_for_selector('dialog section p')
        answer=page.locator('dialog section p').inner_text()
        print(actor,round(time.time()-start,1),answer)
        assert '设备内生成' in answer
    # Advance only the cooldown clock, without waiting on a real phone.
    page.evaluate("const realNow=Date.now;Date.now=()=>realNow()+61000;void 0")
    page.check('#study')
    page.wait_for_function("document.querySelector('#notes').textContent.includes('自主研究')")
    print(page.locator('#notes').inner_text())
    page.wait_for_function("!document.querySelector('#recipient').disabled")
    page.select_option('#recipient','tadayoshi')
    page.wait_for_function("document.querySelector('#notes').textContent.includes('自主研究')")
    print(page.locator('#notes').inner_text())
    page.fill('dialog textarea','雨过之后，竹叶上还有水珠。你会拿它做什么？')
    page.click('#post')
    page.wait_for_function("document.querySelector('dialog section p').textContent.includes('模拟回信')")
    assert page.evaluate("JSON.parse(localStorage.getItem('sanjo-letters-v1')).attempts.length")==4
    assert page.evaluate("JSON.parse(localStorage.getItem('sanjo-letters-v1')).notes.length")==2
    page.click('#stopMind')
    b.close()
