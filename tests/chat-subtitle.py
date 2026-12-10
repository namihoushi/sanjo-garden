# 运行：python3 tests/chat-subtitle.py   （需要 playwright 和 chromium）
# 字幕可见性（Claude）：模拟 iPhone（390px 宽）在「纯观赏」下自然等待，不调用 SanjoChat.force / poke。
# 记录玩家「实际看得到」的兄弟台词：#sanjoLiveSubtitle 显示、在视口内、没有被更高层的固定元素挡住；
# 或者字幕按设计隐藏时，原来的对话框完整在视口里（ui.js：原对话框看得见时不重复显示字幕）。
#   1. 山居图 + 纯观赏（map-watch）：30 分钟内应有字幕，首条在 60 秒内。
#   2. 走进兄弟所在的房间（近景；山居图版本的近景没有纯观赏按钮）：同上。
#   3. 第二个标签页（只读的跟随页）：记录是否看得到字幕（只报告，不判失败）。
# 每 5 秒记录一次「为什么现在不说话」，最后汇总，方便找出其他阻塞。
# 只读：每次全新的浏览器上下文，阻止 Service Worker，不保留存档。
# 随机数固定：每个场景用固定种子替换 Math.random（只在测试页里，不改游戏），这样结果可重复，
# 失败就代表真的有问题，而不是第一句闲聊碰巧等得久。SEED=random 恢复真随机，SEED=<整数> 换一组种子。
import asyncio, functools, http.server, os, sys, threading, collections
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
STARTS = ['2026-12-10T10:00:00+09:00', '2026-12-10T19:30:00+09:00']   # 两人在一起的时段（分开时不说话是作息，不算字幕问题）
MINUTES = int(os.environ.get('SUBTITLE_MINUTES', '30'))
fails = 0
SEED = os.environ.get('SEED', '20261210')
SEEDED = '''(seed => { let a = seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })'''
def seed_for(start, mode):
    if SEED == 'random': return None
    return (int(SEED) * 31 + sum(map(ord, start + mode))) % 4294967296
def check(cond, label):
    global fails
    if not cond: fails += 1
    print(('  ok ' if cond else '  NG ') + label)

# 在页面里每次字幕变化时，检查它是否真的看得见
WATCH = '''() => { window.__seen = []; const t0 = performance.now();
  // 原来的对话框完整在视口里时，ui.js 会把字幕藏起来（避免同一句显示两遍），这时看原来的对话框
  const boxOk = () => { const b = document.getElementById('dialog')?.nextElementSibling; if (!b || !b.textContent.trim() || b.querySelector('button')) return false;
    const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
    return r.width > 10 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity >= .5; };
  const vis = () => { const el = document.getElementById('sanjoLiveSubtitle'); if (!el || el.hidden || !el.textContent.trim()) return boxOk() ? 'ok' : !src()?.textContent.trim() ? null : /^(尊氏|直義|直义) · /.test(src().textContent) ? 'hidden' : 'narration';
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .5) return 'style';
    if (r.width < 10 || r.top < 0 || r.bottom > innerHeight || r.left < -1 || r.right > innerWidth + 1) return 'offscreen';
    // 被挡：中心点上方有没有 z-index 更高、可见的固定元素（字幕本身 pointer-events:none，所以逐个比较）
    const z = +cs.zIndex || 0;
    for (const o of document.querySelectorAll('body *')) { if (o === el || el.contains(o)) continue;
      const s = getComputedStyle(o); if (s.position !== 'fixed' || s.display === 'none' || s.visibility === 'hidden' || (+s.zIndex || 0) <= z) continue;
      const q = o.getBoundingClientRect(); const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      if (q.left < cx && cx < q.right && q.top < cy && cy < q.bottom) return 'covered:' + (o.id || o.className); }
    return 'ok'; };
  const src = () => document.getElementById('dialog')?.nextElementSibling;
  const tick = () => { const b = src(); const t = b && !b.querySelector('button') && b.textContent.trim();
    if (t && __seen.at(-1)?.text !== t) { const v = vis(); if (v) __seen.push({ text: t, sec: Math.round(performance.now() - t0) / 1000, v, drawn: !document.body.classList.contains('mountain-indoor') || ['bro','tada'].every(id => document.getElementById(id)?.style.opacity === '1') }); } };
  const hook = () => { const el = document.getElementById('sanjoLiveSubtitle'); if (!el) return setTimeout(hook, 200);
    new MutationObserver(tick).observe(el, { childList: true, subtree: true, characterData: true, attributes: true });
    new MutationObserver(tick).observe(src(), { childList: true, subtree: true, characterData: true }); tick(); };
  hook();
  window.__why = {};
  setInterval(() => { const r = [];
    try { const b = document.getElementById('dialog').nextElementSibling;
      if (!(isLeader && !readOnly)) r.push('not-leader'); if (pageInactive) r.push('page-inactive');
      if (b.textContent.trim()) r.push('box-busy'); if (b.querySelector('button')) r.push('box-button');
      if (window.SanjoPresentation?.browsing() && !SanjoLife.visible(s)) r.push('browse-no-life');  // 夜间近景由 drawnHere() 放行，仅作参考
      if (window.SanjoFestivalPlaying?.()) r.push('festival'); if (window.SanjoHistoricalPlaying?.()) r.push('historical');
      if (window.SanjoMetaPlaying?.()) r.push('meta'); if (s.story) r.push('story');
      if (s.away && Object.keys(s.away).length) r.push('away');
      if (s.pose === 'sleep' && garden().period === 'night') r.push('sleep-night');
      const a = Object.values(s.livingHistory?.actors || {}); if (SanjoLife.visible(s) && !a.every(x => x.scene === a[0]?.scene)) r.push('apart');
    } catch (e) { r.push('err:' + e.message); }
    const k = r.join('+') || 'free'; __why[k] = (__why[k] || 0) + 1; }, 5000); }'''

