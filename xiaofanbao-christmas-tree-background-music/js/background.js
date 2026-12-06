import * as THREE from 'three';
import { setPhotoBackground } from './scene.js';
import { fetchImageObjectUrl } from './assets.js';

/** Load the personalized winter portrait behind the transparent 3D canvas. */
export async function loadPhotoBackground() {
    let objectUrl;
    let texture;
    try {
        objectUrl = await fetchImageObjectUrl('./images/background.jpg');
        texture = await new Promise((resolve, reject) => {
            new THREE.TextureLoader().load(objectUrl, resolve, undefined, reject);
        });
        texture.colorSpace = THREE.SRGBColorSpace;
        setPhotoBackground(texture);
    } catch (error) {
        texture?.dispose();
        console.warn('[tree] 背景照片加载失败，已使用默认背景。', error);
    } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
}
