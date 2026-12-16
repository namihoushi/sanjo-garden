# 运行：python3 tests/fusuma.py [输出目录]   （需要 playwright 和 chromium）
# 直垂衾（Claude，2026-12-16）：寝所「并枕」时的被褥按绘卷里的衾重画。检查
#   1. 每个睡着的人画一套（data-layer="fusuma"，data-who 是 bro / tada）；醒着在寝所的人见 5；
#   2. 分开睡时，头落在 assets/bedroom.svg 的两只括り枕上：枕的中心 x 与画上的枕（265、517.5）相差不超过 4，
#      枕的上沿在舞台 y 338 附近（画上 348，背景图下移 10）；衾的下沿不超出上畳（舞台 y 405，误差 2）；
#   3. 头用立绘同样的画法：有闭着的引目（data-layer="eyes"）和朱色的口；尊氏戴着揉烏帽子，慧源没有；
#   4. 靠近睡（near）时两套都在，三只猫的时刻（three-cats）仍然成立；全程无页面报错。
#   5. 寝物語（Claude，2026-12-16）：21 点后两人醒着在寝所时，各自也躺在自己的衾里、头在画上的枕上，引目睁开
#      （data-open），立绘本身隐藏（不再画旧的躺姿色块）；一人睡着、一人醒着时，醒着的那套睁眼，睡着的闭眼。
# 这里只在页面里临时替换 SanjoCompanionship.current 来固定时刻，不写存档。给了输出目录就存近景截图。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
fails = 0
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

ENTER = '''(()=>{const r=document.querySelector('.mountain-roof[data-cover="bedroom"]');
  r.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b&&b.click()})()'''
PUT = '''(sleep)=>{SanjoCompanionship.current=()=>({room:'bedroom',sleep});SanjoPresentation.openScene('bedroom');paint()}'''
LOOK = '''()=>{const st=document.querySelector('main > svg'),m=st.getScreenCTM().inverse();
  const box=n=>{const b=n.getBoundingClientRect(),p=new DOMPoint(b.x,b.y).matrixTransform(m),q=new DOMPoint(b.right,b.bottom).matrixTransform(m);
    return {x:+((p.x+q.x)/2).toFixed(1),top:+p.y.toFixed(1),bottom:+q.y.toFixed(1)}};
  const L=document.getElementById('companionshipLayer'),o={moment:L.dataset.moment,art:st.querySelector('image[href^="assets/bedroom"]')?.getAttribute('y'),who:{}};
  for(const g of L.querySelectorAll('[data-layer="fusuma"]')){const kids=[...g.children];
    o.who[g.dataset.who]={pillow:box(kids[1]),all:box(g),eyes:!!g.querySelector('[data-layer="eyes"]'),
      mouth:!!g.querySelector('circle[fill="#b5453a"]'),eboshi:!!g.querySelector('path[fill="#22201e"]'),
      open:!!g.querySelector('[data-layer="eyes"][data-open]')}}
  o.figures=['bro','tada'].filter(id=>getComputedStyle(document.getElementById(id)).opacity!=='0');
  o.lying=!!document.querySelector('.lying-figure');
  return o}'''

async def look(b, sleep, shot=None, at='2026-12-18T23:30:00+09:00'):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=at)
    await pg.goto(URL); await pg.clock.run_for(3000)
    await pg.evaluate(ENTER); await pg.evaluate(PUT, sleep)
    await pg.clock.run_for(2000); await pg.evaluate('paint()'); await pg.wait_for_timeout(500)
    await pg.clock.run_for(2000); await pg.wait_for_timeout(300)
    i = await pg.evaluate(LOOK)
    if shot:
        os.makedirs(OUT, exist_ok=True)
        await pg.locator('main > svg').screenshot(path=os.path.join(OUT, shot))
    await ctx.close()
    return i, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        far, e1 = await look(b, {'bro': True, 'tada': True, 'cat': True, 'near': False}, 'fusuma-far.png' if OUT else None)
        print('  far：', far)
        check(far['art'] == '-10', f'背景图仍下移 10（{far["art"]}）')
        check(sorted(far['who']) == ['bro', 'tada'], f'两人各一套衾（{sorted(far["who"])}）')
        for who, cx in (('tada', 265), ('bro', 517.5)):
            f = far['who'].get(who, {})
            if not f: continue
            check(abs(f['pillow']['x'] - cx) <= 4, f'{who} 的枕落在画上的括り枕上（x {f["pillow"]["x"]}，应为 {cx}）')
            check(abs(f['pillow']['top'] - 338) <= 3, f'{who} 的枕上沿在舞台 y 338 附近（{f["pillow"]["top"]}）')
            check(f['all']['bottom'] <= 407, f'{who} 的衾不超出上畳（下沿 {f["all"]["bottom"]}）')
            check(f['eyes'] and f['mouth'], f'{who} 有闭着的引目和朱色的口')
        check(far['who'].get('bro', {}).get('eboshi') and not far['who'].get('tada', {}).get('eboshi'), '尊氏戴揉烏帽子，慧源没有')
        one, e2 = await look(b, {'bro': True, 'tada': False, 'cat': False, 'near': False})
        # 寝物語以后，醒着的慧源也躺在自己的衾里，只是睁着眼
        check(sorted(one['who']) == ['bro', 'tada'] and not one['who']['bro']['open'] and one['who']['tada']['open'],
              f'只有尊氏睡着时，他闭眼，慧源睁眼（{ {k: v["open"] for k, v in one["who"].items()} }）')
        near, e3 = await look(b, {'bro': True, 'tada': True, 'cat': True, 'near': True}, 'fusuma-near.png' if OUT else None)
        print('  near：', near)
        check(sorted(near['who']) == ['bro', 'tada'] and near['moment'] == 'three-cats', f'靠近睡时两套都在，three-cats（{near["moment"]}）')
        check(all(f['all']['bottom'] <= 412 for f in near['who'].values()), '靠近睡时衾也不超出上畳太多')
        check(not any(f['open'] for f in far['who'].values()), '睡着的人引目闭着')
        awake, e4 = await look(b, {'bro': False, 'tada': False, 'cat': False, 'near': False}, 'nemonogatari.png' if OUT else None, '2026-12-18T21:30:00+09:00')
        print('  awake：', awake)
        check(sorted(awake['who']) == ['bro', 'tada'] and all(f['open'] for f in awake['who'].values()), '21 点后醒着时两人各躺在自己的衾里，引目睁开')
        for who, cx in (('tada', 265), ('bro', 517.5)):
            f = awake['who'].get(who)
            if f: check(abs(f['pillow']['x'] - cx) <= 4, f'醒着的 {who} 也枕在画上的括り枕上（x {f["pillow"]["x"]}）')
        check(awake['figures'] == [], f'醒着躺下时立绘隐藏，不画旧的躺姿（{awake["figures"]}）')
        half, e5 = await look(b, {'bro': True, 'tada': False, 'cat': True, 'near': False}, None, '2026-12-18T22:00:00+09:00')
        check(half['who'].get('bro', {}).get('open') is False and half['who'].get('tada', {}).get('open') is True,
              f'一睡一醒：尊氏闭眼、慧源睁眼（{ {k: v["open"] for k, v in half["who"].items()} }）')
        check(not (e1 or e2 or e3 or e4 or e5), f'无页面报错 {e1 + e2 + e3 + e4 + e5}')
        await b.close()
    print('全部通过' if not fails else f'{fails} 项不通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())
