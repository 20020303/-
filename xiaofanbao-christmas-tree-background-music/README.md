# 给小饭包的圣诞树 🎄

基于 [Timo8848/gesture-Christmas_tree-3d_with_photo](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo) 定制的纯前端 3D 互动圣诞树。

## 定制内容
- 第 1、2、3、4、6 张照片挂在树上；第 5 张照片作为冬夜背景。
- 祝福语：**希望小饭包早日康复天天开心**。
- 首次打开直接进入场景；触屏拖动旋转、双指缩放；摄像头手势需主动点击「启用手势」。
- 已压缩照片，适合手机浏览器加载。

## 本地运行
需 Node.js 18 或更新版本，无需 npm 安装依赖：

```bash
node scripts/serve.mjs
```

默认打开 http://localhost:8000。手机与电脑同一 Wi-Fi 时，可用电脑局域网 IP 加端口测试。摄像头手势只在 HTTPS 或 localhost 并经浏览器授权后可用；触屏交互无需摄像头。

## 免费发布
静态页面，无需 Netlify Pro、服务端或构建依赖。GitHub Pages 免费发布流程：将仓库设为公开，在 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**；之后推送到 main 会自动发布。首次启用 Pages 需要完成该设置。页面预期地址：

https://20020303.github.io/xiaofanbao-christmas-tree/

> 为了生成可分享网址，照片会作为网页资源公开发布，任何拿到网址的人都可能看到。

## 来源与许可
上游项目采用 MIT License，见 [LICENSE](LICENSE)。Three.js 与 MediaPipe 使用固定版本 CDN；手势模块延迟加载，避免阻塞主场景显示。
