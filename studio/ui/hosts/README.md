# DCC Buddy 宿主界面

[设计依据与资料](sources.md) · [宿主参数](profiles.json) · [默认形象与专业方向](assistants.json) · [TypeScript](HostTheme.ts) · [作用域样式](host.css) · [来源与文件摘要](manifest.json)

![窄栏、手写笔与时间线的三种对话布局](proofs/09-input.png)

## 怎样使用样张

交互原型按[当前窄栏规范](../reading/README.md)落地。下列历史拼版提供色样和专业工作场景。不要把它们的第二行标题、气泡、专用表单或分栏复制进助手。共享前端只接收配色、输入约束、界面能力和经许可的上下文。

## 按工作方式选面板

| 场景 | 样张 | 布局与交互 |
| --- | --- | --- |
| 视口和建模 | [Maya、Blender、3ds Max、Cinema 4D](proofs/01-viewport.png) | 通道盒横排数值，属性和修改器可折叠。Esc 在宿主提供回焦能力时交还原生焦点。 |
| 节点与参数 | [Houdini、Nuke、Katana、ComfyUI](proofs/02-nodes.png) | 节点名与输入分栏。Houdini、Nuke 用 Ctrl 或 ⌘ 加 Enter 发送，ComfyUI 保留队列组合键。 |
| 绘画与雕刻 | [Photoshop、Krita、ZBrush、Illustrator](proofs/03-canvas.png) | 画布周围保持中性，手写笔使用 48 px 触点。画笔键和右键菜单归宿主。 |
| 引擎 | [Unreal、Unity、Godot、Roblox Studio](proofs/04-engines.png) | 区分组件、场景树与实例信息。播放和导航按键不注册成对话快捷键。 |
| 剪辑与动画 | [After Effects、DaVinci Resolve、Premiere Pro、MotionBuilder](proofs/05-timeline.png) | 宽底栏将输入区放到回复旁。较窄时回到单列。时间位置使用等宽数字。 |
| 文档与任务窗格 | [Excel、PowerPoint、Word、FreeCAD](proofs/06-taskpanes.png) | 表格范围、页面、章节与树形模型按不同方式呈现。保留工作表、文档和放映键位。 |

[配色与输入索引 1](proofs/07-palettes.png) · [配色与输入索引 2](proofs/08-palettes.png) · [逻辑像素、手写笔与焦点](proofs/09-input.png)

50 个适配器键覆盖 49 个产品。另纳入 Desktop 目录中 13 个产品，共 62 套配置、124 套明暗回退色。每组四个色样依次代表画布、面板、输入底色和强调色。焦点、链接、正文和按钮用色另按对比度计算。源色、设计色与实际主题的界限见[资料表](sources.md)。

## 接入约定

只从经宿主授权的当前面板快照读取 ID，禁止从聊天记录、用户文字、工具目标或进程名称猜测。未识别时保留当前产品主题。字号按逻辑像素计算，不叠乘屏幕 DPI。

1. 使用 `hostTheme(id)`，在局部面板根节点设置 `data-dcc-host={theme.id}` 与 `style={theme.style}`。不要给文档根节点设置宿主 ID。
2. 从 `hostPolicy(id)` 获取推荐的 `dock`、`width`、`compactBelow`、`focus`、`submitMode` 和 `reserve`。停靠位置与宽度仅供原生容器初始化，用户已调整的布局优先。设置 `data-dcc-dock`、`data-dcc-input`、`data-dcc-surface`、`data-dcc-density`。可按已有结构标记 `data-dcc-slot` 为 `toolbar`、`header`、`panel`、`thread`、`composer` 或 `send`。
3. 有原生配置时设置 `data-dcc-theme`，将 `nativeHostStyle(appearance)` 合并在默认样式之后。可按控件提供 `--dcc-native-canvas`、`--dcc-native-text` 等变量。Photoshop 可直接使用 UXP 的主题变量。未提供的值才回退到设计参数。不要覆盖宿主品牌、窗口背景与原生控件。
4. `hostFields(appearance)` 最多投影四个批准公开的标签和值，按视口、图层、树形目录和时间位置排列。没有数据时不显示示例值。输入法组合、弹出菜单和原生快捷键优先，`hostComposerKey` 只供已聚焦的对话输入框使用。
5. 桌面与 DCC 面板使用同一份组件。窄屏保留发送、停止与返回。移动端和触控按实际容器宽度适配，不以操作系统或消息来源判断。减弱动态效果、错误与等待仍保留文字提示。

## 宿主传值与身份

- `assistants.json` 为每个规范 ID 提供 `defaultProfile` 的来源和专业方向建议。八个主机的方向对照 `system.json`，现有样张中的人物按样张对齐。用户头像、已选形象和明确身份优先。专业方向只决定显示提示，主助手的协议角色默认仍是 `lead`，小C 的形象键不会成为角色或授权参数。
- `fontSize` 默认是 CSS 逻辑像素。只有 `fontSizeUnit: "device-px"` 且同时提供有效 `dpi` 时，才按 `fontSize × 96 / dpi` 换算一次。物理字号缺少 DPI 时恢复档案字号。不要再对面板、间距、预览图或触控目标整体缩放。
- `submitMode` 是偏好。生成阶段和运行时都检查保留键。调用 `hostSubmitMode(policy, native?.submitMode)` 获取实际模式，用它显示提示，并将规范 ID 传给 `hostComposerKey(event, mode, id)`。Epic 保留 Enter 和 Escape，改用组合键发送，回焦使用按钮。ComfyUI 保留 Ctrl+Enter。宿主未提供回焦能力时，不注册假动作。
- SDK 引导提供的 `surface` 与桌面工作区的 `currentSurface` 属于入口身份，外观更新只能覆盖相同宿主。原生服务、主题发布、真实焦点和工具事件由接入方负责，离线设计档案无法代替这些能力。

## 离线复现

原始配置为本目录的 `profiles.json`。生成器和样张文案位于 [tools/hosts](../../../tools/hosts/)。在 Artwork 根目录使用 Node 24 和已有依赖。中文样张使用系统字体，图标和工作流插图来自 Studio，头像来自原始透明 PNG。样张不读取宿主，也不调用 DCC。

```sh
node tools/hosts/build.mjs
node tools/hosts/proofs.mjs
node tools/hosts/manifest.mjs
node tools/hosts/build.mjs --check
node --test tools/hosts/hosts.test.mjs
node tools/hosts/verify.mjs studio/ui/hosts
```

在 `dcc-assistant` 仓库用 `node scripts/vendor-hosts.mjs <本地 Artwork 目录>` 同步，再追加 `--check` 复验。Desktop 继续用既有的 `scripts/vendor-conversation.mjs` 从该仓同步。在 Artwork 侧将最后一条命令的目录换成任一消费端的会话目录，可直接验证镜像和全部别名。

这些图说明设计意图。对照样张中的数值、场景和状态均为示例。Maya 的独立停靠窗口和缩放已[单独复核](../reading/README.md)。其他原生集成、输入法、真实快捷键、触控笔与无障碍设备仍需在目标环境验收。
