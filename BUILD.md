# 本地验证与导出

只校验已提交文件用 Node 24 执行 `npm test`。这项检查不依赖图形软件、网络或系统字体。备份另有[原始检查流程](backup/README.md)。使用 npm ci 安装锁定的开发工具后按需执行下列命令。

| 目标 | 命令 | 约束 |
| --- | --- | --- |
| Logo、工作流、角色 | `npm run build` | 更新 SVG、ICO、透明 PNG 和皮肤。工具与内容的职责分开。 |
| 桌面套件 | `node tools/desktop.mjs` | 用 Windows Noto Sans SC 渲染两种宣传卡，uv + Python 3.12 打包。应用字标已转路径。 |
| 品牌字体 | `uv run tools/font/run.py` | 先检查两套文案字表，新增字符见字体说明。 |
| 微信 | `npm run stickers` | 保留团团静态 16 张，重绘团团、伙伴、程序员共 40 张 GIF。用 `node tools/loops/crew-review.mjs` 复核伙伴专辑。 |
| 界面、角色板 | `npm run proofs` | 制作环境为 Windows，微软雅黑与 Consolas。另用 `node tools/chick-proof.mjs --check` 核对小C四视和表情板，审阅后用 `--write` 重建。图稿不作实机证据。 |
| 工厂源文件 | `npm run factory` | 数值单位 mm。输出印刷、刀线、纸样和封闭网格。 |
| 实物模型校样 | `blender --background --factory-startup --threads 6 --python-exit-code 1 --python tools/render_print.py` | 用 Blender 5.1 回读 STL。动画人形另见[模型流程](tools/models/README.md)。 |
| 中文手册、工艺单、纸样 | `uv run --python 3.12 tools/books.py` | Windows 字体和 ImageMagick 7。使用 pdftoppm 检查实际排版。 |
| 交付 | `uv run --python 3.12 tools/delivery.py --bill` | 重建空白 BOM 并分装 6 个包到 output/kits，本地包不重复进 Git。回单另存，已有清单时去掉 --bill。 |
| 复核 | `node tools/snapshot.mjs --write` 后运行 `npm run check` | 只对已检查的新稿更新摘要。核对实际变更，再更新下游 pin。 |

## 版本与扩展

当前 `studio/system.json` 是界面语义、产品、角色和宿主的入口。复制历史稿做衍生时为成品新建 ID，注明父版本、作者或工具、许可状态、变更与用途。推广到正式版本时记录审批人、批准范围、日期和准确哈希。保留旧版本回滚路径。只更换配色、背景或尺寸时从同一母版导出。禁止把未审阅的商标、私有屏幕、个人资料或账号信息放进发布包。

**扩展顺序。** 先在 system.json 里登记形象或宿主，随后更新对应的几何、名词和映射。新角色须具备五态与缺省行为，新宿主提供明暗操作图标和一个组合图。运行 16/32/48 px、小头像、单色、明暗主题与对比度检查。若改动属于桌宠协议、运行权限或工作流执行，需在相应产品单独实现和验证。

## 三维复核顺序

先读 [逐角验收规范](studio/production/ORBIT.md)。对留存的初版视频只做解码。模型改动先重拍基线，再修复和重拍 after。首轮文件需按版本留存，避免覆盖。

- [人形与道具转台](studio/production/review/README.md) 通过 Blender 导入 GLB。打印件使用 node tools/turntable.mjs after，依赖 FFmpeg、FFprobe 与 npm ci 的渲染组件。检查台使用面法线与屏幕空间遮蔽，成品预览另用 Cycles。
- [完整场景与分件](https://github.com/dcc-mcp/showcase/tree/2b47c247af86a706c1b675fe41564946640d0c25/docs/showcase/voxy-crane-theatre/qa) 在 Showcase 仓库生成。核对同一版号后使用 node tools/orbit_evidence.mjs <showcase-checkout> 计算各组原件、成片、抽样哈希。抽样按当前 FFmpeg 的 RGB24 解码器和 320 × 180 哈希代理计算，视觉评审使用原比例抽帧板。实际对比片使用 node tools/orbit_reel.mjs <showcase-checkout> 生成。

## DCC Buddy 角色和宿主

先运行 `npm ci` 和 `npm ci --prefix tools/promo`。采用 Node 24，图册中文排印依赖 Windows 系统雅黑。离线构建采用下列顺序。

1. 卡通半身像用 `node tools/portraits.mjs` 和 `node tools/portrait-proof.mjs`。小C校样按 `tools/chick-proof.mjs` 的参数从真实转台复建。二维动作使用 `node tools/cel/build.mjs`、`node tools/cel/check.mjs` 和 `node tools/cel/states.mjs verify`。旧立体图集只在独立副本重制。
2. 宿主档案更新后依次运行 `node tools/hosts/build.mjs`、`node tools/hosts/proofs.mjs`、`node tools/hosts/manifest.mjs`、`node tools/adapters/build.mjs` 和 `python skills/prepare.py --write`。核对两个消费端的共享会话模块，保留每个下游的固定来源。原生主题和保留按键优先。
3. `node tools/proofs.mjs` 后用 `uv run --python 3.12 tools/books.py` 排版。按 [宣传片说明](tools/promo/README.md) 从三维源重建镜头与音乐。最终影片及 SRT 存在 output/film。
4. 查看每个校样与转台，复核版本后 `node tools/snapshot.mjs --write`。运行 `npm run check`、`node --test tools/specialists/*.test.mjs tools/reliefs/*.test.mjs skills/tests/*.test.mjs` 及 `python -m unittest discover -s skills/tests`。
5. 十个离线交付件使用 `uv run --python 3.12 tools/delivery.py --bill --showcase <Showcase仓库> --sanitized <脱敏工程目录> --full-exports output/kits`。完整输出另需十二个经过验证的 Maya 场景和音频分轨。缺少这些本地文件时，可独立运行前六包。文件清单或摘要变化需要重新验收。

## 当前交接

`npm run stickers` 重建三套共 40 张 GIF。保留 PM 原稿作为设计来源。`tools/delivery.py` 默认输出 01–06 和单独的动图包，完整交付另传已审核的 Showcase、清理过的 Blender 源、Maya 及影片资料。07 是历史对比片，当前修订看 F03、Maya、纸鹤剧场和雨后邮局各自的逐角记录。

[阅读组件证据](studio/ui/reading/contract.json)由受控样例实窗截图和逐源摘要组成。新画面重新核实宿主、Web 包、运行时、缩放和裁切范围，不允许拿旧画面充当新版的性能数据。[雨后邮局复建](tools/rain/README.md)使用单独的场景及转台流程。
