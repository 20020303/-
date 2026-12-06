# 给小雷同学的圣诞树 🎄

祝小雷同学，永远带着清甜的朝气。可以追风，可以任性，可以保有小小的浪漫，不被烦恼困住。愿时光温柔待你，眉眼始终清亮，一路遇见温柔与惊喜，岁岁鲜活，越来越美丽动人。

[在线打开](https://20020303.github.io/-/) · [English](README.en.md)

一棵可以放照片、听音乐、用触摸或摄像头手势控制的 3D 圣诞树。使用第一张照片作背景，其余 13 张照片挂在粉色圣诞树上，配有专属祝福与背景音乐。

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖动 / 单指拖动 | 旋转视角 |
| 滚轮 / 双指缩放 | 调整远近 |
| 聚成树 / T | 聚合成圣诞树 |
| 散成星云 / S | 散开粒子 |
| 看看照片 / F | 随机放大一张照片，再点可以换一张 |
| 重置视角 / R | 恢复初始视角 |
| H / D | 隐藏界面 / 显示手势调试数值 |
| 保存画面 | 导出带祝福语的 PNG，文件名含本地生成日期时间 |
| 玩法说明 / Esc | 打开 / 关闭帮助 |

点击「启用手势」并允许摄像头后：握拳聚成树、张掌散开、捏合看照片。点击「关闭手势」释放摄像头。权限被拒绝、模型加载失败或没有摄像头时，场景按钮和触屏仍可使用。

音乐会尝试自动播放；浏览器拦截时，首次点击画面或「开启音乐」启动，也可手动暂停。

## 本地运行

需要 Node.js 22 或更新版本。快速预览源码不需要安装依赖：

~~~sh
node scripts/serve.mjs
~~~

打开 http://127.0.0.1:8000 。源码预览使用固定版本的 CDN；完整发布包会把运行依赖和模型放到本地。

标准开发、检查和构建：

~~~sh
npm ci
npm run dev
npm run check
npm test
npm run build
npm run preview
~~~

构建生成 dist/，可以部署到任意静态托管或子目录。构建首次从官方地址下载并校验手势模型，之后复用 node_modules/.cache/ 缓存。发布包包含 Three.js、MediaPipe、WASM、手势模型、照片和音乐，日常运行不需要外部 CDN；浏览器访问 HTTPS 或 localhost 才能开启摄像头。

指定端口、局域网或模拟 GitHub Pages 子路径：

~~~sh
node scripts/serve.mjs --port 8000 --host 0.0.0.0
node scripts/serve.mjs --root dist --port 8000 --base /-/
~~~

局域网普通 HTTP 预览仍支持拖动和场景按钮，摄像头请使用 HTTPS。

## 自动测试

~~~sh
npm run check
npm test
npx playwright install chromium
npm run build
npm run test:e2e
~~~

已安装 Chrome 时，也可设置环境变量 PLAYWRIGHT_CHANNEL=chrome 后运行浏览器测试。测试覆盖子目录资源、照片重复上传、视角变化后的照片聚焦、PNG 导出、音乐暂停、手机横竖屏、帮助键盘操作、摄像头拒绝与资源释放、依赖加载失败及旧入口跳转。摄像头测试使用合成视频流；真实手势效果仍受设备、光线和浏览器影响。

## 更换照片与背景

- 树上默认照片：放在 images/，并在 images/manifest.json 中按文件名列出；最多 120 张。
- 背景：替换 images/background.jpg。
- 音乐：替换 assets/background-music.mp3。
- 临时添加照片：点击「添加照片」或「选照片文件夹」，仅在本机处理，刷新后恢复默认照片。
- 修改颜色、粒子数量、手势阈值：编辑 js/config.js。
- 画质参数：?quality=high、?quality=medium、?quality=low；自动演示：?demo=1。

默认照片和音乐属于此公开定制演示，克隆仓库即可读取。新加的照片默认由 .gitignore 排除；要发布自己的照片，需要明确将对应文件加入版本控制。

## 部署与目录

GitHub Actions 在 main 更新后执行检查、测试和构建，再将 dist/ 发布到 GitHub Pages。首次部署前，进入仓库 Settings → Pages → Build and deployment，将 Source 设为 GitHub Actions。此设置只需进行一次；工作流发布验证后的 dist/，不修改仓库设置。

~~~text
index.html                主入口
js/                       场景、手势、照片、音乐与界面模块
css/                      响应式样式
images/                   默认照片、背景与清单
assets/                   音乐、分享图与图标
scripts/                  预览服务器、完整性检查与构建
tests/                   服务与浏览器测试
.github/workflows/        检查和 Pages 部署
dist/                    构建产物（自动生成，不提交）
~~~

旧的 xiaofanbao-christmas-tree-background-music/ 链接跳转到主入口并保留查询参数。仓库历史上传留下的根目录照片副本和旧子目录源文件保留为原始备份，构建只使用上述主目录，避免重复发布。

Cloudflare Quick Tunnel 地址是临时预览地址；长期分享请使用上方 GitHub Pages 地址。

## 来源与许可

基于 [Timo8848/gesture-Christmas_tree-3d_with_photo](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo) 定制。原项目 MIT 许可保留在 LICENSE；第三方组件说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。个人照片与音乐请按其实际授权使用。
