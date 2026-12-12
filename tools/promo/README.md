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

## 制作与重建

Windows 参考环境为 Node 24、FFmpeg、Maya 2026 和 Blender 5.1。字体来自本机，中文用系统雅黑，短字牌使用 Buddy Ink Display。其他系统可以把本机有权使用的字体路径分别传给 BUDDY_CN_REGULAR、BUDDY_CN_BOLD 和 BUDDY_MONO。执行 `npm ci` 和 `npm ci --prefix tools/promo`。无需浏览器渲染或在线服务。

以下命令在仓库根运行。工作目录 out 仅保存制作中间数据。保留现有输出，选择全新的目标文件夹。先按 [Maya 重建说明](../maya/README.md) 建好 out/MayaStudio、proof-figures、proof-props 和角色图集。剧场镜头读取 08 包的脱敏 theatre.blend。模型的 [多角度验收](../../studio/production/maya/review/README.md) 先于镜头选用。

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