async def page(ctx, start):
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    return pg, errs

async def run(p, start, mode):
    b = await p.chromium.launch()
    ctx = await b.new_context(**p.devices['iPhone 12'], service_workers='block')
    sd = seed_for(start, mode)
    if sd is not None: await ctx.add_init_script(f'{SEEDED}({sd})')
    pg, errs = await page(ctx, start)
    await pg.clock.install(time=start)
    await pg.goto(URL)
    for _ in range(60):
        await pg.clock.run_for(500)
        if await pg.evaluate("typeof isLeader!=='undefined' && isLeader && !!s.livingHistory"): break
    note = ''
    if mode == 'map':
        await pg.click('.mountain-zoom button[aria-label="纯观赏"]')
        note = 'map-watch' if await pg.evaluate("document.body.classList.contains('map-watch')") else 'map-watch 未生效'
    elif mode == 'room':
        # 等到两人一起待在有近景的房间（最多往后 3 小时）
        WHERE = "(()=>{const a=Object.values(s.livingHistory?.actors||{}),R=['veranda','study','bedroom'];if(!SanjoLife.visible(s))return R.includes(SanjoChat.ctx().scene)?SanjoChat.ctx().scene:'';return a.length===2&&a[0].scene===a[1].scene&&R.includes(a[0].scene)?a[0].scene:''})()"
        room = ''
        for _ in range(36):
            room = await pg.evaluate(WHERE)
            if room: break
            await pg.clock.run_for(300000)
        if not room:
            await b.close(); return '3 小时内两人没有一起待在有近景的房间，跳过', None, {}, []
        ok = await pg.evaluate(f"""(()=>{{const r=document.querySelector('.mountain-roof[data-cover="{room}"]');if(!r)return false;
          r.dispatchEvent(new MouseEvent('click',{{bubbles:true}}));const b=[...document.querySelectorAll('.mountain-status button,button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);
          if(!b)return false;b.click();return true}})()""")
        await pg.clock.run_for(500)
        # 山居图版本里，近景页面没有纯观赏按钮（#stageControls 隐藏），按玩家实际能看到的样子测
        note = room + (' 近景' if ok and await pg.evaluate("document.body.classList.contains('mountain-indoor')") else ' 未进入近景')
    elif mode == 'empty':
        # 两人都不在画面里的近景房间：不应有兄弟字幕
        room = await pg.evaluate("(()=>{const occ=SanjoMountainModel.cast(s,garden());return ['veranda','study','bedroom'].find(r=>!['bro','tada'].some(id=>occ.some(p=>p.id===id&&p.zone===r)))||''})()")
        if not room:
            await b.close(); return '没有空着的近景房间，跳过', None, {}, []
        await pg.evaluate(f"""(()=>{{const r=document.querySelector('.mountain-roof[data-cover="{room}"]');r.dispatchEvent(new MouseEvent('click',{{bubbles:true}}));
          const b=[...document.querySelectorAll('button')].find(x=>/近看|进入/.test(x.textContent)&&x.offsetParent);b&&b.click()}})()""")
        await pg.clock.run_for(500)
        note = room + '（两人都不在）'
    elif mode == 'follower':
        # 先开的标签页被切到后台（iPhone 上留在后台的旧标签页），玩家在新开的这一页里看
        await pg.clock.run_for(3000)
        pg2, errs2 = await page(ctx, start)
        await pg2.goto(URL)
        await pg.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
        pg, errs = pg2, errs2
        for _ in range(30):
            await pg.clock.run_for(500)
            if await pg.evaluate("isLeader && !!s.livingHistory"): break
        await pg.click('.mountain-zoom button[aria-label="纯观赏"]')
        note = 'leader=' + str(await pg.evaluate('isLeader'))
    await pg.evaluate(WATCH)
    for _ in range(MINUTES * 12): await pg.clock.run_for(5000)
    seen, why = await pg.evaluate('__seen'), await pg.evaluate('__why')
    await b.close()
    return note, seen, why, errs

