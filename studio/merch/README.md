# 首样包 P1 · 打样用

先读 [specification.pdf](specification.pdf)。每种工艺用相同两位尾号。01 方糖、02 折角团、03 小C、04 拓扑方糖、05 关节豆、06 笔尖团、07 帧章、08 刻度团、09 灯滴、10 折页团。首样方案未签样、未批量生产。车缝样、绣花针带、色样、材料和销售地检测需由工厂实物确认。

| 代号 | 文件 | 打样要求 |
| --- | --- | --- |
| M01–10 | flat/Mxx-print.svg 与 cut.svg | 直径 58 mm 整背软磁贴，2 mm 出血。 |
| K01–10 | flat/Kxx-print.svg、white.svg、cut.svg | 50 × 58 mm 透明挂件，孔径 3.5 mm。黑色白墨版作遮罩。 |
| P01、02 | plush/Pxx-pattern.pdf、SVG 与 embroidery.svg | 短绒立体公仔。A3 横向 100% 原尺寸，不缩放，先量底部 100 mm 线。正片先绣后裁。 |
| P03–10 | plush/Pxx-pattern.pdf、SVG 与 print.svg | 双片圆形短绒抱枕。净直径 138，裁直径 150，单侧缝份 6 mm。前片 152 方稿对中心，先印后裁，后片取同底色。两片正面相对车缝，底留 45 mm 返口，填棉后暗缝。小C绣感由印花表达。 |
| F01–03 | print/Fxx-*.stl | 带底座的一体摆件，按 mm 导入，Z 向上，正面朝负 Y。小C双耳压线均朝鸭嘴开口。标准件和验证件采用相同底座。F03-Active 不计入 40 款 BOM。 |
| F04–10 | print/Fxx-*.stl | [R2 极简浮雕章](review/r2/README.md)，直径 58 mm，总高约 4.74 mm，图案朝 +Z，平背。打印方向、支撑和收缩补偿待实机打样。 |

**工厂回单。** 在 [清单](BOM.csv) 补报单价、开版费、最低量、交期、样号和实测尺寸。proof.png 的洋红线不印。扁平稿均为 sRGB，输出配置和材料由厂方回传，签实物后锁版。首样通过前不授权大货。概念图仅传达质感，矢量版、STL 和签样控制尺寸。

## 03 号 · 小C对版

小C是男生，默认保持胖嘟嘟体型。双耳罩沿壳缘压出细弧，正面开口相向，侧面都朝鸭嘴。日常青灰与靛色保持适度色差。服装概念不增加订货款号。

[M03 磁贴](flat/M03-print.svg)、[K03 挂件](flat/K03-print.svg)和 [P03 抱枕](plush/P03-print.svg)共用标准版待机造型。正面看左 C、右 Ɔ。两道青灰细弧随彩稿印刷，不加贴字。K03 背面 UV 制版时将正读彩稿与[白墨版](flat/K03-white.svg)一起镜像一次，白墨内缩 0.2 mm。P03 按 [A3 纸样](plush/P03-pattern.pdf)居中套印，先量 100 mm 标尺。三款均待实物确认线条、套色与材质，未签样。

按[双款复核](review/f03/README.md)和[试制单](review/f03/FACTORY.md)对照标准件与[轻盈健身版](print/variants/F03-Active.stl)。腹宽约为标准版的 85%，头身比和脚蹼不随腹部缩放。未附双款复核资料时，原 F03 只保留为历史件。两版都没有实物签样结论。

## 360° 修订

查看 [逐角校样](review/README.md) 后再切片。F03 已增加尾羽，总深 46.39 mm。F04–10 使用 [R2 第三轮](review/after/medals.mp4) 的凹眼、双层折面和圆肩边，以 [逐件尺寸](print/inspection.json) 为准。旧版手册中的浮雕图按 [P1 历史稿](review/p1/manifest.json) 区分。
