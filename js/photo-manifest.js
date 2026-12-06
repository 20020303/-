/** Only image filenames inside images/ are accepted; duplicates and excess entries are skipped. */
export function validPhotoNames(value, limit = 120) {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter(name => typeof name === 'string' &&
        /^[^./\\:?#%][^/\\:?#%]*\.(?:jpe?g|png|webp|gif|avif|bmp|b64)$/i.test(name)))].slice(0, limit);
}
