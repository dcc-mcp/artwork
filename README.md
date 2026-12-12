# DCC Buddy · 角色与产品设计

**Studio 0.2.0-rc.1** · [中文设计手册](output/pdf/DCC-MCP-Studio.pdf) · [Agent 接入](AGENTS.md) · [源码与生成](BUILD.md) · [历史备份](backup/README.md) · [范围与来源](NOTICES.md)

**一分钟看 DCC Buddy**　[中文影片](output/film/DCC-Buddy-60s-zh-CN.mp4) · [English film](output/film/DCC-Buddy-60s-en.mp4) · [中文字幕](output/film/DCC-Buddy-60s-zh-CN.srt) · [English captions](output/film/DCC-Buddy-60s-en.srt) · [制作与校验](tools/promo/README.md)

[![小L写出纸鹤的结构，小X画出它的翅膀](studio/art/cover.webp)](output/film/DCC-Buddy-60s-zh-CN.mp4)

小L写程序，变成桌宠时叫**方糖**。小X画分镜，变成桌宠时叫**折角团**。小C是戴双耳罩的男生，变成桌宠时是圆肚黄鸭。他能坐满工作室，也能趴在一颗键帽上。

[对话动效 · 20 秒](studio/portraits/states.mp4) · [历史 Maya 窗口实录](studio/production/maya/lessons/window.mp4) · [制作过程](studio/production/maya/lessons/production.mp4) · [绑定技术演示](studio/production/maya/lessons/technical.mp4) · [设计 Skills](skills/README.md)

![小L、小X、小C与派出的桌宠](studio/portraits/proof.png)

平时对话使用卡通半身像。只有明确执行中的 MCP 或 CUA 调用才切换成桌宠。三位角色各有十段两秒动作。每套 120 格，按实际刷新时间选帧。减少动态效果时保留静态表情。可查看[二维图集、历史帧率记录与状态规范](studio/portraits/README.md)。

| 想做的事 | 直接打开 |
| --- | --- |
| 在不同软件内落地 | [49 款宿主标识](studio/adapters/README.md) · [62 份交互和配色档案](studio/ui/hosts/README.md) · [Maya](studio/adapters/maya/) · [Blender](studio/adapters/blender/) |
| 为小L、小X、小C做动画 | [三人 Maya 绑定](studio/production/maya/scenes/DccBuddy_rig.mb) · [表演场景](studio/production/maya/scenes/DccBuddy_performance.mb) · [多轮转台](studio/production/maya/review/README.md) · [重建](tools/maya/README.md) |
| 做简约子 Agent | [七个轮廓和五种状态](studio/specialists/README.md) · [工种章和试制规格](studio/merch/review/r2/README.md) |
| 设计新产品、选 Logo | [总标、Desktop、Buddy 与 CUA](studio/brand/README.md) · [平台图标包](studio/brand/desktop/kit.zip) · [应用对照](studio/proofs/identity.png) |
| 做桌宠、专员与衍生插画 | [10 个角色、50 个姿态](studio/pets/README.md) · [小C四视校样](studio/portraits/cturn.webp) · [分工图](studio/proofs/crew.png) · [八种 DCC 工作流](studio/proofs/workflows.png) |
| 实现对话与工具界面 | [交互规范](studio/ui/README.md) · [明暗主题 CSS](studio/ui/tokens.css) · [机器可读的规范](studio/system.json) · [窄屏](studio/proofs/panels.png) |
| 用中英文品牌字 | [Buddy Ink 字库](studio/font/README.md) · [标题体](studio/font/BuddyInkDisplay.ttf) · [A4 印样](studio/font/print.png) |
| 给团队发微信表情 | [程序员日常](studio/wechat/code/gif/) · [团团催进度](studio/wechat/pm/gif/) · [小C和伙伴](studio/wechat/crew/gif/) · [配套素材与投稿说明](studio/wechat/README.md) |
| 做动画、游戏、短片 | [纸鹤剧场](studio/production/README.md) · [可编辑模型、动作与道具](studio/production/models/) · [装配方法](tools/models/README.md) · [历史 Godot 样例](https://github.com/dcc-mcp/showcase/pull/66) |
| 找厂商打样 | [工艺总表](studio/merch/README.md) · [首样单](studio/merch/specification.pdf) · [40 款 BOM](studio/merch/BOM.csv) · [打印模型](studio/merch/print/) |

## 在 Maya 里和小X一起审片

![DCC Buddy 在 Maya 里展示横滑图带、操作和本轮图片链接](studio/ui/reading/maya.png)

[窄栏阅读规范与 128 组排版校验](studio/ui/reading/README.md) · [作品图](studio/ui/reading/dock-result.png) · [点击正文进入图集](studio/ui/reading/link.png) · [控制器名称换行](studio/ui/reading/collapsed.png)

Maya 2026.3.4 实窗审阅，宿主内加载共享前端开发包，使用离线样例。日常对话优先二维半身像。八张参考图共用一行，点正文中的图片名可直接跳转到本条回复的对应图片。

## 三种角色，两种小C

[默认与轻盈版](studio/wardrobe/xiaoc/proportions.png) · [头饰与穿搭](studio/wardrobe/README.md) · [小C单人绑定](studio/production/maya/scenes/XiaoC_rig.mb) · [双耳与 3D 打印](studio/merch/review/f03/README.md)

[雨后邮局 · 团团限定装扮](studio/wardrobe/rain/scene/README.md) · [角色 GLB](studio/wardrobe/rain/scene/Courier.glb) · [完整场景 GLB](studio/wardrobe/rain/scene/RainPost.glb)。日常沿用清亮的大眼神，慢半拍作为这一组的特别款。

## 设计取舍

组织总标只留开口的 D 和一枚关键帧。DCC Buddy 的桌面入口用取景框，对话入口把两位搭档的眼形收进同一个对话框。表演中人形、桌宠与职业工具分别管理，工种不会改变角色名。卡通是主线，CG 模型负责镜头与游戏复用，真人只留站位参考。

![小C的人像表情与桌宠姿态](studio/portraits/cfaces.webp)

[初登场故事插画](studio/art/introC.webp)保留早期单侧耳饰。现行造型见[体型与装扮](studio/wardrobe/README.md)。

![七位专员的简约形象](studio/specialists/proof.png)

### 小X客串项目经理

第一排对应用户给定的四句台词。文字由本项目的 Buddy Ink Display 排印。旧日常表情留在 [draft-daily](backup/draft-daily/)，不混入投稿。

![团团催进度的十六张静态原稿](studio/proofs/wechat.png)

### 交付与发布

[跨仓库变更](ROLLOUT.md) · [新稿 SHA-256](studio.sha256) · [原始素材与生成记录](studio/art/prompts.json)。当前为候选版。开 PR、素材校验、平台审核和生产签样各自独立。软件在构建前固定必要资源，避免抓取浮动分支。

## 360° 验收

[历史对比片 · 32 秒](studio/production/review/comparison.mp4) · [验收要求](studio/production/ORBIT.md) · [人形与道具](studio/production/review/README.md) · [打印件](studio/merch/review/README.md) · [剧场与桌宠逐角记录](https://github.com/dcc-mcp/showcase/tree/2b47c247af86a706c1b675fe41564946640d0c25/docs/showcase/voxy-crane-theatre/qa)

[历史剧场主镜头](studio/production/review/theatre.jpg)与上方对比片记录旧版装配。当前小C见[人形转台](studio/production/maya/review/body/regular-after.mp4)和[标准摆件](studio/merch/review/f03/README.md)。
