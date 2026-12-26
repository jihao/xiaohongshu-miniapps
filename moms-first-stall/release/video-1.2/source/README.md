# 《我妈去拿货了》七月短片

成片为 28 秒竖屏 MP4，配原创合成器音乐和音效。市场、夜校窗外及教室为内置 image_gen 绘制的剧情插画，提示词见同目录文件。交互片段使用 1.2.0 独立离线副本的画面，仅在副本把开局固定为行情 1211 以复现第一单。点击标记、选项强调、转场和毛利数字为剪辑层。没有修改正式游戏、玩家记录或线上配置。

## 再次渲染

在本目录的副本中准备 Node 24、@napi-rs/canvas 0.1.80、FFmpeg 与 macOS 的原排版字体。GAME 指向 moms-first-stall 绝对路径，OUT 指向包含本目录 source 和 carousel 的输出目录。画面已经保存在 stills，不需要重录。capture.cjs 仅存档本次离线采集过程，依赖原机器的 Playwright 路径和独立副本 demo。

```sh
node film.cjs posters
node film.cjs movie
node score.cjs
ffmpeg -f s16le -ar 48000 -ac 2 -i cue.pcm -af "loudnorm=I=-15.5:LRA=8:TP=-1.5" -ar 48000 score.wav
ffmpeg -i silent.mp4 -i score.wav -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart new.mp4
```
