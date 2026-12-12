# DCC Buddy · 一分钟产品片

**创意主线。** 小X从一张原画里笑起来。小L写绑定，小X设计表演，小C把握节奏。对话把三人请进 Maya。镜头跟着眼神与手腕走，绕场复核后切到三只桌宠的纸鹤剧场。结尾进入产品网站。用简短画面文案与原创器乐配乐，静音观看时也能跟上。

| 时间 | 镜头 | 可核对的依据 |
| --- | --- | --- |
| 0–4 s | 从平面设计切入表情特写、产品字标 | 角色原画与真实三维绑定 |
| 4–10 s | 每两秒介绍一位角色 | Blender Cycles 摄影棚和 Maya 动作 |
| 10–18 s | 对话、参考图、检索和工具派发 | 真实动作图集。界面为标注过的交互示意，内容为示例。 |
| 18–30 s | 建立轮廓，装配道具，人物独转 | Maya 原生几何，带实际装配顺序 |
| 30–40 s | 关节、权重热图、控制器、手腕和眼睛 | 读取变形关节与蒙皮权重，展示实际控制器结果 |
| 40–48 s | Maya、Blender、Houdini、Godot | 四套宿主设计示意。颜色读取宿主档案。 |
| 48–54 s | 环绕、合演、纸鹤剧场 | 复拍的摄影棚、表演顶点与原生剧场骨骼 |
| 54–60 s | 产品署名、入口、五音标记 | DCC Buddy 与 DCC-MCP，指向 dcc-mcp.github.io |

## R4 对话镜头增量

对话段从第 600 帧开始，在第 1080 帧切回原有工序镜头，按零基帧号计。先用小X的二维人像思考、检索。第 840 帧起，画面示意当前 MCP 调用正在执行，头像换为折角团。三张预览等高且保留各自的画布宽度。用户消息、助理回复、单行工具摘要和深底 Python 预览分别占行。代码只作画面内容，没有执行工具或采集真实会话。

从原 R4 成片复建这一版时，保留更新前的中英文 MP4、JSON 和 SRT 在 `out/r4-before-chat`。在已安装锁定依赖的仓库副本中运行以下命令。工作目录须不存在。使用 Python 3.12、Node 24、FFmpeg 与 FFprobe 8.1.1，沿用下节的字体配置。

```sh
node tools/cel/check.mjs
python -B tools/promo/chat_cut.py out/r4-before-chat out/r4-chat
```

[增量脚本](chat_cut.py) 固定两份输入影片和小X四张图集的 SHA-256。它调用 [film.mjs](film.mjs) 的 chat 模式，只生成两组 480 帧，写入各自的 chat 目录。inventory.json 的 rendered 记录渲染范围，frames 只统计外部三维源帧数。终版输出在 `out/r4-chat/film`。重新导出时保留原有授权文件和音乐提示表。

源片在第 600、1084 帧有独立解码入口。第 1080–1083 帧是原有转场，从原片读回并以极低量化重新编码。其余未改镜头直接复制视频包。沿用 [master.mjs](master.mjs) 的已审核音轨模式，保留 AAC 原声和原 SRT。复核第 599–600、1079–1084 帧的衔接，并逐帧确认字幕、头像和代码预览的边界。已更新的成片不能作为这条增量命令的输入。无旧片时按下节执行完整制作流程。

## 制作与重建

Windows 参考环境为 Node 24、FFmpeg、Maya 2026 和 Blender 5.1。字体来自本机，中文用系统雅黑，短字牌使用 Buddy Ink Display。其他系统可以把本机有权使用的字体路径分别传给 BUDDY_CN_REGULAR、BUDDY_CN_BOLD 和 BUDDY_MONO。执行 `npm ci` 和 `npm ci --prefix tools/promo`。无需浏览器渲染或在线服务。

以下命令在仓库根运行。工作目录 out 仅保存制作中间数据。保留现有输出，选择全新的目标文件夹。先按 [Maya 重建说明](../maya/README.md) 建好 out/MayaStudio、proof-figures 和 proof-props。对话镜头直接读取当前二维图集，合成前运行 `node tools/cel/check.mjs`。旧三维图集工作流只在独立副本复现，避免覆盖同名输入。复核成片第 708、795、930 帧的小X与折角团。剧场镜头读取 08 包的脱敏 theatre.blend。模型的 [多角度验收](../../studio/production/maya/review/README.md) 先于镜头选用。

