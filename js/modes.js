import { STATE } from './config.js';
import { particleSystem } from './particle.js';

export function setMode(mode) {
    if (!['TREE', 'SCATTER', 'FOCUS'].includes(mode)) return false;
    const photos = particleSystem.filter((p) => p.type === 'PHOTO');
    if (mode === 'FOCUS' && !photos.length) return false;
    STATE.focusTarget = mode === 'FOCUS'
        ? photos[Math.floor(Math.random() * photos.length)].mesh : null;
    STATE.mode = mode;
    window.dispatchEvent(new CustomEvent('tree:modechange', { detail: mode }));
    return true;
}
