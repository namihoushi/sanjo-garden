# 無刀楽而有心之可能性 · 2026-12-13

## 实际可用的路径

书匣 → 漱玉 · 书信（实验）→ 無刀楽。若要跨会话保留内容，先主动开启本机信箱。
点击加载，确认约 542 MB 的公开文件下载。等到「设备内生成 · 已就绪」再投笺。
无需账号、信用卡、密钥、服务器或常开电脑。可断网推理。加载失败、输出不合格、冷却或当日次数用完时，投笺仍会得到标有「模拟回信」的回复。
生成内容可能失实。日文可作输入，当前提示偏向中文。未验证手机实机、日文一致性或低内存设备。
浏览器关闭后不运行。下一次需重新加载，尽量复用缓存；系统清缓存后需重下。
模型缓存与私人信箱分开删除。网络流量、电力、设备资源仍有成本，建议使用不额外计费的 Wi-Fi。
设备内存不足时浏览器可能直接回收页面，未保存草稿可能丢失。

### L0–L4

- L0 继续由主游戏驱动。模型不能写入生活事件、存档、仓库或账户。
- L1 仅在投笺、启用研究、开匣和恢复前台等事件判断。以游戏日、雨况和漱玉当前的苔、花、叶、霜雪或水光出题，不推断人物亲临。
  按角色独立检索至多两段同字相关旧札。截断与排序是启发式，无法保证语义相关。
- L2 在独立 Web Worker 用 Transformers.js 3.8.1、单线程 WASM 和 INT8
  [Qwen2.5-0.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct)
  （Apache 2.0）生成。仅下载固定版本的公开资源并校验 SHA-256。
  jsDelivr 与 Hugging Face 可见 IP 和资源路径。运行库加载完毕才交给它人物输入。
  每次最多 88 个新 token，取前两句完整句，超时 90 秒。输出只能作为文字。
  每人每 UTC 日最多 6 次推理，间隔 60 秒，重复题用摘要去重。临时模式按页面计算，
  持久模式在信箱锁内预扣，含失败次数。模型输出不重试。仅小配置文件网络异常重试一次。
- L3 另行勾选自主研究，每人每游戏日最多一则。观察、反例、所望三阶段轮换，
  读取该人上阶段札记。保留每人最近 12 则，额满等下一可用日再遇事件推进。
  不追补每个错过的时刻，不把研究结论或所望当事实或付款许可。
- L4 失败原因记在本机尝试记录，可由人复核。外部模型、自动购买、自动充值、自动升级均无执行路径。
  Worker 只接受 mock，默认 off 和零次，即使配置旧 MODE 与密钥也拒绝。
  旧适配器的编解码只用于注入的测试夹具。没有部署服务，没有以第三方免费承诺代替零支出硬限制。

### 建设部阶段协作

点击「生成虚构题单」只展示当前角色、游戏日、雨况和题目。没有自动导出或自动上传。
自愿检查后可手动交给有权使用的 ChatGPT、Codex 或 Claude，要求只返回 JSON，粘贴到笺文后点导入。
例如将 day 和 rain 改成题单值，字段名不变。

```json
{"actor":"tadayoshi","day":1,"rain":false,"intent":"observe","text":"若只记变动，能否免去逐日抄录？"}
```

