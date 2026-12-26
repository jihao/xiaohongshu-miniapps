# 溪间 · 自然光景

[双击打开网页版](../brook.html) · [晴雨与流萤](weather.mp4) · [性能对比](weather.md) · [微风近景](breeze.mp4) · [地图移动预览](preview.mp4) · [小红书小工具 ZIP](../brook.zip)

默认从地图中央的四块踏石出发，地图边长为屏幕长边的 1.65 倍。手机单指拖动、双指缩放，电脑按住鼠标拖动、滚轮缩放，也可用方向键平移。缩放范围为 1 至 2.8 倍，最小倍率仍铺满屏幕。点底栏的准心或按 Home 回到踏石，同时恢复默认倍率。左上是红顶小屋和菜园，右上是果园与野餐垫，右下是向日葵和干草车。

[镜头代码](../web/camera.js) 以地图归一化坐标记录中心和可见范围。每次移动时，底图的 CSS 位移、WebGL 顶点投影和 Canvas 2D 变换共用同一组参数。放大时保留双指中点或鼠标下方的位置，碰到边界则优先保证不露底。水面的画布尺寸只随视口和性能档位改变。点击通过逆变换定位到地图，拖动超过 6 个 CSS 像素或使用第二根手指就取消本次点水。暂停后仍可移动地图。

页面默认显示实时水面。选择「河床」看底图，选择「水色」看静态深浅和倒影，选择「流向」看弯道网格，回到「水面」后点水可以看到涟漪。倍率按钮按 1、1.5、2、0.5 循环，控制整个动画时钟。右端四角图标可隐藏工具栏，再点画面或按 Esc 恢复。系统偏好减少动效时，初始为暂停。

## 自然效果

在「水面」视图中，第一排控制天气与光影，绿色表示开启。默认微风、落叶及岸边倒影。风力循环切换，其他按钮可自由组合。建议白天打开云影看树梢和水面的光线变化，雨天关掉落叶看雨点落水，夜间打开「流萤」看萤火虫和窗灯。前往河床、水色或流向视图会暂时隐藏这一排，返回水面保留原设置。[实现、开销与测试数据](weather.md)

## 微风与树叶

在「水面」视图点击风力按钮，在微风、阵风和无风之间切换。向右下拖动地图，放大左岸小屋旁的大树，观察靠近树干的枝叶和外侧叶簇。暂停与倍速同时作用于风和水，选择无风可单独观察水流。微风近景以 1 倍速、每秒 30 帧固定步进采集 7 秒，不包含在运行包内。

- [foliage.js](../web/foliage.js) 用椭圆组勾出树冠和花丛，记录各组的枝条支点与柔性。初始化时生成间距 10 个地图像素的局部网格，把边界权重、横向伸展、高度和柔性存进顶点属性。房屋、树干、石头和围栏等处额外固定。换底图时同步调整 crowns 和 fixed。
- [water.js](../web/water.js) 的顶点着色器按地图坐标给风力加传播延迟。低频分量驱动枝条绕支点摆动，高频分量控制叶簇的小幅转动和明暗变化。静止的树干和叶丛边缘平滑过渡。使用的是一组组叶簇，未逐片建模，也未求解空气动力学。
- 风与水共用镜头和三张静态纹理。开启风时多提交一次索引绘制，5,372 个顶点、9,386 个三角形。低分辨率 WebGL 仍保留风效。简化的 Canvas 2D 路径只画水，风力按钮随之隐藏。

## 视频方法与原型取舍

时间基于用户提供的 2 分 51 秒视频。图像为独立生成的场景，未使用视频帧、音轨或作者的游戏资源。页面只用本地素材。预览是在 Chromium 中按固定 1/30 秒时间步采集的 308 帧画面，先点水再通过鼠标模拟拖动。预览不进入运行包，也不能当作设备性能数据。

