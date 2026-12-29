# 规则怪谈洗衣店 · 提审资料

| 字段 | 提审内容 | 规格 |
| --- | --- | --- |
| 名称 `appName` | 规则怪谈洗衣店 | 7/14 字符 |
| 宣传语 `slogan` | 夜班守则，第三次违规就失踪 | 13/14 字符 |
| 图标 | [logo.jpg](../release/logo.jpg) | 512 × 512，JPEG，150,211 字节 |
| 封面 | [手印与黄雨衣](../release/cover-handprint.jpg) | 1080 × 1440，JPEG，771,146 字节 |
| 代码包 | [night-laundry.zip](../night-laundry.zip) | 图标单独上传 |

首版 1.0.0 选用休闲玩法，头像昵称用于守夜榜，相册用于保存题卡和报告。[手机预览码](../release/preview-qr.png)仅供测试。[送审参数](../release/submit.json)与[操作记录](../release/session.json)保存在项目内。

## 首次送审

2026-12-28，用户确认手机预览通过后提交 1.0.0。正式作品 ID 为 `6b326474f739ae0015b780df`。提交回执和作品状态查询均显示「审核中」，版本历史接口返回「小工具不存在」。送审包与扫码包一致，MD5 为 `83032903ca6ea050b11513eaae5f2360`。

已申报头像昵称和相册权限。首次状态查询的高级能力列表为空，排行榜是否已开通待核实。

![洗衣机玻璃上的手印与红色指示灯](../release/logo.jpg)

## 制作记录

[封面原图](../art-source/cover-handprint.png)由内置 imagegen 参考游戏滚筒场景及图标生成。封面沿用第三幕夹在机门里的黄色袖子和玻璃手印。

<details>
<summary>封面生成提示词</summary>

Create a finished vertical 3:4 Chinese illustrated mystery game key art poster. Image 1 is a four-panel style reference for the game. Use ONLY the lower-left scene as the hero, recompose it into a single portrait poster. Image 2 is the game icon reference for the palm print and red light. No collage. No pasted icon. A single cinematic full-bleed midnight scene, premium atmospheric painted realism. Confront us with the closed round chrome porthole on an old ivory coin-operated washing machine. The huge circular window fills almost the full width of the poster from near top to just above the lower third. On the INSIDE of dark misted glass, one unmistakable lonely pale glowing five-finger handprint, subtly streaking down with condensation, large and easy to see at thumbnail size. Behind it only darkness. Tiny beads of water, cold cyan fluorescent reflections, faint crescent of red light from the drum. One red indicator glowing in the top right on the machine. A yellow raincoat sleeve is mysteriously caught in the bottom right of the door like the reference. No body or person, no blood or gore. Let shadows deepen to midnight petrol in the lower third. 
Typography is vital. In the deep shadows of the bottom third, horizontal centered on ONE line spanning almost the full width in very large bold, expressive warm ivory Chinese ink brush lettering write exactly “规则怪谈洗衣店” (seven characters). Below, smaller but legible vermilion Chinese print tagline exactly “夜班守则，第三次违规就失踪”. Keep a comfortable bottom margin. These two lines only. No quotation marks, no other text, numbers, logos, credits, borders, stamps, UI, or graphics. Keep lettering separate from the handprint. Composition should be eerie, restrained and iconic like a beautifully art directed supernatural thriller film poster.

</details>

[高清原图](../art-source/logo.png)由内置 imagegen 生成，1254 × 1254。使用 macOS sips 等比缩小至 512 × 512，按 JPEG 质量 95 导出。图标和原图均保存在离线包外。

<details>
<summary>生成提示词</summary>

Use case: logo-brand. Create a single square, full-bleed, textless app icon for a Chinese interactive mystery set in a rainy midnight laundromat. The entire image IS the front face of a vintage cream enamel coin washing machine, cropped edge to edge. Straight-on. A huge circular dark teal glass washer door with a chunky metallic rim and a latch to the right, centered, fills 80% of the width. The unforgettable central graphic on the misty black-blue glass is one luminous ivory palm PRINT in condensation, slightly tilted, five clearly separated fingers including thumb, large and instantly legible. Flat print only, no actual hand or arm. A single vivid vermilion indicator lamp glows on the upper right control strip, with a matching crescent of red light reflected at the bottom inside the glass. Cinematic cyan rim light, deep midnight petrol shadows, warm cream highlights. Richly illustrated retro mystery poster art with striking clean shapes, very sparing weathered paint detail, dramatic contrast. Eerie and intriguing, no gore or figures. Reads as a bold simple emblem at 48px. Keep the palm and circular door safe for a circular avatar crop. No writing, numbers, logo letters, arrows, frames, inset tile, rounded canvas corners or surrounding scenery.

</details>