核对角色、当日、天气、长度、重复及意图白名单。observe 只收录，defer 当日延后，
write 可为同日同天气的下一次自主研究提供素材。展示为「建设部代拟」。
绝不分享信件、私人札记、个人信息、密钥或整个存档。仅在原有订阅包含额度内手工操作，关闭额外用量。
[OpenAI](https://help.openai.com/en/articles/8156019) 与
[Anthropic](https://support.claude.com/en/articles/9876003-i-subscribed-to-a-paid-claude-plan-why-do-i-have-to-pay-separately-for-api-usage-on-console)
的订阅与 API 分开计费。不使用消费者界面自动化。

## 云端调查

以下是查阅官方页面时的公开条件，未注册、未绑定支付、未执行云推理。没有验证特定账号免绑卡、特定地区可注册或永久免费。
地区不明时不转发。所有候选均需再查所在地、模型许可证、免费账户实际余量、无自动扣款和数据条款。
任何换区、多账号、付费回落、自动购买或第三方转付均不采用。

| 服务 | 文档列出的能力与门槛 | 隐私、地区与决策 |
|---|---|---|
| [Workers AI 价格](https://developers.cloudflare.com/workers-ai/platform/pricing/) | Workers Free 每天 10,000 Neurons，UTC 零点重置，超额失败。按模型和输入输出计量，不等于固定信件数。可考察 Qwen3 30B A3B，多款模型要求付费方式。 | [标准无状态推理](https://developers.cloudflare.com/workers-ai/platform/data-usage/)不用于训练，通常不留正文，有安全、法律、有状态功能及第三方例外。[协议](https://www.cloudflare.com/terms/)含制裁与出口限制。未来只考虑独立免费账户，不启用付费计划或 Gateway 余额。 |
| [Gemini 价格](https://ai.google.dev/gemini-api/docs/pricing) | 3.5 Flash-Lite 文本输入输出有免费档。[上限](https://ai.google.dev/gemini-api/docs/rate-limits)按项目和模型，须在 AI Studio 查实际 RPM、TPM、RPD，每日按太平洋时间重置，未取得账号实值。 | [未付费条款](https://ai.google.dev/gemini-api/terms)允许产品改进、人工审阅，有地区例外。18+、专业或业务用途限制，向欧洲经济区、英国、瑞士提供客户端须使用付费服务。[地区](https://ai.google.dev/gemini-api/docs/available-regions)列日本和台湾，未见中国大陆。排除私人通信。 |
| [Groq Free Plan](https://console.groq.com/docs/rate-limits) | 公开表中 gpt-oss-20b 和 120b 各 30 RPM、1,000 RPD、8,000 TPM、200,000 TPD，实际按组织控制台。可做短文本推理。 | [协议](https://console.groq.com/docs/legal/services-agreement)约束出口、制裁，未经授权不用于训练。[普通推理](https://console.groq.com/docs/your-data)默认不保留，排障和滥用调查可留 30 天，法律例外，可配置 ZDR。未核实当地开户。 |
| [OpenRouter](https://openrouter.ai/docs/api/reference/limits) | 仅模型名后缀为 :free 的变体。累计购买不足 10 credits 时每分钟 20 次、每日 50 次，不购买提额。模型轮换、可用性和输出结构不稳定。 | [18+ 条款](https://openrouter.ai/terms)，还受实际模型提供方地区限制。[平台](https://openrouter.ai/docs/guides/privacy/data-collection)保存元数据，有选择加入及法定义务等正文例外。[下游](https://openrouter.ai/docs/guides/privacy/provider-logging)保留和训练条件各异，需限制路由。排除私人通信。 |

## 设备方案比较

中日文覆盖、角色稳定性取决于权重、提示和量化。Qwen 模型卡列中日文与 32,768 上下文，
小院刻意使用短上下文，未验证长文或研究的事实准确性。

- [Ollama](https://docs.ollama.com/capabilities/structured-outputs) 支持本地 JSON Schema。
  [llama.cpp](https://github.com/ggml-org/llama.cpp) 有 GGUF 量化与语法约束，可自建或嵌入。
  手机浏览器无法在关闭后维持其主机服务，未要求常开主机，未开放局域网端口。
- [WebLLM](https://webllm.mlc.ai/docs/) 适合有 WebGPU 的设备，显存、兼容性和耗电影响很大，未实测。
- [Transformers.js](https://huggingface.co/docs/transformers.js/index) 选用 WASM 以降低 GPU 依赖。
  权重 512,096,557 字节，加载、校验、缓存与张量需要多份内存。使用文本验证后在程序内封装结构，
  不信任模型 JSON。小模型偶尔离题、重复、说错身份。真正的后台连续认知尚不可用。

## 复测

逐个运行 tests/*.test.js，再运行 python tests/letters.py 与原 tests/tabs.test.py。
真实推理可在本地 Chromium 执行以下命令，需 Playwright 与 curl。只下载公开文件，
不把权重或信件写入 git。测试把资源地址映射至回环服务器，校验相同哈希，加载后断网。
两封固定虚构测试输入不属于玩家通信。

```sh
assets=$(mktemp -d)
mkdir -p "$assets/qwen/onnx" "$assets/dist"
base=https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/resolve/22942cb7d7ba4cc81bb4673549ca4d4614469b5e
for f in config.json tokenizer_config.json tokenizer.json generation_config.json onnx/model_int8.onnx; do
  curl -fLsS "$base/$f" -o "$assets/qwen/$f" || exit 1
done
for f in transformers.min.js ort-wasm-simd-threaded.jsep.wasm; do
  curl -fLsS "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/$f" -o "$assets/dist/$f" || exit 1
done
python tests/device.py "$assets/qwen" "$assets/dist"
```