| 视频位置 | 具体实现 |
| --- | --- |
| 0:20 水深与岸线 | 在 [river.js](../web/river.js) 描出河岸和四块踏石。[maps.cjs](../tools/maps.cjs) 在构建时把水深、有符号岸距和踏石附近的纹理衰减分别存入 banks.png 的 RGB 通道，合并两张控制图的用途。 |
| 0:27 水色 | 浅处多保留河床色，深处增加蓝色和程序化天空亮斑。底图保持原尺寸单独显示，透明画布仅覆盖水域。 |
| 0:50 沿河坐标 | [water.js](../web/water.js) 用三次插值平滑河心和半宽，按中心线弧长累加纵坐标，横坐标按局部宽度归一。用切向投影修正弯道的横截线，限制投影变化防止网格翻折。当前河道沿纵轴单调，不能直接表示回头弯、分叉和环形河。 |
| 1:13 九档速度 | 速度按 3.8 × 1.55^k 递增，k 从 0 到 8。河窄和靠近河心处更快。每个片元只采样相邻两档，用平滑权重混合。网格的黄线以统一速度指示方向，底色越亮代表档位越高。 |
| 1:26 踏石 | 从水域中扣掉石头，迎水面在约 19 个原画像素内淡出水纹，背面约 12 个。没有求解真实的绕流和尾涡。 |
| 1:39 折射与波光 | 512×512 周期纹理的红绿通道存多尺度噪声。两层采样合成倾斜量，偏移河床采样点，叠加第三层移动噪声后只让波峰发亮。点击时叠加一圈随半径衰减的扰动。 |
| 2:12 焦散和岸线 | 蓝通道预计算 Voronoi 最近两点的距离差，用移动噪声扭曲采样位置，近似动态光网。岸距控制白沫的宽度。 |
| 2:28 性能 | 镜头静止时水面目标每秒更新 30 次，拖动时按屏幕刷新节奏同步更新水面投影与底图。分辨率按设备像素比和面积自适应。 |

水面使用一个 WebGL 1 三角带，共 512 个三角形，三张纹理按 RGBA8 估算约 11 MiB。动态画布默认像素比上限 1.25、面积上限约 90 万像素。持续掉帧后降低至约 36 万像素以内，减少雨滴、落叶和萤火虫，并关闭水面细纹。继续掉帧、着色器失败或缺少 WebGL 时，使用 Canvas 2D 简化水面，保留交互，舍去动态折射和焦散。首次上下文丢失时立即切到简化版，恢复事件到达后尝试重建一次。页面隐藏、暂停、河床和水色视图均停止连续动画，镜头变化时按需重绘。

## 构建和换图

在 brook 目录执行以下命令。构建使用 Node 22.2+ 的 zlib.crc32、zip、unzip 和 minitool-zip-builder。可通过 MINITOOL_SKILL 指定技能路径。测试另需 Playwright 和对应的 Chromium。

```sh
./build.sh
node tools/test.cjs
node tools/bench.cjs
```

