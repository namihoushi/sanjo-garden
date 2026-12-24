# 运行：python3 tests/yoi-no-hibata.py   （需要 playwright 和 chromium）
# 宵の火端（Claude，2026-12-24）：#303「雨雪の宵」的真实浏览器回归测试。不改游戏代码，只读。
# 每种情况都在全新的浏览器上下文里、按真实时钟打开页面，用 index.html 里真正的 recordChoice() 提出一次
# 普通的「出门散步」，然后看 s.pose、字幕、日记和 SanjoMountainModel.cast()（山居图和自动场景共用）：
#   1. 冬季雨夜 19:15（2026-12-24，雨）：散步改为炉边闲坐——pose rest，字幕「今宵は火のそばで」，两人 robata/sit；
#      日记记的是闲坐，不是出门；两分钟后仍在炉端；
#   2. 冬季雪夜 19:15（2027-02-01，雪）：同上；
#   3. 冬季晴夜 19:15（2026-12-23，晴）：照常散步，pose walk，两人去溪边（stream/walk）；
#   4. 旧存档投影：雨夜直接把 s.pose 设成 walk（不经 recordChoice），cast() 也只把两人画在炉端，s.pose 本身不被改写；
#   5. 雨夜 21:15：21 点后的寝所规则优先，两人在寝所。
# 全程无页面报错。
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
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

WALK = ['「兄上、沓はもう用意してございます」「どこへ行くのじゃ？」', '直义笑着拉哥哥出门，说到了便知道了。']
CAST = "()=>SanjoMountainModel.cast(s,garden()).map(p=>p.zone+'/'+p.pose).join(',')"
PROPOSE = '''(row)=>{recordChoice(row,'walk');paint();const g=garden();
  return {w:g.weather.kind,pose:s.pose,scene:s.scene.join(' '),log:s.log[0],
    cast:SanjoMountainModel.cast(s,g).map(p=>p.zone+'/'+p.pose).join(',')}}'''
LEGACY = '''()=>{s.pose='walk';paint();const g=garden();
  return {w:g.weather.kind,pose:s.pose,cast:SanjoMountainModel.cast(s,g).map(p=>p.zone+'/'+p.pose).join(',')}}'''

async def visit(b, t, script, arg=None):
    ctx = await b.new_context(viewport={'width': 900, 'height': 1000}, service_workers='block')
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.clock.install(time=t)
    await pg.goto(URL); await pg.clock.run_for(3000)
    info = await pg.evaluate(script, arg) if arg is not None else await pg.evaluate(script)
    await pg.clock.run_for(120000)
    info['later'] = await pg.evaluate(CAST)
    await ctx.close()
    return info, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
        for name, t, kind in [('冬季雨夜', '2026-12-24T19:15:00+09:00', 'rain'), ('冬季雪夜', '2027-02-01T19:15:00+09:00', 'snow')]:
            i, errs = await visit(b, t, PROPOSE, WALK); print(f'  {name} 19:15，提出散步：', i)
            check(i['w'] == kind, f'天气是 {kind}（{i["w"]}）')
            check(i['pose'] == 'rest' and i['scene'].startswith('「今宵は火のそばで」'), f'散步改为炉边闲坐（{i["pose"]}）')
            check('炉边闲坐' in i['log'] and '出门' not in i['log'], '日记记的是闲坐，不是出门')
            check(i['cast'] == 'robata/sit,robata/sit' and i['later'] == 'robata/sit,robata/sit', f'两人坐在炉端，两分钟后仍在（{i["cast"]} → {i["later"]}）')
            check(not errs, '无页面报错 ' + str(errs))
        i, errs = await visit(b, '2026-12-23T19:15:00+09:00', PROPOSE, WALK); print('  冬季晴夜 19:15，提出散步：', i)
        check(i['w'] == 'clear' and i['pose'] == 'walk', f'晴夜照常散步（{i["w"]}，{i["pose"]}）')
        check(i['cast'] == 'stream/walk,stream/walk', f'两人去溪边（{i["cast"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        i, errs = await visit(b, '2026-12-24T19:15:00+09:00', LEGACY); print('  旧存档 pose=walk，雨夜：', i)
        check(i['pose'] == 'walk', 's.pose 本身不被改写（只投影位置）')
        check(i['cast'] == 'robata/sit,robata/sit', f'山居图把两人画在炉端（{i["cast"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        i, errs = await visit(b, '2026-12-24T21:15:00+09:00', LEGACY); print('  雨夜 21:15：', i)
        check(i['cast'] == 'bedroom/sit,bedroom/sit', f'21 点后寝所优先（{i["cast"]}）')
        check(not errs, '无页面报错 ' + str(errs))
        await b.close()
    print('yoi-no-hibata：', '全部通过' if not fails else f'{fails} 项未通过')
    sys.exit(1 if fails else 0)

asyncio.run(main())
