# DCC Buddy 适配器

[全部工作流](collection.png) · [600 px 明暗对照](comparison.png) · [手机与小图标](sizes.png) · [目录快照](catalog.json) · [软件与交互](hosts.json) · [来源和摘要](manifest.json)

![DCC Buddy 的 49 种工作流](collection.png)

## 选图

每个目录名都保留 `dccmcp dcc-types` 返回的原始键。先按键查 [hosts.json](hosts.json)，遇到 `aliasOf` 取目标记录。49 个软件对应 50 个键。`roblox` 和 `roblox-studio` 指向同一产品，两条路径均有相同的成品。`unreal` 的两个适配器仍在快照中，`epic` 单独指向 Epic Games Launcher。目录可发现性、可自动安装性与实机验收分开记录。

| 使用处 | 文件 | 尺寸与布局 |
| --- | --- | --- |
| 桌面网页、README | [Maya 明](maya/lockup-light.svg) · [暗](maya/lockup-dark.svg) · [Blender 明](blender/lockup-light.svg) · [暗](blender/lockup-dark.svg) | 1200 × 560，推荐显示宽 600 px。最低 480 px，内嵌产品字标宽约 204 px。 |
| 手机、窄栏 | [Maya](maya/compact-light.svg) · [Blender](blender/compact-dark.svg) | 两个重点产品另有 640 × 464 版本。宽 240–479 px 采用上下排版，320 px 校样见下图。 |
| DCC 宿主、导航与小图标 | [关节与控制环](maya/icon-dark.svg) · [镜面与网格](blender/icon-light.svg) | 每个软件独立绘制 32 × 32 工作流图标。原生显示 16、32、48 px，较小空间只用文字。图标旁用系统字标明软件名。 |
| 独立插图 | [纸鹤绑定](maya/workflow-light.svg) · [镜像细分](blender/workflow-dark.svg) | 两个重点产品提供透明 560 × 460 插图，适合已有产品标题的文档首页。 |

亮暗版本按实际承载面选择。README 使用 `picture`，保留原路径作为明底回退。手机按可用宽度切换，网页采用矢量图随像素密度缩放。其他软件在不足 480 px 时用工作流图标和文字。图标画幅与交互热区分开，触控热区至少 44 px，焦点描边 2 px、间隔 2 px。宿主原生菜单沿用系统字号、主题和键盘行为。图稿没有点击行为。

![两种手机排版与 16、32、48 px 图标](sizes.png)

## 工作流与色彩

DCC Buddy 使用 [伙伴标识](../brand/buddy/lockup-light.svg) 的双眼对话框和关键帧。整份 421 × 96 SVG 嵌入明暗母版，只做等比缩放和平移。软件名由同一套 [自绘几何笔画](../../tools/adapters/lettering.mjs) 排印，前缀 `for` 标明适配关系。短标题从本地 [Buddy Ink Display](../font/README.md) 提取轮廓，成品不依赖系统字体、远程字体或厂商图形。

[设计数据](../system.json) 提供底色、文本色和品牌色。深蓝 `#102544`、蓝 `#215AC4` 与青 `#16B9E6` 贯穿全组，插图另用浅蓝和深蓝表现折面、遮挡和深度。`for` 取自[宿主配置](../ui/hosts/profiles.json) 的明暗强调色，由[共用调色工具](../../tools/hosts/palette.mjs) 按画布校正对比度。插图里的 `accent` 单独强调当前操作。比如 Blender 的蓝色界面与琥珀色网格选区各有用途。

`manifest.json` 的 `subjects` 给出高亮、明暗墨色与软件前缀色 `reference`。高亮以形状、位置和深色边缘辅助识别。文字在对应背景上的对比度至少为 4.5。沿用 [界面变量](../ui/tokens.css) 的交互控件继续使用各自的焦点、警告、危险和成功色。外观与交互优先采用用户的原生设置，缺省行为查宿主配置的 `input`、`focus` 和 `reserve`。

