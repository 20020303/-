/** Optional camera tracking with explicit resource cleanup and CPU fallback. */
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { CONFIG, STATE } from './config.js';
import { setMode } from './modes.js';
import { setStatus, setDebug } from './ui.js';
import { isDemoMode } from './demo.js';

const WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm';
const MODEL_PATH = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const MODE_LABEL = { TREE: '握拳 · 聚成树', SCATTER: '张开 · 星云', FOCUS: '捏合 · 看照片' };
const ERROR_LIMIT = 30;
let handLandmarker = null;
let video = null;
let stream = null;
let frame = 0;
let lastVideoTime = -1;
let lastPrediction = 0;
let consecutiveErrors = 0;
let enabled = false;
let generation = 0;
let starting = false;
export function gesturesEnabled() { return enabled; }

export async function initGestures() {
    if (enabled) return true;
    if (starting) return false;
    if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('摄像头不可用，请使用 HTTPS 或 localhost；仍可点击场景按钮');
        return false;
    }
    starting = true;
    const token = ++generation;
    video = document.getElementById('webcam');
    try {
        const acquired = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
        });
        if (token !== generation) { acquired.getTracks().forEach(t => t.stop()); return false; }
        stream = acquired;
        video.srcObject = stream;
        await video.play();
        setStatus('正在加载手势模型，首次开启需要一点时间…');
        const loadModel = async () => {
            const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
            try {
                return await HandLandmarker.createFromOptions(vision, {
                    baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1,
                });
            } catch {
                return await HandLandmarker.createFromOptions(vision, {
                    baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 1,
                });
            }
        };
        let timer;
        const pending = loadModel().then(model => {
            if (token !== generation) { model.close(); throw new Error('手势加载已取消'); }
            return model;
        });
        try {
            handLandmarker = await Promise.race([pending, new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error('手势模型加载超时')), 60000);
            })]);
        } finally { clearTimeout(timer); }
        if (token !== generation) { handLandmarker?.close(); handLandmarker = null; return false; }
        enabled = true;
        document.getElementById('webcam-wrapper').style.display = 'block';
        lastVideoTime = -1;
        consecutiveErrors = 0;
        stream.getVideoTracks()[0].addEventListener('ended', () => {
            stopGestures(); setStatus('摄像头已断开，可重新启用手势');
        }, { once: true });
        window.dispatchEvent(new CustomEvent('tree:gestureschange', { detail: true }));
        frame = requestAnimationFrame(predictWebcam);
        setStatus('摄像头已开启：握拳聚合、张掌散开、捏合看照片');
        return true;
    } catch (error) {
        stopGestures();
        console.warn('[tree] 手势开启失败', error);
        setStatus(error.name === 'NotAllowedError'
            ? '摄像头权限未开启 · 仍可拖动和点击场景按钮'
            : '摄像头或手势模型不可用 · 仍可拖动和点击场景按钮');
        return false;
    } finally { starting = false; }
}

export function stopGestures() {
    ++generation;
    enabled = false;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    video?.pause();
    if (video) video.srcObject = null;
    handLandmarker?.close();
    handLandmarker = null;
    STATE.hand.detected = false;
    document.getElementById('webcam-wrapper').style.display = 'none';
    window.dispatchEvent(new CustomEvent('tree:gestureschange', { detail: false }));
}
window.addEventListener('pagehide', stopGestures);

function predictWebcam(now) {
    if (!enabled) return;
    frame = requestAnimationFrame(predictWebcam);
    if (document.hidden || isDemoMode() || !handLandmarker || video.readyState < 2 ||
        video.currentTime === lastVideoTime || now - lastPrediction < 50) return;
    lastVideoTime = video.currentTime;
    lastPrediction = now;
    try {
        processGestures(handLandmarker.detectForVideo(video, now));
        consecutiveErrors = 0;
    } catch (error) {
        STATE.hand.detected = false;
        if (++consecutiveErrors >= ERROR_LIMIT) {
            console.warn('[tree] 手势识别异常', error);
            stopGestures();
            setStatus('手势识别异常，摄像头已关闭；可重试或点击场景按钮');
        }
    }
}

function processGestures(result) {
    if (!result.landmarks?.length) {
        STATE.hand.detected = false;
        setStatus('未检测到手');
        setDebug('—');
        return;
    }

    const lm = result.landmarks[0];
    const wrist = lm[0];
    const middleMCP = lm[9];   // 中指指根

    // 以「手腕→中指指根」为基准长度，抵消远近带来的尺度差异。
    // 这道门槛必须在写 STATE.hand 之前：手太小说明人离得很远或识别不稳，
    // 此时的坐标抖得厉害，一旦写进去就会直接甩动 SCATTER 模式下的视角。
    const handSize = Math.hypot(middleMCP.x - wrist.x, middleMCP.y - wrist.y);
    if (handSize < CONFIG.gestures.minHandSize) {
        STATE.hand.detected = false;
        return;
    }

    STATE.hand.detected = true;

    // 取负号做镜像：预览画面用 CSS scaleX(-1) 翻转过（照镜子的直觉），
    // 而 MediaPipe 给的是未翻转的原始坐标。不翻的话，用户看着预览里手往右移，
    // 树却往反方向转 —— 画面和操作对不上。
    STATE.hand.x = -(middleMCP.x - 0.5) * 2;
    STATE.hand.y = (middleMCP.y - 0.5) * 2;

    const tips = [lm[8], lm[12], lm[16], lm[20]];
    const avgTipDist =
        tips.reduce((sum, t) => sum + Math.hypot(t.x - wrist.x, t.y - wrist.y), 0) / tips.length;

    const extensionRatio = avgTipDist / handSize;
    const pinchRatio = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y) / handSize;

    setDebug(
        `size ${handSize.toFixed(3)} · ext ${extensionRatio.toFixed(2)} · pinch ${pinchRatio.toFixed(2)}`
    );

    const g = CONFIG.gestures;

    // 先判握拳：否则大拇指贴近食指时会被误判成「捏合」
    if (extensionRatio < g.fistExtensionRatio) {
        if (STATE.mode !== 'TREE') setMode('TREE');
    } else if (pinchRatio < g.pinchRatio) {
        if (STATE.mode !== 'FOCUS') {
            setMode('FOCUS');
        }
    } else if (extensionRatio > g.openExtensionRatio) {
        if (STATE.mode !== 'SCATTER') setMode('SCATTER');
    }

    setStatus(MODE_LABEL[STATE.mode] ?? STATE.mode);
}
