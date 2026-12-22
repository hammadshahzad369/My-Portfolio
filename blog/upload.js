// Shrink a photo in the browser so it fits in one Firestore document (under ~900 KB).
export const MAX_DATA_URL = 900000;
export async function compressImage(file, maxSide = 1600) {
  if (!file.type.startsWith('image/')) throw Error(`${file.name} is not an image.`);
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw Error(`${file.name} could not be read. Use a JPG, PNG or WebP photo.`); }
  let side = maxSide;
  for (let round = 0; round < 6; round++) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.7, 0.6]) {
      let url = canvas.toDataURL('image/webp', quality);
      if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/jpeg', quality);
      if (url.length <= MAX_DATA_URL) { bitmap.close?.(); return url; }
    }
    side = Math.round(side * 0.75);
  }
  bitmap.close?.();
  throw Error(`${file.name} is too large even after shrinking.`);
}
