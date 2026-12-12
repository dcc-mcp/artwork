# DCC Buddy 二维头像与离线取帧演示

Studio 0.2.0-rc.1 本地审稿。点击查看[20 秒动效](../../studio/portraits/states.mp4)、[三人十态校样](../../studio/portraits/cel-review.png)和[分段台词](../../studio/portraits/motion.json)。全部画面由二维 WebP 图集离线取帧生成。片中情景、工具调用与结果均为示例。此片没有访问宿主、发送请求或测量设备刷新率。

## 如何核对

小L、小X、小C从左到右同步取第 0 至 119 格。片下方的 F 是本段从零开始的帧号。每段首帧均为关键帧。校样中每一列下方给出抽样帧号，金色列代表桌宠。小C的两侧耳罩特写取自同一张待机第 21 格，保持朝向，青色细弧均向脸颊开口。放大画面保留 128 像素原始画格的细节上限。

| 起点 | 状态键 | 观察点 |
| --- | --- | --- |
| 00 秒 | idle | 呼吸、眨眼、金冠、折签和双耳 |
| 02 秒 | thinking | 视线抬起，手托下巴 |
| 04 秒 | searching | 人像跟随放大镜转头 |
| 06 秒 | executing | 键盘、画笔、录音机 |
| 08 秒 | waiting | 面向用户等待确认 |
| 10 秒 | mcp | 方糖、折角团和小C黄鸭敲键 |
| 12 秒 | failed | 回到人像，单次播放 |
| 14 秒 | cua | 桌宠操作触控板 |
| 16 秒 | success | 回到人像，单次庆祝 |
| 18 秒 | speaking | 口型与回应手势 |

顺序来自原 motion.json。每段只展示一轮，实际客户端仅对明确归属当前会话且正在执行的 MCP 或 CUA 调用派出桌宠。成功和失败在第 119 格停住，其余循环。示例不改变权限、重试、审批或减弱动画的处理。

## 在 Artwork 副本复建

先合入二维图集及生成器，再合入这份总览增量。保留现有 motion.json。仅预览时直接读取已固定的 30 张二维 WebP，不需要重新绘制。若先重建图集，依次使用 `node tools/cel/build.mjs` 和 `node tools/cel/check.mjs`。旧的 tools/atlas.mjs build 与 tools/promo/portraits.mjs 可覆盖同名文件，统一构建时请将本脚本放在二维图集生成之后。避免使用旧版数据刷新本片。

使用项目根目录和 tools/promo 的现有锁定依赖。复核环境为 Node 24.11.1、@napi-rs/canvas 1.2.1、@resvg/resvg-js 2.6.2、FFmpeg 和 FFprobe 8.1.1、Python 3.12。编码器需支持 libx264。可通过 FFMPEG 与 FFPROBE 指定程序路径。中文系统字沿用影片工具的 BUDDY_CN_REGULAR 和 BUDDY_CN_BOLD，Windows 默认 msyh.ttc 与 msyhbd.ttc。角色名和序号使用项目 Buddy Ink Display。ZIP 不附带字体。

~~~sh
node tools/cel/states.mjs build
node tools/cel/states.mjs verify
node --test tools/motion.test.mjs
python -B tools/cel/pack-showcase.py DCC-Buddy-cel-showcase.zip
~~~

build 写入脚本所在工程的 studio/portraits，编码临时文件通过解码核验后再替换 states.mp4。verify 仅读取成品，重新生成内存校样并比较摘要。打包脚本先执行 verify，仅收录本说明、三份脚本和两份媒体，逐项读回，要求新的目标文件名。完整运行还需要另一份二维图集增量和原 Artwork 工程。分离验证时可用 CEL_ART 指向含依赖与原始规范的只读工程，CEL_ATLAS 指向含 manifest.json 的二维 motion 目录。常规合入后无需设置这两个变量。

## 复核依据

生成器锁定系统版本、图集清单、30 张 WebP 的长度与 SHA-256、原 motion.json、Buddy Ink Display 和浅色 Buddy 标识。人物色彩不做修改。纸白底、墨蓝时间轴与金色标记仅用于分栏和状态提示。切换图集后，需先审查二维来源，再更新 state-art.mjs 的对应摘要。禁止跳过校验。

- 图集清单 SHA-256 为 `b92904c6c74f3e0cc8a25d2c7dcefde75c6cc3d576f1772ddf2991cb7c3967d1`。
- 分段合同 SHA-256 为 `1f8ab95cc7a9497b8f669aa481a42f30d08979e9b7d534b2e585e4f14d664b3f`。
- 本机常规、粗体系统字摘要分别为 `d79c55e68b1131eea0cc1c47be4f572d964f28c682e143db2ad09c1e4cb07a3f` 和 `4508821b3dffe01f0ef5e5326a3e60df705a44633858811f67b6982dce3f6ee6`。不同字体或编码器可能使输出字节变化。
- MP4 为 1440 × 810、H.264、BT.709、yuv420p、无声、20 秒、恒定 60 fps。FFprobe 逐帧校验 1,200 个时间戳与各段首帧。FFmpeg 解码后按半尺寸逐区对照渲染稿，单区 RGB 平均绝对误差须低于 6/255，3,600 区不得重复。基准实测最大值 3.068 以内。
- 本轮两次构建均得 MP4 8,380,458 字节，SHA-256 为 `dcff97332ab304d772e1cf070ed6518f33153f93eb3ac342049957bf17a36045`。PNG 为 1680 × 960、924,168 字节，SHA-256 为 `90e0e3d624e4c724743caddff5ee7fcc12d820bbba382ef811b4700eb94e6388`。

本增量只负责展示和校验。原静态兜底、宿主性能记录、统一构建入口、发布清单与签样状态均保持原样。