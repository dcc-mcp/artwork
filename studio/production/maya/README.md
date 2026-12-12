# DCC Buddy · Maya 角色与绑定

[三人绑定](scenes/DccBuddy_rig.mb) · [三人表演](scenes/DccBuddy_performance.mb) · [小L](scenes/XiaoL_rig.mb) · [小X](scenes/XiaoX_rig.mb) · [小C](scenes/XiaoC_rig.mb)

![三人独立转台，每 30° 一格](review/figures-after.jpg)

## 小C · 两种体型

小C是男生。默认标准版胖嘟嘟，轻盈版保留同一头身比、手脚和录音机。角色朝向 +Z，双耳罩的青色弧形压边朝前，正面两道开口相向。单侧粗 C 是此前发行造型。

在单人或三人绑定、表演工程中选择 `XiaoC_Master_CTRL`，调整 **Training fit**（属性名 `bodyFit`）。0 为标准，1 为轻盈，中间可连续调节。轻盈版腰腹测量带宽度收 15%，前后深度收 10%，身高不变。纯模型没有该通道。小C在 19 个面部目标之外另有一个服装体型目标，仍为 35 个控制器。

| 标准 · 0 | 轻盈 · 1 |
| --- | --- |
| [60 fps 成片](review/body/regular-after.mp4) · [十二视角](review/body/regular-after.jpg) | [60 fps 成片](review/body/active-after.mp4) · [十二视角](review/body/active-after.jpg) |

[体型与耳罩回读](review/body/measurements.json) · [握持与鞋底轨迹](review/body/contacts.json) · [逐角评审、遮挡和待确认项](review/README.md)

## 打开工程

在 Maya 2026 中将本目录设为项目，打开 scenes 下的文件。单位 cm，Y 轴向上，角色朝向 +Z，24 fps。DccBuddy_rig.mb 适合开始新镜头。DccBuddy_performance.mb 已有一条 144 帧的表演，默认关闭控制器显示。使用图层 Buddy_BodyControls 和 Buddy_FaceControls 恢复控制曲线。单人绑定原点居中，三人组左右间隔 144 cm。新镜头用引用或另存副本。

## 历史教程与窗口实录

以下三条影像及字幕记录前一版制作过程，其中小C使用修订前耳罩。保留旧片用于说明建模、绑定和表演步骤。当前双耳罩与体型以本页工程及新版转台为准。

[Maya 窗口全过程](lessons/window.mp4) · [字幕](lessons/window.zh-CN.srt) · [13 章读回](lessons/window.json)

![Maya 窗口与同步视口近景](lessons/window.jpg)

录制由 DCC-MCP 在独立 Maya 2026.3.4 工程内按章节驱动。DCC-CUA 1.27.0 本地候选通过 WGC 绑定单一窗口，原始可变帧率素材包含 1,149 个采样。截取实际制作区间，裁去含本机路径的标题栏和下方状态条。右侧为同帧放大，StageCut 合成章节和字幕，30 fps 输出。没有模拟鼠标操作。初始蒙皮时 Maya 显示了一条权重归一化提示。写入最终权重后，脚本逐点检查非负与归一化，所有已交付绑定均通过重开校验。

[硬件渲染制作记录](lessons/production.mp4) · [中文字幕](lessons/production.zh-CN.srt) · [绑定技术演示](lessons/technical.mp4) · [技术字幕](lessons/technical.zh-CN.srt)

以上两条由 Maya Hardware 2.0 在实际命令执行后逐帧记录，再用 StageCut 排列镜头和字幕。教学时间按步骤编排。每人 21 个显示网格、29 个变形关节、21 个蒙皮节点、35 个动画控制器。眼、口两个 blendShape 共 19 个面部目标，含视线方向，面板提供 8 种可以组合的表情通道。每条手臂和腿有独立的 FK 与 IK。变形关节计数不含解算链和控制曲线。

## 从哪一个控制器开始

以 XiaoX_ 为例，换成 XiaoL_ 或 XiaoC_ 得到另一位角色。L / R 是角色自身的左右。

| 动画意图 | 控制器 | 验收 |
| --- | --- | --- |
| 全身移动与尺度 | Master_CTRL 的 translate、rotate、globalScale | 检查 0.5 和 2 倍，手持物与头饰跟随。 |
| 重心、转身 | Pelvis_CTRL、Spine_CTRL、Chest_CTRL、Neck_CTRL、Head_CTRL | 先看脚底约束，再看头颈、肩和衣领。 |
| 从肩画弧 | Master_CTRL.Arm_LIK 为 0，UpperArm_L_FK_CTRL、Elbow_L_FK_CTRL | 旋转上臂、前臂，与笔尖路径对照。 |
| 手腕到位 | Arm_LIK 为 1，Hand_L_IK_CTRL、Elbow_L_Pole_CTRL | 保持弯曲方向。切换前手工匹配到当前姿势。 |
| 抬脚、压脚尖 | Ankle_L_IK_CTRL、toeRoll、bank | 检查左右脚掌和脚跟接触。 |
| 眼睛与嘴 | Gaze_CTRL、Face_CTRL | 试 think、search、focus、surprise、worry、laugh、talk、blink。不要把互斥表情同时推满。 |
| 发束、折签和道具 | Curl_CTRL、Badge_CTRL、Grip_L_CTRL / Grip_R_CTRL | Master_CTRL 的 accessory 和 prop 开关独立。小L左手持键盘，小X和小C右手持笔和录音机。 |

## 交付范围

- [逐角审核](review/README.md) 与 [场景读回](verification.json) 保留转台和校验摘要。仓库内选五份制作文件。完整本地交付包另有四份纯模型和三份单人表演，共十二份。每次重建都产生新的 Maya 二进制文件头，按当批次的摘要验收。
- 造型参考[双主角转面](../../art/turn.webp)、[表情](../../art/faces.webp)、[小C转面](../../portraits/cturn.webp)。衣物和发束为分件卡通几何，含接合处的有意重叠。每个网格有参数化 UV，尚未做跨部件统一纹理图集、衣物模拟、面捕映射、实时 LOD 或碰撞体。
- [脚本和重建顺序](../../../tools/maya/README.md) · [剧场与游戏资产](../README.md)。Maya 绑定、Blender 剧场和 Godot 导出分别核对。游戏导入需另做骨骼转换、性能与交互验证。
