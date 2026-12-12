# Voxy · 角色与状态

[双主角](../art/cover.webp) · [立绘小L](../art/sources/l.png) · [立绘小X](../art/sources/x.png) · [四视图](../art/turn.webp) · [表情](../art/faces.webp) · [小C双耳四视校样](../portraits/cturn.webp) · [人像与桌宠姿态](../portraits/cfaces.webp) · [伙伴表](../proofs/crew.png)

| 形象目录 | 中文身份 | 必留特征与动作 |
| --- | --- | --- |
| [classic](classic/) | 小L，男主。桌宠方糖 | 蓝方体、方眼窝、三尖金冠、珊瑚红底边。人形发束像键帽，敲代码前停一拍。 |
| [fold](fold/) | 小X，女主。桌宠折角团，昵称团团 | 奶白原团，青色折签固定在角色左侧，方琥珀扣。人形短发、三枚 X 扣、信封袋。速写与配色是本行，PM 是剧场扮演。 |
| [chick](chick/) | 小C，男生，朋友兼子任务搭档 | 圆肚黄鸭、橙嘴、短翅、卷羽、双侧耳罩沿壳缘压线，开口都朝鸭嘴。先听再答。 |
| [model](model/) | 拓扑方糖 | 折面与线框笼，确认布线 |
| [rig](rig/) | 关节豆 | 豆形与三点骨链，试关节 |
| [skin](skin/) | 笔尖团 | 尖顶与权重笔，刷权重 |
| [anim](anim/) | 帧章 | 菱形与关键帧，找节拍 |
| [param](param/) | 刻度团 | 齿口圆壳与旋钮，细调参数 |
| [lookdev](lookdev/) | 灯滴 | 偏心火苗与光球，看材质 |
| [code](code/) | 折页团 | 连折纸页与括号，记代码和文档 |

小C默认胖嘟嘟，轻盈健身版保持脸型、手脚和头身比。参看[体型与装扮](../wardrobe/README.md)。早期[小C设定](../art/c.webp)与[三人同框](../art/introC.webp)保留单侧耳饰，只供故事追溯。

旧手册的 classic 与 fold 原本代表同一 Voxy 的两种画法。本版按新的故事设定区分小L和小X，保留原有选择键。Voxy 是家族名。角色名、故事岗位与 DCC Buddy 的协议角色分别记录。主控仍为 lead。chick 只用于选择外观，不能作为 role 发送。旧网站五位 Crew、Persona Lab 六位人物和其他实验皮肤均保留在备份中。

对话先用[三位角色的卡通半身像](../portraits/README.md)。只有运行中的 MCP 或 CUA 工具调用才出动对应桌宠。用户单独选择的桌宠外观保留。七位专员使用[简约版设定](../specialists/README.md)，名字下方的协议键保持不变。用于微信、打印和剧场时可以直接使用宠物形态。

## 接入与动作

每个目录含可编辑的五张透明 SVG、同名 256 px PNG 和一份相对路径皮肤。把完整目录一起带走。在包含 skin 命令的 DCC Buddy 上执行 `agent-buddy skin validate studio/pets/fold/fold.skin.json`。校验基准为 [2fda66a](https://github.com/dcc-mcp/agent-buddy/tree/2fda66a984e3108090a3fba397127f963831de02)。同名 0.3.0 二进制可能缺少该命令。使用支持 Studio 的 PR 版本时另有内置选择键。

状态从 system.json 读取。idle 待机、look 观察、work 工作、happy 开心、warn 警示。采集时优先隐藏画面叠层，观察图供状态栏使用。只有完成回读才播放成功动作，失败保留原因和重试入口。不得从手势推断成功。画面不镜像，视线可以移动，徽记侧别保持固定。主控默认 48 pt，专员 34–36 pt，建议最多并排 3 只，更多折叠为人数和列表。减少动效时静止并显示标签。

开发新伙伴按 128 方画布保留透明边，轮廓先于道具，头饰仅保留一处。新增形象必须齐备五态、昵称与工种映射、缩略验证、来源和可回退版本。不要改动旧协议枚举来承载故事身份。
