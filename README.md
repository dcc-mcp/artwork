# DCC-MCP 设计工作室

**Studio 0.2.0-rc.1** · [中文设计手册](output/pdf/DCC-MCP-Studio.pdf) · [Agent 接入](AGENTS.md) · [源码与生成](BUILD.md) · [历史备份](backup/README.md) · [范围与来源](NOTICES.md)

![小L写出纸鹤的结构，小X画出它的翅膀](studio/art/cover.webp)

小L写程序，变成桌宠时叫**方糖**。小X画分镜，变成桌宠时叫**折角团**。小C是戴着青色耳机的胖鸭。它能坐满工作室，也能趴在一颗键帽上。

| 想做的事 | 直接打开 |
| --- | --- |
| 设计新产品、选 Logo | [总标、Desktop、Buddy 与 CUA](studio/brand/README.md) · [平台图标包](studio/brand/desktop/kit.zip) · [应用对照](studio/proofs/identity.png) |
| 做桌宠、专员与衍生插画 | [10 个角色、50 个姿态](studio/pets/README.md) · [小C设定](studio/art/c.webp) · [分工图](studio/proofs/crew.png) · [八种 DCC 工作流](studio/proofs/workflows.png) |
| 实现对话与工具界面 | [交互规范](studio/ui/README.md) · [明暗主题 CSS](studio/ui/tokens.css) · [机器可读的规范](studio/system.json) · [窄屏](studio/proofs/panels.png) |
| 用中英文品牌字 | [Buddy Ink 字库](studio/font/README.md) · [标题体](studio/font/BuddyInkDisplay.ttf) · [A4 印样](studio/font/print.png) |
| 给团队发微信表情 | [团团催进度](studio/wechat/pm/png/) · [小C和伙伴](studio/wechat/crew/gif/) · [配套素材与投稿说明](studio/wechat/README.md) |
| 做动画、游戏、短片 | [纸鹤剧场](studio/production/README.md) · [可编辑模型、动作与道具](studio/production/models/) · [装配方法](tools/models/README.md) · [Godot 样例](https://github.com/dcc-mcp/showcase/pull/66) |
| 找厂商打样 | [工艺总表](studio/merch/README.md) · [首样单](studio/merch/specification.pdf) · [40 款 BOM](studio/merch/BOM.csv) · [打印模型](studio/merch/print/) |

## 设计取舍

总标只留开口的 D 和一枚关键帧。Desktop 用取景框，Buddy 把两位搭档的眼形收进同一个对话框。表演中人形、桌宠与职业工具分别管理，工种不会改变角色名。卡通是主线，CG 模型负责镜头与游戏复用，真人只留站位参考。

![小C加入小L和小X的纸鹤工作室](studio/art/introC.webp)

### 小X客串项目经理

第一排对应用户给定的四句台词。文字由本项目的 Buddy Ink Display 排印。旧日常表情留在 [draft-daily](backup/draft-daily/)，不混入投稿。

![团团催进度的十六个聊天场景](studio/proofs/wechat.png)

### 交付与发布

[跨仓库变更](ROLLOUT.md) · [新稿 SHA-256](studio.sha256) · [原始素材与生成记录](studio/art/prompts.json)。当前为候选版。开 PR、素材校验、平台审核和生产签样各自独立。软件在构建前固定必要资源，避免抓取浮动分支。

## 360° 验收

[32 秒修前修后对比](studio/production/review/comparison.mp4) · [验收要求](studio/production/ORBIT.md) · [人形与道具](studio/production/review/README.md) · [打印件](studio/merch/review/README.md) · [剧场与桌宠逐角记录](https://github.com/dcc-mcp/showcase/tree/2b47c247af86a706c1b675fe41564946640d0c25/docs/showcase/voxy-crane-theatre/qa)

![剧场重建后的 Blender 主镜头](studio/production/review/theatre.jpg)
