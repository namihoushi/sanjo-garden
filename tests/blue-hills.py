from playwright.sync_api import sync_playwright
import os,sys
import http.server,threading
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--allow-file-access-from-files'])
 a=b.new_page(viewport={'width':1200,'height':950})
 errors=[];a.on("pageerror",lambda e:errors.append(str(e)))
 a.clock.install(time='2027-05-13T13:05:00+09:00')
 a.goto('http://127.0.0.1:%d/index.html'%srv.server_port)
 a.clock.run_for(2200)
 a.locator('#mountainView').screenshot(path='docs/blue-hills/spring.png',timeout=5000)
 assert a.locator('#blueHills use').count()>100
 a.set_viewport_size({'width':390,'height':844})
 a.clock.run_for(350)
 a.locator('#mountainView').screenshot(path='docs/blue-hills/phone.png')
 a.locator('[data-cover=veranda]').first.dispatch_event('click')
 a.clock.run_for(600)
 assert a.locator('#mlSkyTop').count()==1
 assert not errors,errors
 print('Desktop and phone, open roof OK')
