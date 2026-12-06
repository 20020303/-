/** Fetch an image as a temporary object URL; decode base64 text assets when needed. */
export async function fetchImageObjectUrl(path) {
    const response = await fetch(path, { cache: 'force-cache' });
    if (!response.ok) throw new Error(`无法加载图片资源：${path}（HTTP ${response.status}）`);

    let blob;
    if (path.endsWith('.b64')) {
        const base64 = (await response.text()).trim();
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        blob = new Blob([bytes], { type: 'image/jpeg' });
    } else {
        blob = await response.blob();
    }
    return URL.createObjectURL(blob);
}
