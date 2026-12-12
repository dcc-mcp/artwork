# Rain Post · 荷叶邮差复建

[模型入口](../../studio/wardrobe/rain/scene/README.md) · [三轮记录](../../studio/wardrobe/rain/scene/REVIEW.md) · [来源与摘要](../../studio/wardrobe/rain/scene/provenance.json)

从 Artwork 根目录运行。需要 Python 3.12、FFmpeg 和 FFprobe，复建时再用 Blender 5.1.1。命令均走离线文件。示例中的输出目录必须全新且位于 Artwork 之外。脚本不会下载资源、写入仓库或生成发布许可。

## 核验归档件

```sh
python -B tools/rain/verify.py
python -B tools/rain/verify.py --extract ../rain-angles
```

第一条读取两份 GLB、控制点、十个眼部形态键、终版脚本、预览、侧视帧与十段影片。每段检查 180 帧、60 fps、3 秒和解码指纹。第二条另将每段的 12 张全尺寸 PNG 写入轮次和视图对应的目录，文件 00 至 11 对应 0° 至 330°。逐张核对参考编码的 PNG 摘要时使用 FFmpeg 8.1.1。其他构建的 PNG 压缩结果可能不同，先复查原片和解码指纹。合入 Artwork 后会同时检查相邻的两张参考图，仅拿增量目录时会提示缺少参考。

## 在空目录复建第三轮

```sh
python -B tools/rain/rebuild.py ../rain-work --blender blender
```

将最后一个参数换成本机 5.1.1 可执行文件即可。入口检查 [七份源脚本](recipe/)，在独立工作区中依次建模、导出、重开母版、回读两份 GLB，并核对两种眼神、节点、装配接触和包围盒。只启动后台工厂模式，禁用自动执行和联网。勿直接在原稿目录运行 recipe 下的脚本。

- `RainPost/model/` 内的 RainPost.glb 含场景，Courier.glb 只含穿戴角色。原生 RainPost.blend 仅供本机编辑。工作区的原生文件、渲染帧、临时配置和日志都不要并入 Artwork。
- `RainPost/proof/after/` 内的 inspection.json、handoff.json 针对本次复建。核对位于 [建模](recipe/build.py)、[角色](recipe/courier.py)、[荷叶和水洼](recipe/lotus.py)、[几何](recipe/forms.py)、[检查](recipe/inspect_model.py)及[交接](recipe/handoff.py)的实现。
- Blender 导出时三角索引排列、细分和浮点法线可能改变文件摘要。脚本会分别报告复建件与归档件的字节一致性。交付按归档哈希认定，复建件须独立复检。

## 需要复拍时

```sh
python -B tools/rain/rebuild.py ../rain-reshoot --blender blender --movies
```

另启一轮复建，用 [Cycles 拍摄脚本](recipe/shoot.py) 先生成四段完整影片，再从每段影片解码 12 个角度。保留逐帧中间文件，预留足够空间。按 Artwork 的 `studio/production/ORBIT.md` 对照历史版本和两张参考，另查正侧面原尺寸、遮挡、接触与穿插，记录差异。新渲染没有自动签样效力。前两轮工程与脚本、原生母版和未压缩抽帧板仍由项目方单独保管。原片回读与终版模型重建已分开验证，精简整理未重新渲染整组影片。
