# 给小饭包的圣诞树 🎄

在线打开：https://20020303.github.io/-/

祝福语：**希望小饭包早日康复天天开心**。

## 定制内容

- 用户提供的第 1、2、3、4、6 张照片挂在树上，第 5 张作为背景。
- 加入用户提供的背景音乐并循环播放。页面尝试自动播放；浏览器拦截时，在第一次正常点击或触摸结束后播放，无需单独的音乐按钮。
- 打开即显示动态场景，支持单指拖动旋转和双指缩放。
- 摄像头手势通过「启用手势」开启，需要浏览器授权摄像头。

## 本地运行

需要 Node.js 18 或更新版本，无需安装 npm 依赖。

```bash
node scripts/serve.mjs
```

## 部署

GitHub Pages 从 main 分支的根目录发布。index.html 与 js、css、images、assets 文件夹位于同一层。
之前分享的子目录入口仍然保留，音乐启动修正也已同步。

## 来源与许可

基于 https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo 定制。MIT License，见 LICENSE。
