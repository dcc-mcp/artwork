# 鼠标源资产来源与使用范围

[仓库总声明](../../NOTICES.md) · [CUA MIT 许可](LICENSE-dcc-cua.txt) · [上游 CUA MIT 许可](LICENSE-upstream-cua.txt)

1. **10 个正式角色与专员档案**：直接引用仓库既有源文件 `studio/pets/{classic,fold,chick}` 与 `studio/specialists/{model,rig,skin,anim,param,lookdev,code}` 中的五态透明 PNG（`256×256` RGBA），基线提交 `29a830a3b32e3745afbcadd706adbb9e85d6ba18`，不改写原人物、宠物与协议身份。
2. **3 款已确认头像变体**（`portrait-x`、`portrait-l`、`portrait-tuanzi`）：从已审阅的透明概念图板裁切并去背归一化为 `128×128` RGBA 源母版（源图板 SHA-256：`a331ce78eb778fe861f0cc1d30d1f6c580196a44c99bb574ab60564999c80e4b`），每个变体仅保留 6 张唯一源图，其余状态通过 `contract.json` 引用映射复用，并共用 `variants/shared/takeover.png` 标准西北箭头。
3. **未登记角色边界**：本契约不包含尚未完成审核及主线合入的新增角色。后续已批准角色以增量方式加入 `studio/system.json` 与本契约。
4. **许可与分发边界**：CUA 兼容工具链及示例遵循各自附带的 MIT 许可。本仓库设计资产未授予通用商标、字体再发行或额外商业量产许可；产品分发、上架与对外宣传前须继续遵循仓库总声明与权利核验要求。
5. **实机声明边界**：截至基线打包校验，已完成 208 个 `.cur` / 1,248 项 Windows 原生加载校验、13 套 CUA v2 主题编译及 156 张官方渲染静帧检查；macOS 实机、SkyDive 实机及桌面/DCC 真实应用跨 DPI 接管验收尚未在此契约内宣称通过。
