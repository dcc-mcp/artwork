# 2026-12-12 · 下游设计接入

这轮通过本机 gh 获取组织内 133 个公开仓库的默认分支文件树。用标识、角色、图标及品牌资源文件名和重复 Git blob 做初筛，再检查实际引用。已处理的产品和发布路径列在下表。筛查不能覆盖任意命名的内嵌二进制、历史视频和远端动态配置。

| 仓库 | 范围 |
| --- | --- |
| [dcc-mcp-core #3097](https://github.com/dcc-mcp/dcc-mcp-core/pull/3097) | 管理端、VitePress、明暗标识、文档及分发名称 |
| [dcc-mcp-cli #49](https://github.com/dcc-mcp/dcc-mcp-cli/pull/49) | 命令行文档、WinGet 与 Homebrew 展示文案 |
| [dcc-assistant #6](https://github.com/dcc-mcp/dcc-assistant/pull/6) | 对话组件源、图像、预览、流式回复和品牌 |
| [agent-buddy #26](https://github.com/dcc-mcp/agent-buddy/pull/26) | 十套内置皮肤、工种映射、动作、Windows 图标、演示编排 |
| [dcc-cua #561](https://github.com/dcc-mcp/dcc-cua/pull/561) | 项目图形、三浏览器扩展打包和商店图源 |
| [dcc-mcp.github.io #69](https://github.com/dcc-mcp/dcc-mcp.github.io/pull/69) | 首页、导航、工作流符号、明暗主题 |
| [.github #63](https://github.com/dcc-mcp/.github/pull/63) | 九种语言的组织主页 |
| [showcase #66](https://github.com/dcc-mcp/showcase/pull/66) | Blender 舞台、5 个 GLB、Godot 工程、2 秒循环片段 |
| [dcc-mcp-desktop #61](https://github.com/dcc-mcp/dcc-mcp-desktop/pull/61) | 桌面端对话、启动页、皮肤同步、应用套件、原生和 Web 图标 |
| [dcc-mcp-powerpoint #35](https://github.com/dcc-mcp/dcc-mcp-powerpoint/pull/35) | 演示文稿模板、两套 Logo 与包资源 |
| [dcc-mcp-office #51](https://github.com/dcc-mcp/dcc-mcp-office/pull/51) | 共享 Office 模板与明暗选择 |
| [dcc-mcp-agent-plugins #94](https://github.com/dcc-mcp/dcc-mcp-agent-plugins/pull/94) | 插件入口、配图、网站与构建资源 |

[母版来源](https://github.com/dcc-mcp/artwork/tree/2651d268dfa0aba4408db74a895cc45fac1dd5bd/studio/brand)固定新的 D、关键帧与 Desktop/Buddy/CUA 变体。Server、Client 保留独立图形，二进制名、上架标识符及独立产品 CueMesh 不随品牌切换重命名。厂商软件图标只标识原产品。历史演示画面、已签名的旧发行物、外部商店账户和组织头像不由这些 PR 更改。PR 进入评审不代表已合并、部署、商店上架或通过制造签样。
