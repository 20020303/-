/** Autoplay when allowed; always leave pause and explicit retry available. */
export function initBackgroundMusic() {
    const audio = document.getElementById('background-music');
    const button = document.getElementById('music-btn');
    if (!audio || !button) return;
    audio.volume = 0.42;
    let manuallyPaused = false;
    let pending = false;
    const events = ['pointerup', 'touchend', 'click', 'keydown'];
    function reflect() {
        button.textContent = audio.paused ? '开启音乐' : '暂停音乐';
        button.setAttribute('aria-pressed', String(!audio.paused));
        if (!audio.paused) events.forEach(name => document.removeEventListener(name, unlock, true));
    }
    function play() {
        if (pending) return;
        pending = true;
        Promise.resolve(audio.play()).catch(error => {
            if (error.name !== 'NotAllowedError') console.warn('[tree] 音乐暂不可用', error);
        }).finally(() => { pending = false; reflect(); });
    }
    function unlock(event) {
        if (event.target?.closest?.('#music-btn') || manuallyPaused) return;
        play();
    }
    button.addEventListener('click', () => {
        if (audio.paused) { manuallyPaused = false; play(); }
        else { manuallyPaused = true; audio.pause(); }
        reflect();
    });
    audio.addEventListener('play', reflect);
    audio.addEventListener('pause', reflect);
    audio.addEventListener('error', () => {
        button.textContent = '音乐加载失败';
        button.disabled = true;
        events.forEach(name => document.removeEventListener(name, unlock, true));
    });
    events.forEach(name => document.addEventListener(name, unlock, true));
    reflect();
    play();
}
