/**
 * 把当前画面导出成一张可以直接发出去的图片。
 *
 * 用户把自己的照片挂上树之后，最自然的下一步就是截图分享 —— 与其让他们
 * 用系统截图拍到一堆按钮，不如直接给一张干净的、带标题的成品图。
 */
import { composer, renderer } from './scene.js';

import { timestamp } from './filename.js';
import { TITLE, BLESSING } from './personalization.js';

/**
 * @returns {Promise<boolean>} 是否成功触发保存
 */
export async function saveImage() {
    // Reserve the iOS preview while the click still has user activation.
    const preview = isIOS() ? window.open('', '_blank') : null;
    const gl = renderer.domElement;

    // WebGL 默认会在合成后清空绘制缓冲，所以必须在同一个任务里先重绘再取像素
    composer.render();

    const canvas = document.createElement('canvas');
    canvas.width = gl.width;
    canvas.height = gl.height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#050d1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(gl, 0, 0);
    drawTitle(ctx, canvas.width, canvas.height);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) { preview?.close(); return false; }

    const url = URL.createObjectURL(blob);
    const filename = 'christmas-tree_' + timestamp() + '.png';

    // 不能用 `'download' in link` 做特性检测 —— 这个属性在所有浏览器上都存在，
    // 包括那些会直接忽略它的 iOS Safari，所以分支永远走不到 else。
    // 只能认平台：iOS 上直接开新标签，让用户长按保存。
    if (preview) preview.location.replace(url);
    const opened = preview || clickDownload(url, filename);

    // 给浏览器一点时间读完 blob 再释放
    setTimeout(() => URL.revokeObjectURL(url), 10000);

    // 弹窗被拦截时如实返回 false，不然界面会显示「已保存」但其实什么也没发生
    return Boolean(opened);
}

function clickDownload(url, filename) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    return true;
}

function isIOS() {
    // iPadOS 13 起 userAgent 伪装成 Mac，得靠触摸点数量再确认一次
    const ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function drawTitle(ctx, width, height) {
    const fontSize = Math.max(14, Math.min(width / 30, height / 42, 24));
    const titleSize = Math.min(width / 14, height / 18, 52);
    const maxWidth = Math.min(width * 0.86, 1000);
    const top = Math.max(height * 0.055, titleSize * 1.5);
    ctx.font = '400 ' + fontSize + 'px "Songti SC", "SimSun", serif';
    const lines = [];
    let line = '';
    for (const character of BLESSING) {
        if (line && ctx.measureText(line + character).width > maxWidth) {
            lines.push(line);
            line = '';
        }
        line += character;
    }
    if (line) lines.push(line);
    const lineHeight = fontSize * 1.85;
    const end = top + titleSize + lines.length * lineHeight + fontSize;
    const shade = ctx.createLinearGradient(0, 0, 0, end + lineHeight);
    shade.addColorStop(0, 'rgba(24,9,23,.68)');
    shade.addColorStop(0.85, 'rgba(24,9,23,.42)');
    shade.addColorStop(1, 'rgba(24,9,23,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, end + lineHeight);
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(24,9,23,.8)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffd1e8';
    ctx.font = '400 ' + titleSize + 'px "Songti SC", "SimSun", serif';
    ctx.fillText(TITLE, width / 2, top);
    ctx.font = '400 ' + fontSize + 'px "Songti SC", "SimSun", serif';
    ctx.fillStyle = '#ffe8f4';
    lines.forEach((text, index) => ctx.fillText(text, width / 2, top + titleSize + index * lineHeight));
    ctx.shadowBlur = 0;
}
