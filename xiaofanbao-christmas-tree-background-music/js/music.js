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
    let lastGestureAttempt = 0;

    const removeUnlockListeners = () => {
        document.removeEventListener('pointerdown', onFirstInteraction, true);
        document.removeEventListener('touchstart', onFirstInteraction, true);
        document.removeEventListener('keydown', onFirstInteraction, true);
    };

    const onFirstInteraction = () => {
        if (started) {
            removeUnlockListeners();
            return;
        }
        // pointerdown and touchstart can both fire for one tap; avoid duplicate retries.
        const now = Date.now();
        if (now - lastGestureAttempt < 350) return;
        lastGestureAttempt = now;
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
    document.addEventListener('touchstart', onFirstInteraction, true);
    document.addEventListener('keydown', onFirstInteraction, true);

    if (started) {
        removeUnlockListeners();
    } else {
        tryPlayback(false);
    }
}