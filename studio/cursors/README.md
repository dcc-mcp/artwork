# DCC Buddy · 场景驱动鼠标源资产契约

![十个正式角色档案与三款头像变体的状态对照](preview.png)

> 本目录只保存**版本化源资产、契约与校验规则**，不重复提交 1,859 个派生文件（1,248 张多分辨率 PNG、208 个 `.cur` 与 13 套 `.cua-theme`）。预览图仅代表静态资产校样，不构成真实应用交互、跨显示器 DPI、macOS 或 SkyDive 实机验收证据。

## 范围与名单

共 **13 款**（10 个正式 Studio 档案 + 3 个已确认头像变体），以 `studio/system.json`（Studio `0.2.0-rc.1`，基线提交 `29a830a3b32e3745afbcadd706adbb9e85d6ba18`）为唯一角色来源：

| 类型 | 条目 | 源路径 |
| --- | --- | --- |
| 正式角色（3） | `classic`（小L·方糖）、`fold`（小X·折角团）、`chick`（小C） | `studio/pets/{key}/{idle,look,work,happy,warn}.png` |
| 专员档案（7） | `model`、`rig`、`skin`、`anim`、`param`、`lookdev`、`code` | `studio/specialists/{key}/{idle,look,work,happy,warn}.png` |
| 已确认头像变体（3） | `portrait-x`（小X·头像）、`portrait-l`（小L·头像）、`portrait-tuanzi`（团子·头像） | `studio/cursors/variants/{key}/{idle,observe,click,app,done,failed}.png` |
| 共享接管态（1） | `takeover`（仅保留标准西北箭头，隐藏角色） | `studio/cursors/variants/shared/takeover.png` |

头像变体仅替换指针外观（`variant: "portrait"`），不新增 Agent 协议身份，也不改变 `studio/portraits/`、`studio/pets/` 的原始对话半身像与完整桌宠。未来已审核新角色通过 `studio/system.json` 增量登记，消费端应动态读取契约，不得硬编码角色清单。

## 状态、热点与分辨率契约

- **逻辑尺寸与热点**：`32 × 32` 逻辑像素，标准西北箭头尖端锚点固定为 `(4, 4)`；按比例缩放到各物理像素档位（128px 源母版对应 `(16, 16)`）。
- **原生分辨率（6 档）**：`24 / 32 / 48 / 64 / 96 / 128` px。
- **16 个逻辑状态**：
  - 12 个运行动作态：`idle`、`observe`、`click`、`drag`、`scroll`、`text`、`key`、`navigate`、`app`、`transfer`、`record`、`system`。
  - 4 个展示端覆盖态（不新增 CUA 协议枚举）：`waiting`、`done`、`failed`、`takeover`。
- **真实状态语义**：`click` 短暂显示点击态（150ms）后恢复当前语义动作；`done` 与 `failed` 仅在真实回读结果后显示；`takeover` 隐藏角色头像并始终把鼠标控制权交还用户。外观资源不得更改目标坐标、会话权限、Stop 或输入路由。

## 渲染路径与回退策略

- **首选透明源图路径**：受支持的桌面/覆盖层渲染器直接使用 128px 透明源母版或多档 PNG（Windows 按需加载 `.cur`，macOS 使用 `32+64` 物理像素组合为 `32pt NSCursor`）。
- **CUA v2 矢量兼容回退（历史参考）**：`contract.json` 记录了外部交接包使用 `cua-driver-actions-v2`（12 动作，128×128，参考热点 `(55, 30)`，编译器 `0.86.0`）生成的近似矢量 `.cua-theme` 基线计数。本仓库**不包含** `.cua-theme` 编译脚本，也不声明可在本仓复现或像素级一致。
- **安全回退**：缺失、损坏或不支持样式时回退到宿主原生安全指针，不伪造完成状态。

## 可复现构建与校验

```bash
# 1. 校验契约、源 PNG 尺寸/透明通道与全部 SHA-256（Node 24，零外部依赖）
node tools/cursors/build.mjs --check
node --test tools/cursors/cursors.test.mjs
```

```powershell
# 2. 在仓库外生成 13×16×6 PNG 与 208 个多分辨率 .cur（Windows，仅使用相对/参数路径）
pwsh tools/cursors/build-windows.ps1 -OutDir <output-dir>

# 3. 执行 Windows 原生 LoadImage / GetIconInfo / GetObject 校验（1248 项）
pwsh tools/cursors/verify-windows.ps1 -PackDir <output-dir>
```

macOS 接入参考见 `tools/cursors/macos/MacCursor.swift`。当前状态：**macOS 实机与 SkyDive 实机交互均未验证**，不得宣称已完成全平台集成。

## 来源与声明

详见 [NOTICES.md](NOTICES.md)、[仓库总声明](../../NOTICES.md)、[LICENSE-dcc-cua.txt](LICENSE-dcc-cua.txt) 与 [LICENSE-upstream-cua.txt](LICENSE-upstream-cua.txt)。
