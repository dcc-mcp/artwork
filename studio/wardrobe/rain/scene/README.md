# DCC Buddy · 雨后邮局 / 荷叶邮差

[完整场景 RainPost.glb](RainPost.glb) · [独立角色 Courier.glb](Courier.glb) · [三轮逐角记录](REVIEW.md) · [来源与摘要](provenance.json) · [复建步骤](../../../../tools/rain/README.md)

小X变成折角团，昵称团团。她举着信封迈过水洼，视线追着荷叶帽檐的水珠。沿用 `voxy.x`、`fold` 和 `tab.L`。角色自身左边是青色折签及琥珀扣，正视在画面右侧。右手持信，右靴抬起。本套服装不改变身份或权限。

| 默认 · Coffee | 专案特别款 · Daydream / 慢半拍 |
| --- | --- |
| [![深咖啡大瞳](coffee-256.png)](coffee.webp) | [![小瞳上望](daydream-256.png)](daydream.webp) |
| [完整场景转台](proof/after/scene.mp4) | [慢半拍转台](proof/after/daydream.mp4) |

## 选用和切换

| GLB 入口 | 内容 | 网格 / 三角面 | 宽 × 深 × 高，mm |
| --- | --- | ---: | --- |
| [RainPost.glb](RainPost.glb) | 含雨装、水洼、水花和叶芽 | 285 / 562,546 | 129.29 × 95.75 × 144.68 |
| [Courier.glb](Courier.glb) | 只含角色和穿戴件，便于换景 | 257 / 464,198 | 121.05 × 95.75 × 138.20 |

二选一导入即可。两份都是自包含 glTF 2.0，单位米，Y 向上。Blender 源为 Z 向上，正视从负 Y 看，根节点 `Rain Post` 已包含 0.025 缩放。按原比例导入，勿再次换算。表中为数字包围盒。

- 默认 **Coffee** 使用深咖啡大瞳与暖白双高光。专案四视图里的小瞳、上望和慢半拍神态保留给 **Daydream**。两种眼神只适用于本造型。
- GLB 中将左右眼的 `Tea rim`、`Iris`、`Pupil`、`Pearl`、`Spark` 各自的 `Daydream` 权重同时设为 1，恢复时全部设为 0。共十个网格，后缀为 `.L` 和 `.R`。Blender 复建母版用第 1、2 帧选择这两个端点。GLB 未导出动画。
- 下表是分件父节点。保留父子关系再换装。任意视线、两端之间的混合、动作极值、服装替换和着地接触均需另验。

| 控制点 | 分件约定 |
| --- | --- |
| `CTRL.Courier` / `CTRL.Mochi` | 整个穿戴角色 / 糯米团头部。头部和帽组分别定位，改头型后重配帽托。 |
| `CTRL.Eye.L`、`CTRL.Eye.R` | 眼球与眼窝定位。L/R 按角色自身左右。 |
| `CTRL.Look.L`、`CTRL.Look.R` | 转动局部 X、Z 轴微调视线，瞳面与高光一起移动。 |
| `CTRL.Lotus` / `CTRL.Bookmark` | 荷叶帽带卷茎、叶脉、帽托和水珠。折签独立挂在帽组下，换帽时保留角色左侧的青色折签与琥珀扣。 |
| `CTRL.Cape` / `CTRL.Clasp` | 雨披、领片、包边和金扣。披风与挎包可分开调整。 |
| `CTRL.Satchel` / `CTRL.Pouch` | 整套背带包 / 袋身与翻盖。两端进袋侧扣耳，肩带回程藏在领口下。 |
| `CTRL.Letter` / `CTRL.Mitten.R` | 信封与握信的手分别定位。正视时二者位于画面左侧。 |
| `CTRL.Boot.R` / `CTRL.Boot.L` | 抬脚橙靴 / 落地橙靴。抬脚下的透明水花属于水洼组。 |
| `CTRL.Puddle` / `CTRL.Splash` / `CTRL.Seedling` | 水洼及水纹 / 靴底支承 / 叶芽。移动整景请使用最上层根节点。 |

## 制作依据与许可

取自 Artwork 的 `studio/wardrobe/rain/limited.png` 左上造型与同目录 `turn.png` 四视图。以造型为参照，未将参考图贴到模型上。四视图的背带在披风下若隐若现，实作将朱红背带移到外层，随褶面转折。透明水花并入水洼，抬脚处留出一段支承。配色为奶杏团身、黄绿荷叶、薄荷雨披、橙色靴、朱红邮包和蜂蜜色扣件，参数见 [courier.py](../../../../tools/rain/recipe/courier.py)。

静帧是 Blender 影棚图。GLB 不含原片灯光、相机和程序微纹。材质用到 clearcoat、transmission、ior 扩展，接收端显示可能不同。两张 256 px 图用于小尺寸审阅，针脚和叶脉请看大图与分件转台。

**试制边界**　DCC Buddy 视觉及装配候选。嵌件有意搭接，网格连通记录不代表单壳可打印。没有实物签样、受力与稳定性、开模、公差、材料安全或量产结论。沿用 Artwork 的 `NOTICES.md`，不新增商标、商业制造或再发行许可。印制、上架与外发须由项目方另行核实权属、地区和用途。
