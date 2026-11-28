document.addEventListener('DOMContentLoaded', () => {
    const loadRandomBackground = async () => {
        try {
            // Absolute path ensures it doesn't break on deep wildcard URLs
            const response = await fetch('/toadcode/api/backgrounds');
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const data = await response.json();
            const backgrounds = data.backgrounds;
            if (!backgrounds || backgrounds.length === 0) return;

            const selectedBackground = backgrounds[Math.floor(Math.random() * backgrounds.length)];
            const videoElement = document.querySelector('.gif-background');
            if (!videoElement) return;

            // Spaces in filenames break stricter Chromium forks (e.g. Brave); Chrome often forgives them.
            const src = `https://cdn.jsdelivr.net/gh/Nergan/cdn@main/toadcode/backgrounds/${encodeURIComponent(selectedBackground)}`;

            videoElement.innerHTML = '';
            videoElement.removeAttribute('src');
            videoElement.autoplay = true;
            videoElement.loop = true;
            videoElement.defaultMuted = true;
            videoElement.muted = true;
            videoElement.volume = 0;
            videoElement.playsInline = true;
            videoElement.setAttribute('autoplay', '');
            videoElement.setAttribute('muted', '');
            videoElement.setAttribute('playsinline', '');
            videoElement.setAttribute('webkit-playsinline', '');
            videoElement.preload = 'auto';

            const source = document.createElement('source');
            source.src = src;
            source.type = 'video/mp4';
            videoElement.appendChild(source);

            const tryPlay = () => {
                const playPromise = videoElement.play();
                if (playPromise && typeof playPromise.catch === 'function') {
                    playPromise.catch(() => {});
                }
            };

            videoElement.addEventListener('loadeddata', tryPlay, { once: true });
            videoElement.addEventListener('canplay', tryPlay, { once: true });
            videoElement.load();
            tryPlay();

            // Brave (and some Chromium builds) may still block autoplay until a gesture.
            const unlock = () => {
                tryPlay();
                document.removeEventListener('pointerdown', unlock);
                document.removeEventListener('keydown', unlock);
            };
            document.addEventListener('pointerdown', unlock, { once: true, passive: true });
            document.addEventListener('keydown', unlock, { once: true });
        } catch (error) {
            console.error('Error loading background list:', error);
        }
    };
    loadRandomBackground();
});
