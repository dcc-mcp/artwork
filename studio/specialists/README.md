# DCC Buddy · 七位工匠

[待机阵列](proof.png) · [五态及明暗小尺寸对照](states.png) · [微信表情](../proofs/crew-stickers.png) · [印刷对照](print.png) · [R2 审阅原稿](review.json)

**R2 已用于 04–10 号专员的二维桌宠。** 2026-12-12 确认造型方向，本轮同步桌宠、微信副专辑和二维商品稿。实机、投稿、授权和实物签样各自单独验收。

| 编号 | 现用皮肤 | 角色设定 | 三视图及工具 | 角色键 |
| --- | --- | --- | --- | --- |
| 04 | [拓扑方糖](../pets/model/model.skin.json) | [建模](guides/model.png) | [线框笼](studies/model/) | `model` |
| 05 | [关节豆](../pets/rig/rig.skin.json) | [绑定](guides/rig.png) | [关节链](studies/rig/) | `rig` |
| 06 | [笔尖团](../pets/skin/skin.skin.json) | [蒙皮](guides/skin.png) | [权重笔](studies/skin/) | `skin` |
| 07 | [帧章](../pets/anim/anim.skin.json) | [动画](guides/anim.png) | [关键帧](studies/anim/) | `anim` |
| 08 | [刻度团](../pets/param/param.skin.json) | [调参](guides/param.png) | [旋钮](studies/param/) | `param` |
| 09 | [灯滴](../pets/lookdev/lookdev.skin.json) | [材质灯光](guides/lookdev.png) | [光球](studies/lookdev/) | `lookdev` |
| 10 | [折页团](../pets/code/code.skin.json) | [代码文档](guides/code.png) | [括号](studies/code/) | `code` |

## 造型与状态

角色沿用 Studio 0.2.0-rc.1 的 [身份和颜色](../system.json)。每张待机图由两片色面和两只深色椭圆眼构成。主色保留壳色，背光面用同色系深色，眼睛与工具用 `ink`。折签位置 `tab.L` 收进角色左缘的转折面，正面看位于画面右侧。准确色值见 [调色板](../../tools/specialists/vector.mjs)。

观察时抬眼，工作时看向自己的工具，开心时加一笔短笑线，警示时身体降低、眼睛内倾。使用 [状态映射](../system.json) 保留文字提示。桌面、手机、网页和宿主的布局、触控目标及减少动态效果见 [交互规范](../ui/README.md)。

[尺寸对照](states.png) 下方是由实际 256 px 皮肤缩出的 24 px 和 32 px 样本，背景采用共享明暗面板色。请按原始像素查看。组内从左到右依次为待机、观察、工作、开心、警示。小尺寸先辨轮廓与动作，工具细节见设定页。

## 源文件和交付

- [现用目录](../pets/) 下每个专员有一份 `<role>.skin.json` 和 `idle`、`look`、`work`、`happy`、`warn` 五组 SVG 与透明 PNG。保留 `agent-buddy.skin.v1`、`dcc-mcp.voxy.team.<role>`、相对路径、调色板字段、`scale: 1` 和 `flip_with_gaze: false`。显示名 `brand.hud_title` 取 `products.buddy` 的 DCC Buddy。
- [公共绘图入口](../../tools/pets.mjs) 的 `pet` 与 `petFragment` 共用 [R2 矢量绘制](../../tools/specialists/render.mjs)。128 方画布导出 256 方 sRGB RGBA。无外部引用和全局 SVG ID，片段可重复混排。工作态的工具动作以零相位为静态母版。下游按本地消费格式复制，守护进程使用同名 PNG 与皮肤 JSON，桌面端使用同名 SVG。
- 本目录的同名角色子目录保留审阅时的 R2 对照件，不重复注册。[review.json](review.json) 保留当时的状态、代码和来源摘要。`sha256` 对应的 121 份审阅文件已冻结，其中 77 份与现用包逐字节一致。整合后的共享生成器与新印刷对照图不属于原审阅快照。
- `studies/<role>/{front,side,back,tool}.svg` 依次为正面、角色左侧、背面及独立工具。三视图同一比例，工具单独放大。设定页保留可编辑 SVG 和同名 PNG。角色名超出 Buddy Ink 字表，中文标签用系统字体，角色键用等宽字体。
- [微信副专辑](../wechat/crew/) 使用 Buddy Ink Display 原字幕。每张 240 × 240，54 帧循环，共 1.8 秒。白边用于深色对话底，外侧透明。[副专辑对照](../proofs/crew-stickers.png) 用于复核字幕和轮廓，旧版 10 帧记录不适用于本轮。

## 商品与旧稿边界

[印刷对照](print.png) 取 [M 磁贴、K 挂件的实际校样](../merch/flat/) 与 [P 抱枕正面图](../merch/plush/)。三组均使用 R2 待机图。M、K 背景由薄荷色改成纸色 `#FFFAF0`，便于辨认笔尖团的浅绿轮廓。P 保留奶色 `#FFF6E5`。图形放置宽度分别为 46、35、114 mm。原刀线、白墨版和缝份不变。洋红刀线不印。纸样以本轮 SVG 为准，既有 PDF 与早期插画按旧稿区分，待重新导出后再核对。

**F04–10 已换为 R2 极简浮雕章。** [现用 STL](../merch/print/) 采用第三轮数字模型，见 [逐角记录](../merch/review/r2/README.md)、[360° 视频](../merch/review/after/medals.mp4) 与 [几何摘要](../merch/review/after/audit.json)。原 P1 造型、源文件和材质示意保存在 Artwork `030216521c4c469b5995483e2d723612f8d93b18`，见 [历史清单](../merch/review/p1/manifest.json)。光固化实打和量产签样尚未进行。

## 分项复核

在仓库根目录使用 Node 24 与仓库锁定的依赖。设定页和印刷对照排版使用 Microsoft YaHei、Consolas。以下命令按范围生成，不运行 PDF 或三维生成器。

```sh
node tools/specialists/build.mjs --active
node tools/stickers.mjs
node tools/factory.mjs --specialists
node tools/specialists/print-proof.mjs
node --test tools/specialists/specialists.test.mjs tools/specialists/delivery.test.mjs
```

`--active` 先核对 R2 摘要，再仅写入七个现用目录。省略该参数则生成本目录的对照件、设定页和五态校样。两种方式均保留原审阅快照。常规工作室构建通过相同的绘图入口生成现用文件。
