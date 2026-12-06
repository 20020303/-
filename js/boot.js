/** Keep startup failures actionable even when a dependency cannot be imported. */
const loader = document.getElementById('loader');
function showFailure(message) {
    if (document.documentElement.dataset.appReady === 'true') return;
    loader.querySelector('.spinner')?.setAttribute('hidden', '');
    loader.querySelector('.loader-text').textContent = message;
    if (loader.querySelector('button')) return;
    const retry = document.createElement('button');
    retry.className = 'upload-btn';
    retry.textContent = '重新加载';
    retry.addEventListener('click', () => location.reload());
    loader.appendChild(retry);
}
const timer = setTimeout(() => showFailure('加载较慢，请检查网络，或重新加载'), 30000);
try {
    await import('./main.js');
} catch (error) {
    console.error('[tree] 启动失败', error);
    showFailure('场景加载失败，请检查网络和浏览器的 WebGL 支持');
} finally {
    clearTimeout(timer);
}
