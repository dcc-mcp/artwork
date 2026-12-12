# Artwork workspace

从 README、studio/system.json 和对应的子目录说明开始。backup 为旧稿和原授权，只读。不要把历史图或厂商标记吸收到新模板中。

- 先选择 family、desktop、buddy、cua 的语义，再选主题。源文件为 tools 下的生成器和 studio 下的原稿。不得从压缩预览反推颜色。
- 使用现有十个形象和八个协议角色。创作小L、方糖、小X、折角团和小C时读取 studio/pets/README.md。英文与中文短标题优先用 Buddy Ink。正文、代码和密集表格用系统字体。增加新标题前查字表。
- UI 读取 studio/ui/README.md。应用观察与输入仅允许项目 dcc-cua 的 DCC-MCP ui-control 路由。动作前报告 provider=dcc-cua、运行时版本、PID 和 HWND。绑定不全时停止界面动作，禁止回退到其他界面控制工具。
- 衍生物记录父版本、来源、实际使用范围、颜色变更、最小尺寸 proof 和签样状态。商品按 SKU 输出。禁止把视觉稿写成已发布产品、真实操作证据或可量产结论。
- 运行 npm test。只有在人工复核输出后才用 node tools/snapshot.mjs --write 更新新稿清单，不改旧版清单。下游固定版本与哈希，禁止构建时拉取浮动分支。
- GitHub 只用本机 git 与 gh。核对远端主机，提交身份 loonghao <hal.long@outlook.com>。gh pr create 前运行 gh api user --jq .login 核实 loonghao，不改全局配置。

## 三维交付

所有三维模型和场景须按 [360° 规范](studio/production/ORBIT.md) 先生成完整视频，再从成片解码抽取各角度。逐角对照参照图和前版，修复轮廓、遮挡、装配及穿插，重拍并复验。不得用主图替代。导出几何变更后同步视频、逐角记录和源文件哈希。未验证的接收端单独列明。
