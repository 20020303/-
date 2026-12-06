/** Visible controls, keyboard shortcuts and accessible help. */
import { STATE } from './config.js';
import { handleImageUpload } from './photos.js';
import { saveImage } from './capture.js';
import { isDemoMode } from './demo.js';
import { setMode } from './modes.js';
import { resetCamera } from './scene.js';

let statusEl;
let debugEl;
let onboardingEl;
let previousFocus;
const LABELS = { TREE: '聚成圣诞树', SCATTER: '散成星云', FOCUS: '看看照片' };

export function initUI() {
    statusEl = document.getElementById('status-info');
    debugEl = document.getElementById('debug-info');
    onboardingEl = document.getElementById('onboarding');
    for (const id of ['file-input', 'folder-input']) {
        document.getElementById(id).addEventListener('change', handleImageUpload);
    }
    document.getElementById('save-btn').addEventListener('click', onSave);
    document.getElementById('camera-btn').addEventListener('click', onToggleGestures);
    document.getElementById('help-btn').addEventListener('click', () => toggleOnboarding(true));
    document.getElementById('onboarding-close').addEventListener('click', () => toggleOnboarding(false));
    document.getElementById('reset-btn').addEventListener('click', () => {
        resetCamera();
        setStatus('视角已重置');
    });
    for (const [id, mode] of [['tree', 'TREE'], ['scatter', 'SCATTER'], ['focus', 'FOCUS']]) {
        document.getElementById(id + '-btn').addEventListener('click', () => {
            if (!setMode(mode)) setStatus('照片正在加载，请稍后再试');
        });
    }
    window.addEventListener('tree:modechange', ({ detail }) => {
        for (const [id, mode] of [['tree', 'TREE'], ['scatter', 'SCATTER'], ['focus', 'FOCUS']]) {
            document.getElementById(id + '-btn').setAttribute('aria-pressed', String(detail === mode));
        }
        setStatus(LABELS[detail]);
    });
    window.addEventListener('tree:gestureschange', ({ detail }) => {
        const button = document.getElementById('camera-btn');
        button.disabled = false;
        button.textContent = detail ? '关闭手势' : '启用手势';
        button.setAttribute('aria-pressed', String(detail));
    });
    window.addEventListener('keydown', onKeyDown);
}

function toggleOnboarding(show) {
    if (show === !onboardingEl.hidden) return;
    if (show) previousFocus = document.activeElement;
    onboardingEl.hidden = !show;
    document.getElementById('ui-layer').inert = show;
    document.getElementById('canvas-container').inert = show;
    if (show) document.getElementById('onboarding-close').focus();
    else previousFocus?.focus();
}

async function onToggleGestures(event) {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = '正在加载…';
    setStatus('正在准备手势识别…');
    try {
        const gestures = await import('./gestures.js');
        if (gestures.gesturesEnabled()) {
            gestures.stopGestures();
            setStatus('摄像头已关闭 · 仍可拖动和点击场景按钮');
        } else if (!(await gestures.initGestures())) {
            button.textContent = '重试手势';
        }
    } catch (error) {
        console.warn('[tree] 手势模块加载失败', error);
        setStatus('手势服务暂不可用 · 仍可拖动和点击场景按钮');
        button.textContent = '重试手势';
    } finally {
        button.disabled = false;
    }
}

async function onSave(event) {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = '正在保存…';
    try {
        const ok = await saveImage();
        setStatus(ok ? '画面已导出，请在下载或分享窗口中保存' : '保存未完成，请再试一次');
    } catch (error) {
        console.warn('[tree] 保存失败', error);
        setStatus('保存失败，请稍后重试');
    } finally {
        button.textContent = '保存画面';
        button.disabled = false;
    }
}

function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    if (!onboardingEl.hidden) {
        if (event.key === 'Escape') toggleOnboarding(false);
        if (event.key === 'Tab') {
            event.preventDefault();
            document.getElementById('onboarding-close').focus();
        }
        return;
    }
    if (isDemoMode()) return;
    switch (event.key.toLowerCase()) {
        case 'h': document.body.classList.toggle('ui-hidden-all'); break;
        case 'd': document.body.classList.toggle('debug-visible'); break;
        case 't': setMode('TREE'); break;
        case 's': setMode('SCATTER'); break;
        case 'f': setMode('FOCUS'); break;
        case 'r': resetCamera(); break;
    }
}

export function setStatus(text) {
    if (statusEl && statusEl.textContent !== text) statusEl.textContent = text;
}
export function setDebug(text) {
    if (debugEl) debugEl.textContent = text;
}
export function hideLoader() {
    document.documentElement.dataset.appReady = 'true';
    const loader = document.getElementById('loader');
    if (!loader) return;
    loader.style.opacity = '0';
    loader.style.pointerEvents = 'none';
    setTimeout(() => loader.remove(), 800);
}
