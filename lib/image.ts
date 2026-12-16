const MAX_SIDE = 1000;

/** Shrinks a photo to at most 1000px and re-encodes it. Safari cannot write WebP, so it gets JPEG. */
export async function compressImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This photo could not be opened. Try a JPG or PNG file.');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot process photos.');
  // JPEG has no transparency, so paint white behind transparent logos.
  context.fillStyle = '#FFFFFF';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.8));
  let blob = await encode('image/webp');
  if (blob?.type !== 'image/webp') blob = await encode('image/jpeg');
  if (!blob) throw new Error('This photo could not be processed.');
  return blob;
}

export async function uploadImage(restaurantId: string, blob: Blob): Promise<string> {
  const response = await fetch(`/api/upload?r=${restaurantId}`, {
    method: 'POST',
    headers: { 'Content-Type': blob.type },
    body: blob,
  }).catch(() => null);
  const result = (await response?.json().catch(() => null)) as { url?: string; error?: string } | null | undefined;
  if (!result?.url)
    throw new Error(result?.error ?? 'The photo could not be uploaded. Check your connection and try again.');
  return result.url;
}
