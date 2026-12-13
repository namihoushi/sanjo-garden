# Cognitive Runtime Protocol v0.1
Director approved phase 4, 2026-12-12. Experimental, opt-in, mock first.
Existing local life engine remains authoritative; no network or paid calls by default.
Separate actor contexts and private memories. Only observed events and addressed letters enter context; generated reflections are not world facts. Model outputs are untrusted data, never executable code. Intent is a proposal, not a completed action. No autonomous spending, repository writes or external tools.
Persist only with explicit consent; never publish player letters or private memories to GitHub. Real provider secrets server-side only. Future server must authenticate, enforce atomic quotas, idempotency, bounded context and retention/deletion. Offline fallback remains existing game.
Milestone 1: isolated mock correspondence core, tests; milestone 2: opt-in UI and local persistence; milestone 3: authenticated cloud adapter and durable scheduling after director configures accounts. Claude owns visual/UI, GPT owns core. No paid deployment authorized yet.

## v0.2 · 漱玉实验通信

书匣 → 漱玉 · 书信（实验）。Claude 的溪石可调用 `window.SanjoLetters.open()`。
读取投笺当日和雨况，不写生活引擎，不改存档。仅在投笺时生成本地模拟回信，无后台发信。
默认刷新即忘。投信前主动开启或读取本机信箱才使用独立明文存储 sanjo-letters-v1。
每人保留最近 20 封，按收信人重建话题和私人理解。删除清空两人的本机信箱。
同一浏览器同源页面共享，可被同源脚本读取。无 Web Locks 时仅使用临时模式。

### 人格依据（Issue #1 v1–v3 及财用增补）

日向兼容线。尊氏从风物和具体反例出发，直义从细节、规律和制度代价出发。
两人可各自好奇、误解、拒绝和改变看法。直义以财用争取自主，兼顾开源、节流、
储备与生活趣味，权责相称，不索取财务数据或给个人投资建议。幸福已成立。
收信是事实，信中陈述与私人理解不自动成为世界事实。禁止以离线为由施压。

### Cloudflare（尚未部署）

在仓库根用 Wrangler 4 与其依赖 Miniflare 验证。构建目录放仓库外。

```sh
wrangler deploy --dry-run -c cloud/wrangler.toml --outdir /tmp/sanjo-dist
node tests/worker-smoke.cjs /tmp/sanjo-dist/worker.js
python tests/letters.py
```

仅供单一受信服务端调用。无公开路由、无浏览器密钥、无自动上传。
总监配置独立 Worker、SQLite Durable Object 绑定 LEDGER、私有访问路径，
在 Worker Secrets 中设置随机 ACCESS_TOKEN（至少 32 字符）。先将 MODE 设 mock，
DAILY_CALLS 设 1 至 100 的整数。默认 off 和零额度。关闭即切回 off。
POST /letters 使用 Bearer 鉴权，JSON 字段为 consent（必须为 true）、actor、
body 和 id（UTC Unix 日序号、连字符、32 位随机小写十六进制）。同一信件重试保持原 id。
仅接受当日 id。成功返回 reply、reflection。409 不重发，429 停止，502 不自动重试。
全局按 UTC 日原子预扣，失败也占额度。仅存当日请求标识，次日闹钟清除。

真实模型须另行批准供应商、费用上限及数据处理条款，配置服务商硬预算、
MODEL 与 Secret API_KEY 后才可切换 openai。每次最多 2000 个 UTF-16 单位来信、
384 输出 token。次数限制不等同于金额封顶。仅发送单封信与固定人格，store=false
不保证供应商零留存。未来客户端须逐封明示授权，禁止上传旧信箱、存档或私人记忆。
后台调度与真实模型联调尚未启用。
