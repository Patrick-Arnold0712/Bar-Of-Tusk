# Bar of Tusk · VESPER

一款在浏览器中运行的 3D 调酒模拟器。使用 Three.js、Rapier 和 Web Audio，支持自由调配、经典配方、收藏复调及电影式出杯展示。

## [▶ 在线试玩 Bar of Tusk](https://patrick-arnold0712.github.io/Bar-Of-Tusk/)

[固定桌面版](https://patrick-arnold0712.github.io/Bar-Of-Tusk/studio/) · [固定手机横屏版](https://patrick-arnold0712.github.io/Bar-Of-Tusk/studio/mobile/)

主页按设备分流，固定入口不会自动切换。无需安装，支持电脑鼠标和手机横屏触控。首次加载需要下载 3D 场景，点击页面后启用声音。

### 手机横屏

关闭系统竖屏锁定，横放手机。浏览器支持时可点击「横屏全屏游玩」。

- 轻触酒柜、抽屉和物件，单指拖动使用；酒瓶提到杯口后向下拖动倾倒，松手停止。
- 长按约 0.4 秒后拖动可摆放；长按原料后原地松手可带回酒柜。长按挂回冰铲。
- 双指开合缩放、平移查看细节，点「还原视野」复位。轻触唱片机可打开唱片库。

## 本地运行

下载并解压整个仓库，使用桌面版 Edge 或 Chrome 打开 `studio/index.html`。建议开启硬件加速。保留 `studio/assets/records/`，唱片机按需加载其中的 8 首音乐。

- 转身打开酒柜，取杯、原料和工具。先拿冰桶，再用冰铲取冰。
- 左键使用物件，右键拖动调整摆放。拿起酒瓶移至杯沿，向下拖动倾倒。
- 左侧酒单用于命名、收藏和选配方；右侧唱片机可切歌、调音量及导入本地音乐。
- 按铃出杯。单击进入自由查看，再按铃清台。个人收藏和导入的唱片保存在当前浏览器中。

## 开发

安装 Node.js 后，在项目根目录执行：

```sh
cd studio
npm ci
npm run build         # 桌面版：studio.js
npm run build:mobile  # 手机横屏版：mobile/studio.js
```

入口为 `main.js`，构建输出为 `studio.js`。运行 `node crystal-physics.mjs` 检查杯型物理；安装 Edge 后可运行 `node console-test.cjs` 检查控制台及酒单预览。

## 资源

模型及来源说明见 [玻璃器皿](studio/crystal-models/README.txt)、[环境](studio/assets/SOURCES.txt)、[音效](studio/assets/audio/credits.txt)。Three.js 与 Rapier 的许可证随项目保留。内置唱片不适用上述第三方素材许可，公开收录不代表授权另行分发。