async def main():
    print('Math.random 种子：' + ('不固定（SEED=random）' if SEED == 'random' else SEED))
    async with async_playwright() as p:
        for start in STARTS:
            for mode in ['map', 'room', 'empty', 'follower']:
                note, seen, why, errs = await run(p, start, mode)
                if seen is None: print(f'{start[11:16]} {mode:8s} {note}'); continue
                if mode == 'empty':
                    # 进门前已经在说的那一句不算；两人后来走进这个房间、画在画面里时说的话是正常的
                    stray = [x for x in seen if x['sec'] > 12 and not x['drawn']]
                    print(f'{start[11:16]} {mode:8s} {note}: 字幕 {len([x for x in seen if x["sec"] > 12])} 条，其中两人不在画面里时 {len(stray)} 条')
                    check(not stray, '  两人不在画面里时，这个房间没有兄弟字幕'); check(not errs, f'  无页面报错 {errs[:2]}'); continue
                narr = [x for x in seen if x['v'] == 'narration']   # 没有说话人的旁白行，字幕不镜像（只报告）
                ok = [x for x in seen if x['v'] == 'ok']; bad = collections.Counter(x['v'] for x in seen if x['v'] not in ('ok', 'narration'))
                story = sum(v for k, v in why.items() if 'story' in k.split('+')); total = sum(why.values()) or 1
                first = ok[0]['sec'] if ok else None
                top = sorted(why.items(), key=lambda kv: -kv[1])[:4]
                [print('    看不到：', x['v'], repr(x['text'][:80])) for x in seen if x['v'] not in ('ok', 'narration')];print(f'{start[11:16]} {mode:8s} {note}: 看得到的字幕 {len(ok)} 条，首条 {first} 秒（从开始观看算），看不到 {dict(bad)}；阻塞取样 {top}')
                if narr: print(f'    旁白行（不镜像，只报告）{len(narr)} 条：{narr[0]["text"][:30]!r}')
                if story / total > .5:
                    # 旧的长篇故事（index.html 的 longStories）随机开始，期间兄弟不闲聊；这不是字幕的问题，只报告
                    print(f'    长篇故事占用了 {story}/{total} 次取样，本场景不判字幕条数和首条等待')
                else:
                    check(len(ok) >= 5, f'  {MINUTES} 分钟内至少 5 条看得到的字幕')
                    check(first is not None and first <= 60, '  首条字幕在开始观看后 60 秒内')
                check(not bad, '  没有显示了却看不到（出屏/被挡）的字幕')
                check(all(x.get('drawn', True) for x in ok), '  近景里的每条字幕出现时，两人都画在这个房间里')
                check(not errs, f'  无页面报错 {errs[:2]}')

asyncio.run(main())
srv.shutdown()
print('全部通过' if not fails else f'{fails} 项未通过'); sys.exit(1 if fails else 0)
