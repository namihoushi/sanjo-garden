# 三条小院画面与素材

舞台采用 800 × 450 坐标。人物定位以坐垫接触点或脚底为锚。廊下在人物与庭木之间留空，书斋掛軸置墙面，障子只透光。松径、溪边缩小前后景人物比例，寝所保留席面、衾与低灯。

| 素材 | 入口 | 替换约定 |
|---|---|---|
| 廊下、书斋、溪边、松径、寝所 | assets 下的各场景 SVG | 保持舞台坐标，或同步调整 stage-model.js |
| 人物、猫 | figures.js | 临时立绘。分别保留慧源剃髪袈裟、尊氏折烏帽子直垂、猫的红首綱 |
| 姿势和物件区域 | stage-model.js | 定义姿势、落脚点、局部观看区域 |
| 人物素材与动作道具 | presentation.js | 差分可独立替换 |
| 天光、灯影和环境声 | env.js、polish.js、ambient.js | 保留现有静音控制，查看物件不会引发音效或奖励 |

立绘由 SanjoPresentation.register(character, poses) 接入，角色键为 bro 或 tada。每个姿势接受 body、expression、hands、sleeve、prop，值为带 src、x、y、width、height 的对象。src 使用 assets 下的 PNG、WebP 或 SVG。x 与 y 相对姿势层原点，坐姿原点位于坐垫接触处。站姿层另上移 42 单位，站姿素材底部应画至该层 y=42。原图默认朝向另一人，渲染时按实际朝向翻转。缺少全身素材时使用占位立绘。缩放、热点和立绘注册都只影响表现。

用 tests/scene-review.html 在 390 px 和 820 px 两种浏览器视口检查正式入口。
