import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { TITLE, BLESSING } from '../../js/personalization.js';

async function open(page) {
    await page.goto('./?quality=low');
    await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
    await expect.poll(() => page.evaluate(async () => (await import(new URL('js/photos.js', document.baseURI).href)).photoCount())).toBe(13);
}

test('self-hosted scene and personalized assets load without external requests', async ({ page }) => {
    const errors = [];
    const badResponses = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) badResponses.push(response.url()); });
    await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    await open(page);
    await expect(page.locator('canvas')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(TITLE);
    await expect(page.locator('.blessing')).toHaveText(BLESSING);
    expect(await page.evaluate(async () => {
        const { mainGroup } = await import(new URL('js/scene.js', document.baseURI).href);
        return mainGroup.children.filter(child => child.isInstancedMesh).map(child => child.material.color.getHexString());
    })).toEqual(expect.arrayContaining(['ff8fcb', 'f7b9d8', 'e94e9f']));
    await expect(page.locator('#status-info')).toBeVisible();
    await expect(page.locator('#webcam-wrapper')).toBeHidden();
    expect(await page.evaluate(() => document.getElementById('webcam').srcObject)).toBeNull();
    expect(errors).toEqual([]);
    expect(badResponses).toEqual([]);
});

test('buttons switch modes and focus stays in front of an orbited camera', async ({ page }) => {
    await open(page);
    await page.click('#scatter-btn');
    await expect(page.locator('#scatter-btn')).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(async () => {
        const { camera, controls } = await import(new URL('js/scene.js', document.baseURI).href);
        camera.position.set(34, 15, -23); controls.update();
    });
    await page.click('#focus-btn');
    await expect(page.locator('#focus-btn')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(async () => {
        const { STATE } = await import(new URL('js/config.js', document.baseURI).href);
        const { camera } = await import(new URL('js/scene.js', document.baseURI).href);
        const THREE = await import('three');
        const projected = STATE.focusTarget.getWorldPosition(new THREE.Vector3()).project(camera);
        return Math.hypot(projected.x, projected.y);
    })).toBeLessThan(0.04);
    await page.click('#reset-btn');
    await page.keyboard.press('t');
    await expect(page.locator('#tree-btn')).toHaveAttribute('aria-pressed', 'true');
});

test('the same photo can be uploaded twice', async ({ page }) => {
    await open(page);
    const photo = fileURLToPath(new URL('../../images/photo-01.jpg', import.meta.url));
    for (let count = 14; count <= 15; count++) {
        await page.locator('#file-input').setInputFiles(photo);
        await expect.poll(() => page.evaluate(async () => (await import(new URL('js/photos.js', document.baseURI).href)).photoCount())).toBe(count);
    }
    await expect(page.locator('#status-info')).toContainText('已添加 1 张');
});

test('saving produces a PNG with a local timestamp', async ({ page }, testInfo) => {
    await open(page);
    const pending = page.waitForEvent('download');
    await page.click('#save-btn');
    const download = await pending;
    expect(download.suggestedFilename()).toMatch(/^christmas-tree_\d{8}_\d{6}\.png$/);
    const file = testInfo.outputPath(download.suggestedFilename());
    await download.saveAs(file);
    const data = await fs.readFile(file);
    expect(data.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(data.length).toBeGreaterThan(10000);
});

test('help traps focus, Escape restores it, and H hides controls', async ({ page }) => {
    await open(page);
    await page.click('#help-btn');
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('#onboarding-close')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#onboarding-close')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.locator('#help-btn')).toBeFocused();
    await page.keyboard.press('h');
    await expect(page.locator('#ui-layer')).toBeHidden();
    await page.keyboard.press('h');
    await expect(page.locator('#ui-layer')).toBeVisible();
});

test('music can be paused and resumed explicitly', async ({ page }) => {
    await open(page);
    await page.click('#tree-btn');
    await expect(page.locator('#music-btn')).toHaveAttribute('aria-pressed', 'true');
    await page.click('#music-btn');
    await expect(page.locator('#music-btn')).toHaveAttribute('aria-pressed', 'false');
    await page.click('#tree-btn');
    await expect(page.locator('#music-btn')).toHaveAttribute('aria-pressed', 'false');
    await page.click('#music-btn');
    await expect(page.locator('#music-btn')).toHaveAttribute('aria-pressed', 'true');
});

test('portrait and landscape phone controls remain inside the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    for (const size of [{ width: 390, height: 844 }, { width: 320, height: 568 }, { width: 844, height: 390 }]) {
        await page.setViewportSize(size);
        for (const id of ['tree-btn', 'scatter-btn', 'focus-btn', 'camera-btn', 'save-btn', 'help-btn', 'reset-btn', 'music-btn']) {
            const box = await page.locator('#' + id).boundingBox();
            expect(box.x).toBeGreaterThanOrEqual(0);
            expect(box.y).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width).toBeLessThanOrEqual(size.width);
            expect(box.y + box.height).toBeLessThanOrEqual(size.height);
        }
        const greeting = await page.locator('.blessing').boundingBox();
        const controls = await page.locator('.controls-wrapper').boundingBox();
        expect(greeting.x).toBeGreaterThanOrEqual(0);
        expect(greeting.x + greeting.width).toBeLessThanOrEqual(size.width);
        expect(greeting.y + greeting.height).toBeLessThanOrEqual(size.height);
        expect(greeting.y + greeting.height <= controls.y || greeting.x + greeting.width <= controls.x).toBe(true);
        expect(await page.locator('.blessing').evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
        await page.click('#scatter-btn');
        await expect(page.locator('#scatter-btn')).toHaveAttribute('aria-pressed', 'true');
    }
});

test('camera permission denial leaves the scene usable and status visible', async ({ page }) => {
    await page.addInitScript(() => {
        navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied for test', 'NotAllowedError'); };
    });
    await open(page);
    await page.click('#camera-btn');
    await expect(page.locator('#status-info')).toContainText('摄像头权限未开启');
    await expect(page.locator('#status-info')).toBeVisible();
    await page.click('#scatter-btn');
    await expect(page.locator('#scatter-btn')).toHaveAttribute('aria-pressed', 'true');
});

test('real MediaPipe starts with a synthetic camera, then releases its tracks', async ({ page }) => {
    test.setTimeout(90000);
    await open(page);
    await page.click('#camera-btn');
    await expect(page.locator('#camera-btn')).toHaveText('关闭手势', { timeout: 65000 });
    await page.evaluate(() => { window.testTracks = document.getElementById('webcam').srcObject.getTracks(); });
    await page.click('#camera-btn');
    await expect(page.locator('#camera-btn')).toHaveText('启用手势');
    expect(await page.evaluate(() => window.testTracks.every(track => track.readyState === 'ended'))).toBe(true);
    expect(await page.evaluate(() => document.getElementById('webcam').srcObject)).toBeNull();
    await expect(page.locator('#webcam-wrapper')).toBeHidden();
});

test('failed dependency import shows an actionable reload button', async ({ page }) => {
    await page.route('**/vendor/three/three.module.js', route => route.abort());
    await page.goto('./');
    await expect(page.locator('#loader')).toContainText('场景加载失败');
    await expect(page.getByRole('button', { name: '重新加载' })).toBeVisible();
});

test('legacy URL preserves query parameters while opening the main page', async ({ page }) => {
    await page.goto('./xiaofanbao-christmas-tree-background-music/?quality=low#hello');
    await expect(page).toHaveURL(/\/-\/\?quality=low#hello$/);
    await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
});
