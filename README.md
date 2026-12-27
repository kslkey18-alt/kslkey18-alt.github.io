# 作品主页

https://kslkey18-alt.github.io/

一张卡片是一个项目，点开就进项目自己的网页。

| 卡片 | 画面 |
|---|---|
| [指尖黑洞](https://github.com/kslkey18-alt/fingertip-black-hole) | 项目里同一套追光代码，现场计算 |
| [立木](https://github.com/kslkey18-alt/limu-pagoda) | 零件从四周飞来，把木塔搭起来 |
| [元素周期表](https://github.com/kslkey18-alt/periodic-table-3d) | 标本从墙上一件件跳出来 |
| [湖边山谷](https://github.com/kslkey18-alt/lake-valley) | 12 处地方轮着放，树冠和屋顶伸出卡片 |
| [敲背解题](https://github.com/kslkey18-alt/backtap-solver) | 双击侧键出答案的演示 |
| [声澜](https://github.com/kslkey18-alt/timbre) | 声波汇成一颗玻璃球，点进页面可以切换八种音色的视觉演示 |

背景是真实的星图：点一下，附近的星座会亮起来并写出名字；按住不放，整片天空聚到这个星座上，跟着它一昼夜的轨迹转。

## 改

没有构建步骤，直接改 `index.html`、`home.css` 和 `js/`：

- `js/sky.js`：星图。
- `js/home.js`：卡片的厚度和倾斜、六张卡片各自的画面、点开和返回的动画。
- `js/timbre.js`：与声澜开场页共用玻璃球和流动丝带的绘制代码，不读取音频。
- `js/data.js`：星表、标本墙的格子位置、木塔的线稿、湖边山谷的拍摄位置和线稿。
- `js/hole.js`：由《指尖黑洞》的源码生成。
- `js/walk.js`：和《湖边山谷》开场页用的是同一份。底片在 `img/valley/`，`p` 竖 `l` 横。

手机变慢时会自动降低画面精度。系统设置了减少动画时，每张卡片只显示一张静止的画面。

## 数据和授权

星表、星座连线来自 [d3-celestial](https://github.com/ofrohn/d3-celestial)，BSD-3-Clause，全文见 `LICENSE-d3-celestial.txt`。
