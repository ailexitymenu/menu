import { themeColors } from './color';
import { menuUrl } from './env';
import type { PublicRestaurant } from './types';

type Tent = Pick<PublicRestaurant, 'slug' | 'name' | 'theme_color'>;

// One face of the folded tent: A6 landscape (148 x 105 mm) at 300 dpi.
const FACE_W = 1748;
const FACE_H = 1240;

export async function qrDataUrl(slug: string, width = 1024): Promise<string> {
  const { toDataURL } = await import('qrcode');
  return toDataURL(menuUrl(slug), { width, margin: 4, errorCorrectionLevel: 'M' });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The QR image could not be drawn.'));
    image.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** Drawn on canvas rather than with PDF fonts so Hindi and other scripts print correctly. */
async function drawFace({ slug, name, theme_color }: Tent): Promise<HTMLCanvasElement> {
  const { theme, text } = themeColors(theme_color);
  const family = getComputedStyle(document.body).fontFamily;
  await document.fonts.load(`700 100px ${family}`, name);

  const canvas = document.createElement('canvas');
  canvas.width = FACE_W;
  canvas.height = FACE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot create the PDF.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, FACE_W, FACE_H);

  const frame = 880;
  const frameX = 120;
  const frameY = (FACE_H - frame) / 2;
  ctx.fillStyle = theme;
  ctx.beginPath();
  ctx.roundRect(frameX, frameY, frame, frame, 72);
  ctx.fill();
  const qr = await loadImage(await qrDataUrl(slug, 1200));
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(frameX + 44, frameY + 44, frame - 88, frame - 88, 40);
  ctx.clip();
  ctx.drawImage(qr, frameX + 44, frameY + 44, frame - 88, frame - 88);
  ctx.restore();

  const x = 1080;
  const width = FACE_W - x - 110;
  let size = 128;
  let lines: string[];
  do {
    size -= 6;
    ctx.font = `700 ${size}px ${family}`;
    lines = wrap(ctx, name, width);
  } while (size > 44 && (lines.length > 3 || lines.some((l) => ctx.measureText(l).width > width)));

  const lineHeight = size * 1.12;
  let y = FACE_H / 2 - (lines.length * lineHeight + 150) / 2 + size * 0.8;
  ctx.fillStyle = '#171717';
  for (const line of lines) {
    ctx.fillText(line, x, y, width);
    y += lineHeight;
  }
  ctx.fillStyle = text;
  ctx.font = `700 62px ${family}`;
  ctx.fillText('Scan for our menu', x, y + 36, width);
  ctx.fillStyle = '#4D4D4D';
  ctx.font = `500 34px ${family}`;
  ctx.fillText('Point your phone camera at the code', x, y + 100, width);
  return canvas;
}

/** A5 portrait sheet with two faces. Folded across the middle, it stands on the table. */
export async function downloadTentPdf(restaurant: Tent): Promise<void> {
  const [{ jsPDF }, face] = await Promise.all([import('jspdf'), drawFace(restaurant)]);
  const sheet = document.createElement('canvas');
  sheet.width = FACE_W;
  sheet.height = FACE_H * 2;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('This browser cannot create the PDF.');
  ctx.drawImage(face, 0, FACE_H);
  // The top face is upside down on paper so it reads upright once folded.
  ctx.translate(FACE_W, FACE_H);
  ctx.rotate(Math.PI);
  ctx.drawImage(face, 0, 0);

  const pdf = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'portrait', compress: true });
  const [w, h] = [pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight()];
  pdf.addImage(sheet.toDataURL('image/png'), 'PNG', 0, 0, w, h, undefined, 'FAST');
  // Fold marks at the edges only.
  pdf.setDrawColor(150);
  pdf.setLineWidth(0.2);
  pdf.line(0, h / 2, 6, h / 2);
  pdf.line(w - 6, h / 2, w, h / 2);
  pdf.save(`${restaurant.slug}-table-tent-a5.pdf`);
}