- **Maya** 以紫色强调肩部、肘部和翼尖的关节。锥形骨段沿纸鹤的前翼排列，椭圆控制环在折面之前和之后穿过。选中关节时关注父子关系和旋转支点。
- **Blender** 用琥珀色标出编辑笼、选中面和中轴。左侧保留四边面和顶点，右侧画出平滑手柄。选择边环后可以对照细分预览和镜像接缝。
- **Houdini** 以发射源、弧线和离散采样表达粒子随时间的变化。**3ds Max** 从下到上展示方块、倒角和扭转的修改顺序。

`interaction` 是各软件的交互设计参考。它说明图中要表达的操作，不能用来证明运行时提供某个工具。设计稿没有改变用户的宿主偏好、快捷键、场景或运行权限。

## 来源与复现

本组为 Studio 0.2.0-rc.1 的 AI 辅助矢量设计候选，待项目方签样。软件名仅用于说明适配关系。图中工具、几何体、控制点和工作对象均为本组自绘。没有厂商图标、替代商标或第三方字体。授权范围见[项目说明](../../NOTICES.md)与[字体记录](../font/README.md)。

2026-12-12 用本机 `dccmcp dcc-types --offline --no-update-maintenance --output json` 固定发布目录。`catalog.json` 保存原始结构、目录哈希和来源版本，`hosts.json` 保存展示名、短标题、图意、色彩与操作。名称和操作参考 [Core 兼容矩阵](https://github.com/dcc-mcp/dcc-mcp-core/blob/6ba156262463bcfc5b4f4c632510c8e2d5a3b3e0/docs/guide/adapter-compatibility-matrix.md) 和本地工作流定义。快照仅作设计输入。过期的安装元数据不能用于部署。

比较图底排取自只读的 [Houdini 与 3ds Max Family v2 清单](../../backup/2026-12-12/collections/adapters/families.json)，仅在对照页按原比例渲染。原作 © 2026 DCC-MCP contributors，保留 [MIT 文本](../../backup/2026-12-12/collections/adapters/notices/showcase/LICENSE) 和 [第三方声明](../../backup/2026-12-12/collections/adapters/notices/showcase/THIRD_PARTY_NOTICES.md)。生成器校验两份旧稿的 SHA-256。新图与旧稿没有共享绘制路径。

![四组当前稿和两份历史参照](comparison.png)

从仓库根目录运行，使用 Node 24 和根锁文件已安装的渲染依赖。生成与校验均离线，不查询宿主或目录服务。

```sh
node tools/adapters/build.mjs
node tools/adapters/build.mjs --check
node --test tools/adapters/adapters.test.mjs
```

可选的下游只读核对会检查两种布局、明暗图片、README 和包名。最后一个参数指向对应检出目录。

```sh
node tools/adapters/verify-consumer.mjs maya ../dcc-mcp-maya
node tools/adapters/verify-consumer.mjs blender ../dcc-mcp-blender
```

1. 目录变化时先在独立步骤刷新本地快照，复核 `catalog.source_revision`、`sha256`、软件键和别名。构建入口只读已存文件。
2. 对齐宿主配置的目录版本、名称和别名。在 `hosts.json` 添加记录，用英文短语描述一项明确的操作。复核 [Buddy Ink 字表](../font/README.md) 和软件名称大小写。新增颜色在浅底、深底和无颜色时都要检查。
3. 在 [绘图模块](../../tools/adapters/illustrations.mjs) 注册 540 × 440 插图，在 [小图标模块](../../tools/adapters/icons.mjs) 单独绘制 32 单位图标。缺少数据、字形或绘制函数时应报错。
4. 生成后逐项查看三张校样及重点成品。只在签样后固定下游来源提交和对应文件摘要。保持现有包名、命令、链接、协议与环境变量兼容。未检查的接收端包含真实宿主、移动设备、网页浏览器、商店和发行安装流程。
