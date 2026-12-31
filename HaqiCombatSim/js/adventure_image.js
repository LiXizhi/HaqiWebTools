// Browser IO for the sheets that gate entry to the world. Never change the
// manifest URL or the CORS mode when a phone reconnects on a different network.
function attempt(url, label, timeoutMs, createImage) {
    return new Promise((resolve, reject) => {
        const image = createImage();
        image.crossOrigin = 'anonymous';
        const finish = error => {
            clearTimeout(timer);
            image.onload = image.onerror = null;
            if (error) reject(error);
            else resolve(image);
        };
        const timer = setTimeout(() => {
            finish(new Error('图片加载超时：' + label));
            image.removeAttribute?.('src');
        }, timeoutMs);
        image.onload = async () => {
            // A decoded onload image is still drawable on browsers where decode() rejects.
            try { await image.decode?.(); } catch { /* Keep the original image fallback. */ }
            finish();
        };
        image.onerror = () => finish(new Error('无法加载图片 ' + label));
        try { image.src = url; } catch (error) { finish(error); }
    });
}

export async function loadWorldImage(url, {
    label = url, retry = true, timeoutMs = 8000, retryMs = 350, createImage = () => new Image()
} = {}) {
    try {
        return await attempt(url, label, timeoutMs, createImage);
    } catch (error) {
        if (!retry) throw error;
        await new Promise(resolve => setTimeout(resolve, retryMs));
        return attempt(url, label, timeoutMs, createImage);
    }
}
