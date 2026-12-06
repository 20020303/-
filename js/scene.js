/**
 * Three.js 场景搭建：渲染器、相机、灯光、环境贴图、Bloom 后期、鼠标轨道控制。
 *
 * 这里导出的 scene / camera / mainGroup 等是 ES Module 的 live binding，
 * 其他模块 import 后拿到的始终是 initScene() 赋值之后的实例。
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { CONFIG, STATE } from './config.js';

export let scene;
export let camera;
export let renderer;
export let composer;
export let controls;
/** 整棵树（装饰物 + 金尘 + 照片）都挂在这个 group 上，方便整体旋转。 */
export let mainGroup;

let photoBackground = null;

export const clock = new THREE.Clock();

export function initScene() {
    const container = document.getElementById('canvas-container');

    scene = new THREE.Scene();
    // 留出透明画布，让用户提供的冬夜照片作为真实背景显示在 WebGL 画布后面。
    scene.background = new THREE.Color(CONFIG.colors.bg);
    scene.fog = new THREE.FogExp2(CONFIG.colors.fog, 0.015);

    camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 2, CONFIG.camera.z);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.render.pixelRatio));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.toneMappingExposure = 2.2;
    container.appendChild(renderer.domElement);

    mainGroup = new THREE.Group();
    scene.add(mainGroup);

    setupEnvironment();
    setupLights();
    setupControls();
    setupPostProcessing();

    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        document.getElementById('status-info').textContent = '图形上下文已丢失，请刷新页面恢复';
    });
}

/** Add the supplied photograph as a camera-facing backdrop behind the 3D scene. */
export function setPhotoBackground(texture) {
    if (photoBackground) {
        camera.remove(photoBackground);
        photoBackground.geometry.dispose();
        photoBackground.material.map?.dispose();
        photoBackground.material.dispose();
    }

    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({
        map: texture,
        depthWrite: false,
        fog: false,
        toneMapped: false,
    });
    photoBackground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    photoBackground.position.set(0, 0, -85);
    photoBackground.renderOrder = -1;
    photoBackground.frustumCulled = false;
    camera.add(photoBackground);
    scene.add(camera);
    updatePhotoBackgroundSize();
}

function updatePhotoBackgroundSize() {
    if (!photoBackground?.material.map?.image) return;
    const distance = 85;
    const height = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const width = height * camera.aspect;
    const image = photoBackground.material.map.image;
    const imageAspect = image.width / image.height;
    let planeWidth;
    let planeHeight;

    if (camera.aspect > imageAspect) {
        planeWidth = width;
        planeHeight = width / imageAspect;
    } else {
        planeHeight = height;
        planeWidth = height * imageAspect;
    }

    photoBackground.geometry.dispose();
    photoBackground.geometry = new THREE.PlaneGeometry(planeWidth, planeHeight);
    photoBackground.position.set(0, 0, -distance);
}

function setupEnvironment() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = new RoomEnvironment();
    scene.environment = pmrem.fromScene(environment, 0.04).texture;
    environment.dispose();
    pmrem.dispose();
}

function setupLights() {
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));

    const innerLight = new THREE.PointLight(0xff69b4, 2, 20);
    innerLight.position.set(0, 5, 0);
    mainGroup.add(innerLight);

    const spotGold = new THREE.SpotLight(0xffa8d5, 1200);
    spotGold.position.set(30, 40, 40);
    spotGold.angle = 0.5;
    spotGold.penumbra = 0.5;
    scene.add(spotGold);

    // 淡紫背光，衬托粉色粒子
    const spotBlue = new THREE.SpotLight(0xca91e6, 800);
    spotBlue.position.set(-30, 20, -30);
    scene.add(spotBlue);

    const fill = new THREE.DirectionalLight(0xffd5e9, 0.8);
    fill.position.set(0, 0, 50);
    scene.add(fill);
}

/**
 * 鼠标 / 触摸控制。
 * 之前的版本 import 了 OrbitControls 却从未实例化，所以没有摄像头时整个项目是不能交互的。
 */
function setupControls() {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = CONFIG.camera.minDistance;
    controls.maxDistance = CONFIG.camera.maxDistance;
    controls.target.set(0, 2, 0);

    // 用户拖拽时暂停树的自转，松手后恢复，避免两种旋转叠加导致晕眩。
    controls.addEventListener('start', () => { STATE.userControllingCamera = true; });
    controls.addEventListener('end', () => { STATE.userControllingCamera = false; });

    controls.update();
}

function setupPostProcessing() {
    // Bloom 在所有档位都保留：这套「香槟金辉光」是项目的整个视觉基调，
    // 关掉之后画面会立刻发灰发平。它的开销主要跟分辨率走，
    // 所以低配档是靠降 pixelRatio 和粒子数来省，而不是砍掉辉光。
    const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        1.5, 0.4, 0.85
    );
    bloomPass.threshold = 0.65;
    bloomPass.strength = 0.5;
    bloomPass.radius = 0.4;

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloomPass);
}

function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    updatePhotoBackgroundSize();
}

export function resetCamera() {
    camera.position.set(0, 2, CONFIG.camera.z);
    controls.target.set(0, 2, 0);
    STATE.rotation.x = 0;
    STATE.rotation.y = 0;
    controls.update();
}