```text
mayapy tools/maya/bake.py out/MayaStudio/scenes/DccBuddy_performance.mb out/motion
mayapy tools/maya/film_plates.py out/corrected
node tools/maya/plates.mjs out/corrected screen
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/promo/stage.py -- out/motion out/final-clay --width 1920 --samples 24 --shots L X C portrait team
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/promo/stage.py -- out/motion out/inbetween --width 1920 --interleaves --samples 24 --shots portrait L X C team
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/promo/stage.py -- out/motion out/sweep-c --width 1920 --samples 18 --shots orbit
node tools/promo/orbit.mjs out/sweep-c
blender --background --factory-startup --disable-autoexec theatre.blend --python-exit-code 1 --python tools/promo/dispatch.py -- out/stage60 --theatre --samples 20
```

Blender 默认使用 OptiX，未配置的工作站可增加 `--cpu`。间帧渲染在三维空间按时间采样顶点、相机和焦点。舞台上三人按真实的 144 帧表演重放。切换人物和产品章节使用关键帧色带。原画不做脸部变形。小角度视口演示、转台与真实窗口操作各自保留来源。

进入 [音乐源码](music/README.md) 按说明生成或校验配乐，下面的 out/Film/audio 需包含 WAV 和 QA.json。先生成 35 张分镜检查字幕和动作，最后各版本独立混音。时长 60 秒，1920 × 1080，60 fps，3,600 帧。H.264 与 AAC 立体声，另有 SRT。用 FFprobe 全片解码计数，FFmpeg 校验响度和峰值。

```text
node tools/promo/film.mjs out out/check zh preflight
node tools/promo/film.mjs out out/boards zh boards
node tools/promo/film.mjs out out/zh zh master
node tools/promo/film.mjs out out/en en master
node tools/promo/master.mjs out/zh out/Film zh
node tools/promo/master.mjs out/en out/Film en
```

导出前用场景图和最终解码图复核人物眼神、头饰、左肘权重、关节连接、装配方向、舞台边缘与片尾地址。保留原始工程和声部分轨。工程的产品名称与原始仓库名分别记录。

## R4 双语复建

本轮沿用第 2 号 PR 审核的时间线、两份各 23 条字幕、版式和器乐混音。只在独立工作目录重建，不覆盖参照版。可选参数 `--approved-film` 指向同一语言的原始 MP4、JSON 收据和 SRT 所在目录。它核对原片与字幕的 SHA-256，要求生成字幕和参照字幕逐字节相同，再复制原 AAC 数据包并核对摘要。省略该参数时仍使用原有的双 WAV 混音流程。

| 组装目录 | 帧范围及来源 |
| --- | --- |
| `final-clay` | L、X、C、portrait 各 000–059，team 104–163。用标准体型的表演烘焙。 |
| `inbetween` | 上述四个单人镜头各 000–058，team 103–162。采用同一烘焙与镜头在半帧处的三维采样。 |
| `corrected/screen` | 用同版 Maya 角色脚本和 `film_plates.py` 重建 1080–1499、1800–2309，经 `plates.mjs` 转为显示用 sRGB。画面来自离线三维图版，未使用历史窗口录屏。 |
| `proof-props/display`、`proof-figures/display` | 同版绑定文件的独立道具和人物转台。取道具 000–119、人物 000–179，沿用原片剪辑长度。 |
| `sweep-c/orbit` | 摄影棚完整环绕 000–119。 |
| `stage60/theatre/performance` | 更新双耳及键帽间距后的标准版剧场，取 000–119。 |

以下示例中 `out/sources` 已按表备齐，`out/r4` 是新的空目录。每种语言各核对 2,066 个不同源文件。不要混用旧的单侧耳罩、其他换装方案、轻盈版或缺帧时的替代图。交互与宿主面板保留设计示意标识。

```sh
node tools/promo/film.mjs out/sources out/preflight-zh zh preflight
node tools/promo/film.mjs out/sources out/boards-zh zh boards
node tools/promo/film.mjs out/sources out/master-zh zh master
node tools/promo/master.mjs out/master-zh out/r4 zh --approved-film out/approved
node tools/promo/film.mjs out/sources out/preflight-en en preflight
node tools/promo/film.mjs out/sources out/boards-en en boards
node tools/promo/film.mjs out/sources out/master-en en master
node tools/promo/master.mjs out/master-en out/r4 en --approved-film out/approved
```
