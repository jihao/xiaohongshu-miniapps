# 《雾灯酒店 · 蒙面疑案》试玩说明

[打开游戏](../game/index.html)后，点击顶部案名选关，或[从进阶第 6 关开始](../game/index.html#6)。每张题图都包括上方的案发画面和下方四位候选人的全身照。题干只交代案情，选项只标字母。所有判断依据都画在这两格里。点人或字母即可作答，选错可重选，答对才显示局部对照和推理过程。进度只在本次打开页面期间保留。选关页和最后一关的结案页都显示「更多案件持续更新中」。

当前共 20 关。《蓝钻晚宴》和《古堡停电》已移出。原第 21、22 关分别移至第 6、15 关。原有 #21、#22 链接仍能进入对应案件，原 #6、#15 现在指向替换后的关卡。

## 手机布局

[手机布局模拟图](mobile.png)按 393 × 852 逻辑像素绘制。点左上角案名可选关，底部提供上一关、分享和下一关。页面按小红书返回的窗口尺寸、系统按钮和底部手势区排版。右上角胶囊左边有空间时，选关入口和胶囊同行，否则移到系统按钮下方。测试图中的时间、胶囊与手势指示条仅用于模拟，不包含在发布包内。

## 分享本关

在题图或答对后的解析页点「分享本关」。分享预览只展示带关号的原题，不带选择、作答记录或解析。

- 离线试玩时可以长按或右键保存题图。想让朋友直接作答，解压[单关文件包](../challenges.zip)，只发送对应的 HTML，例如[第 12 关](../challenges/case-12.html)。对方保存后用浏览器打开，答对才会看到解析。单关文件内置判题数据，查看源码仍有可能找到答案。此包与小红书上线包分开。
- 网页部署到可访问的网址后，可以复制或分享带关号的链接，例如 index.html#12。对方打开即从该关开始。当前电脑的本地文件地址无法跨设备访问。
- 小红书全屏下可分享题图或游戏卡片。按[小红书分享接口说明](https://miniapp-sandbox.xiaohongshu.com/minitool/doc)，私信可发送指定题图，外部渠道可能截取当前屏幕。卡片接口没有关号参数，朋友需要在游戏目录按题图上的关号选关。旧版客户端可按提示保存图片或截图。

## 无答案题图

[两道进阶案](advanced.png) · [分享预览（模拟）](share-preview.png)

[第 12 至 20 关总览](cases-12-20.png) · [九张高清 PNG](../cases-12-20.zip) · [选关截图](menu.png)

[第 2 至 11 关总览](overview.png) · [十张高清 PNG](../ten-cases.zip) · [手机试玩截图](preview.png)

| 关卡 | 高清题图 | 直接试玩 |
| --- | --- | --- |
| 01 | [直达电梯](../artwork/puzzle.png) | [谁是蒙面劫匪？](../game/index.html#1) |
| 02 | [龙纹金盘](../artwork/case-02.png) | [谁带走了金盘？](../game/index.html#2) |
| 03 | [红幕失冠](../artwork/case-03.png) | [谁偷了王冠？](../game/index.html#3) |
| 04 | [雪场钱箱](../artwork/case-04.png) | [谁抢了钱箱？](../game/index.html#4) |
| 05 | [烘焙夜班](../artwork/case-05.png) | [谁拿走了礼盒？](../game/index.html#5) |
| 06 | [雪岭夜行](../artwork/case-06.png) | [谁偷了水晶头骨？](../game/index.html#6) |
| 07 | [温室夜盗](../artwork/case-07.png) | [谁偷走了兰花？](../game/index.html#7) |
| 08 | [海港金箱](../artwork/case-08.png) | [谁运走了金箱？](../game/index.html#8) |
| 09 | [午夜停钟](../artwork/case-09.png) | [谁拉停了塔钟？](../game/index.html#9) |
| 10 | [隧道涂鸦](../artwork/case-10.png) | [谁涂毁了壁画？](../game/index.html#10) |
| 11 | [片场偷拍](../artwork/case-11.png) | [谁拍下了剧照？](../game/index.html#11) |
| 12 | [雨夜追踪](../artwork/case-12.png) | [谁抢了红手袋？](../game/index.html#12) |
| 13 | [拍卖厅失窃](../artwork/case-13.png) | [谁藏起了金杖？](../game/index.html#13) |
| 14 | [窑房疑云](../artwork/case-14.png) | [谁偷了青瓷瓶？](../game/index.html#14) |
| 15 | [车站理发店](../artwork/case-15.png) | [谁拿走了怀表？](../game/index.html#15) |
| 16 | [枫庭失窃](../artwork/case-16.png) | [谁偷了招财猫？](../game/index.html#16) |
| 17 | [庆典惊箭](../artwork/case-17.png) | [谁射破了金气球？](../game/index.html#17) |
| 18 | [拳台惊变](../artwork/case-18.png) | [谁抢了金腰带？](../game/index.html#18) |
| 19 | [海湾集市](../artwork/case-19.png) | [谁抢走了钱袋？](../game/index.html#19) |
| 20 | [雪夜末班车](../artwork/case-20.png) | [谁抢了金凤钗？](../game/index.html#20) |

## 制作与验证

第一关用 [电梯](../artwork/elevator.png)、[出口](../artwork/exit.png) 和[排版稿](../artwork/poster.html)合成。新关使用 artwork/scenes 中的上下格插画和[排版稿](../artwork/cases.html)。原始插画编号不随关号更改，originalNumber 对应原图编号和旧关卡链接。题干、画面描述和结案推理在 game/cases.js。split 表示两格分界线占原图高度的比例，默认居中。crops 依次记录结案时的两处取景，按原图宽高的千分比填写左上角位置和宽高。每张取景图直接取自题图，答题前不会显示。

[插画生成记录](art-prompts.md)包含解题线索，建议试玩后阅读。完整导出会更新原图、试玩 JPEG、取景坐标和各批案件的总览图。改图后检查人物点击范围和结案页的局部取景。

在 glass-hotel 目录运行以下命令。导出和测试使用 Node、Playwright 和 Chromium。打包使用小工具构建技能内的审计脚本，可用 MINITOOL_SKILL 指定技能目录。

```sh
node artwork/render.cjs
node artwork/export-challenges.cjs
node tests/play.cjs
node tests/mobile.cjs
node tests/share.cjs
sh artwork/package-posters.sh
sh build.sh
```

测试覆盖五种浏览器视口的字母和人像区域、答错重选、答对图解、返回原图、关卡导航与破案记录。分享测试检查答题前后题图像素一致、接收者直接进关、所有单关文件判题，以及模拟小红书分享、保存和限额处理。设置 SHOTS 为已有目录可保存截图。若引入游戏引擎、Worker、离屏渲染或 WebAssembly，需重新判定打包脚本里的高消耗场景标记。

## 平台待验

本地浏览器检查只用于调试。用同一份 glass-hotel.zip 先在创服平台模拟器验证，再用 Android 和 iOS 真机分别扫码。检查顶部安全区、细小图案可读性、触摸命中、解析弹窗滚动和连续切关的内存占用。检查私信题图、游戏卡片、外部渠道截图和相册权限。