- 网页部署时可直接提供 web 目录的静态文件。双击场景请用独立版 brook.html，它把同一套资源内嵌，避免 file 协议下的本地纹理限制。小工具上传 brook.zip，使用外置脚本和相对路径。
- 换图时先准备方形干河床，替换 [bed.jpg](../web/bed.jpg)，将新画面映射到 1254 × 1254 坐标。更新 outlines 第一项河岸多边形、后续的石头多边形，以及 stations 各行的纵坐标、河心横坐标和半宽。同步调整 maps.cjs 中迎水面判断和深度范围，再重新构建。
- 只生成网页可运行 node tools/maps.cjs 和 node tools/standalone.cjs。没有使用游戏引擎、Worker、离屏画布或 WebAssembly。若引入这些能力，要重新审核 build.sh 中的高消耗标记。
- [小红书容器能力清单](https://miniapp-sandbox.xiaohongshu.com/minitool/doc) 的第 2、3.11、5 和 7.6 节用于核对资源、窗口安全区和渲染限制。

## 验证记录

Playwright Chromium 通过请求拦截加载 web 中的实际文件，也通过 file 协议加载独立版。检查 820×820、390×844、320×568、844×390、1440×850 视口，对比同一视角的截图，检查微风和阵风时树冠变化、树干和屋顶采样区静止、无风时水流继续。另验证拖动、双指缩放、滚轮锚点、地图边界、复位、暂停后平移、跨图层保留位置、动画变化、暂停后画面一致、调速、视图切换、隐藏与恢复、丢失和恢复上下文、重复丢失、禁用 WebGL 的简化渲染。无页面异常或控制台错误。静态目录及最终 ZIP 审计均通过。

对照原始场景检查了河岸边缘、踏石遮挡、花草色彩、横竖屏构图、工具栏间距和网格方向。修正了右岸染色、高光成片、横线未转向的问题。在 390×844 的默认取景下可看到四块踏石，更窄的视口可缩小或平移。底栏是为了比较渲染阶段增加的代码控件，可隐藏查看完整画面。

尚需将同一 ZIP 上传创服平台，先用模拟器，再用 Android 和 iOS 真机扫码检查冷启动、各自然效果单独开关与全开、拖动与缩放、复位、切换视图、点水、后台返回、反复进出、低电量模式、温升与帧率。未实测真机性能、兼容性或 Chrome 61 下的 JS 与 CSS。未登录、上传或送审。

## 底图生成记录

使用内置 Image Gen 生成第一版干河床，再以第一版为参考向四周扩图，当前 [底图](../web/bed.jpg) 为 1254 × 1254 的 JPEG。

### 第一版

> Create a production background for a 2D interactive WebGL web app and Xiaohongshu mini-tool, full primary screen concept in its immersive mode, all art no UI. Square 1:1 composition, edge to edge. Original premium hand-painted whimsical cozy Japanese countryside 2D adventure game map. A very broad winding DRY riverbed of muted blue-grey rounded pebbles and pale sandy gravel, completely DRY because water will be rendered procedurally by code later. Bird's eye almost top down, slight isometric angle, NO horizon. The bed enters at the TOP edge near 70% width, bends across the CENTER in a graceful S through a series of exactly FOUR chunky warm gray flat stepping stones in a row crossing the empty channel near center, then curves out at the BOTTOM edge at 30% width. Channel about 32 percent of image width, clearly edged along both banks with small groups of boulders. The four stepping stones are big obviously elevated, evenly separated with gaps. Beautiful bright summery yellow-green meadow banks, butter yellow dirt walking trail leading to and from stepping stones, tiny daisies, vivid orange poppies, patches of clover, rocks, expressive trees, dappled shadows, a short rustic wooden fence and a tiny red-roofed birdhouse beside the path. Trees frame corners. Keep center unobstructed. Delightfully art directed, charming, vivid cel-shaded shapes, fine ink linework, rich gouache textures with glowing sunlight and cool teal shadows. No people. No water at all, no reflections, no bridge, no text, no labels, no UI or borders. Code-native pause, layer controls will be overlaid later near bottom center, landscape and portrait use center crop of this art, keep the stream centered.

### 扩图

> Zoom out and outpaint this square hand-painted 2D game background to a LARGE, more explorable square game map. Keep the entire original square centered and scaled down to about 55% of the width and height. Render at highest resolution, extremely crisp details. The FOUR stepping stones must stay exactly at the middle of the map. The central crossing, birdhouse, big trees, golden path, daisies and flower beds remain. Seamlessly extend all four directions. The empty, wide, winding DRY pale gravel riverbed filled with blue-gray pebbles continues both UPSTREAM all the way through the top edge and DOWNSTREAM all the way through the bottom edge. It is one smooth flowing broad S-shaped continuous channel, no branches, one meander above, one below the crossing. Maintain clearly defined edges with rocks. Absolutely NO WATER in the channel as we add it later in shader, no grass or bushes covering the riverbed, no bridge or obstruction in the river other than the original FOUR stepping stones. Same near-top-down orthographic birds-eye view throughout, no horizon, no sky. New areas to discover on the banks: cozy red tile roof country cottage with chimney and a garden and laundry hanging outside in upper left, apple orchard and a picnic blanket in upper right, winding dirt footpaths, rustic fences and a parked bicycle, sunflower patch, small wooden cart and haystacks below. Lush deciduous tree canopy framing the outer corners with lively shadows. Rich colorful vivid sunlit green and gold with cool deep green shadows. Match exactly this hand-painted cozy Japanese rural game art with fine outlines and gorgeous detailed gouache brushwork. Full bleed. No UI or text or people.
