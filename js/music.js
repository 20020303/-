/**
 * Background music: try audible autoplay on page load. Mobile browsers may block it,
 * so the first ordinary touch/click/key interaction retries playback (no separate
 * music button is required).
 */
const AUDIO_ID = 'background-music';

export function initBackgroundMusic() {
    const audio = document.getElementById(AUDIO_ID);
    if (!(audio instanceof HTMLAudioElement)) return;

    audio.volume = 0.42;

    let started = !audio.paused;
    let pending = false;

    const removeUnlockListeners = () => {
        document.removeEventListener('pointerdown', onFirstInteraction, true);
        document.removeEventListener('pointerup', onFirstInteraction, true);
        document.removeEventListener('touchend', onFirstInteraction, true);
        document.removeEventListener('click', onFirstInteraction, true);
        document.removeEventListener('keydown', onFirstInteraction, true);
    };

    const onFirstInteraction = () => {
        if (started) {
            removeUnlockListeners();
            return;
        }
        // Touch activation may only become available on pointerup/touchend.
        // A blocked pointerdown attempt must not suppress that retry.
        tryPlayback(true);
    };

    function tryPlayback(fromUserGesture = false) {
        if (started || (pending && !fromUserGesture)) return;
        pending = true;
        try {
            const playResult = audio.play();
            Promise.resolve(playResult).then(() => {
                started = true;
                pending = false;
                removeUnlockListeners();
            }).catch((error) => {
                pending = false;
                if (error?.name !== 'NotAllowedError') {
                    console.warn('[tree] 背景音乐暂时无法播放', error);
                }
            });
        } catch (error) {
            pending = false;
            console.warn('[tree] 背景音乐暂时无法播放', error);
        }
    }

    document.addEventListener('pointerdown', onFirstInteraction, true);
    document.addEventListener('pointerup', onFirstInteraction, true);
    document.addEventListener('touchend', onFirstInteraction, true);
    document.addEventListener('click', onFirstInteraction, true);
    document.addEventListener('keydown', onFirstInteraction, true);

    if (started) {
        removeUnlockListeners();
    } else {
        tryPlayback(false);
    }
}