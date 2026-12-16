import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { dataDir } from './open-db.mjs';

// Photos live at {DATA_DIR}/uploads/{restaurantId}/{uuid}.webp, with a small {uuid}.sm.webp beside each.
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const PHOTO = new RegExp(`^/media/(${UUID})/(${UUID})\\.webp$`);
const folder = (restaurantId: string) => path.join(dataDir(), 'uploads', restaurantId);

export const isAllowedImage = (url: string | null, restaurantId: string) =>
  url === null || /^\/demo\/[\w-]+\.(svg|webp)$/.test(url) || PHOTO.exec(url)?.[1] === restaurantId;

/** Checked before decoding, so riskier formats such as SVG and AVIF never reach the decoder. */
function isPhoto(data: Buffer) {
  const starts = (hex: string) => data.subarray(0, hex.length / 2).toString('hex') === hex;
  return starts('ffd8ff') || starts('89504e470d0a1a0a') || (starts('52494646') && data.toString('latin1', 8, 12) === 'WEBP');
}

/** Re-encodes the photo in two sizes, which also strips its metadata. Returns null if it is not a photo. */
export async function saveImage(restaurantId: string, input: Buffer): Promise<string | null> {
  if (!isPhoto(input)) return null;
  const encode = (side: number) =>
    sharp(input, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize(side, side, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  let files: [Buffer, Buffer];
  try {
    files = await Promise.all([encode(1000), encode(400)]);
  } catch {
    return null;
  }
  const id = randomUUID();
  await mkdir(folder(restaurantId), { recursive: true });
  await writeFile(path.join(folder(restaurantId), `${id}.webp`), files[0]);
  await writeFile(path.join(folder(restaurantId), `${id}.sm.webp`), files[1]);
  return `/media/${restaurantId}/${id}.webp`;
}

export async function readImage(restaurantId: string, file: string): Promise<Buffer | null> {
  // Only names this app generates are accepted, so a request cannot reach other files.
  if (!PHOTO.test(`/media/${restaurantId}/${file.replace('.sm.webp', '.webp')}`)) return null;
  return readFile(path.join(folder(restaurantId), file)).catch(() => null);
}

/** Best effort: a leftover file is harmless, so failures are only logged. */
export async function removeImages(urls: (string | null)[], restaurantId: string) {
  const ids = urls.flatMap((url) => {
    const match = url ? PHOTO.exec(url) : null;
    return match?.[2] && match[1] === restaurantId ? [match[2]] : [];
  });
  const files = ids.flatMap((id) => [`${id}.webp`, `${id}.sm.webp`]);
  await Promise.all(files.map((f) => rm(path.join(folder(restaurantId), f), { force: true }))).catch((error: unknown) =>
    console.error('Old image not removed', error),
  );
}
