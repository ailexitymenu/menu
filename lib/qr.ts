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

/** How many QR codes to put on one A4 page. */
export type PerPage = 1 | 2 | 4;

// A4 at 300 dpi, short and long side. Halving a sheet keeps its proportions, so 1, 2 or 4 sections all have
// the same shape. Two sections sit side by side on a landscape page; one and four use a portrait page.
const A4_SHORT = 2480;
const A4_LONG = 3508;

export const isLandscape = (perPage: PerPage) => perPage === 2;

/** The headline font followed by the body font, which covers Hindi and other scripts the headline font lacks. */
function displayFamily(): string {
  const headline = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim();
  const body = getComputedStyle(document.body).fontFamily;
  return headline ? `${headline}, ${body}` : body;
}

/** One section, centred in its area: restaurant name, QR code, "See our menu". */
function drawSection(ctx: CanvasRenderingContext2D, qr: HTMLImageElement, tent: Tent, family: string, x: number, y: number, w: number, h: number) {
  const u = w / 100;
  const centre = x + w / 2;
  const font = (size: number) => `700 ${size}px ${family}`;

  // The name follows the menu page: black, then the menu colour on the last word and the full stop.
  const words = tent.name.trim().toUpperCase().split(/\s+/);
  const last = words.pop() ?? '';
  const stop = /[.!?]$/.test(last) ? '' : '.';
  // Scripts with marks above and below the letters need more room between lines than Latin capitals.
  const leading = /[^\u0000-\u024F\u2000-\u206F]/.test(tent.name) ? 1.25 : 0.92;
  const [maxWidth, maxHeight] = [84 * u, 27 * u];
  let size = 19 * u;
  let lines: string[];
  for (;;) {
    ctx.font = font(size);
    lines = [...(words.length ? wrap(ctx, words.join(' '), maxWidth) : []), last + stop];
    const fits = lines.length * size * leading <= maxHeight && lines.every((l) => ctx.measureText(l).width <= maxWidth);
    if (fits || size <= 4 * u) break;
    size *= 0.96;
  }

  const code = 72 * u;
  const message = 12 * u;
  const cap = 0.7; // height of a capital letter, as a share of the font size
  const nameHeight = (lines.length - 1) * size * leading + size * cap;
  // The gaps also keep the clear margin that phones need around the code.
  const gap = 10.5 * u;
  let top = y + (h - (nameHeight + gap + code + gap + message * cap)) / 2;

  const colour = themeColors(tent.theme_color).display;
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    const baseline = top + size * cap + i * size * leading;
    const isLast = i === lines.length - 1;
    if (isLast && words.length === 0 && stop) {
      // A one-word name stays black, so only the full stop carries the colour.
      const left = centre - ctx.measureText(line).width / 2;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#171717';
      ctx.fillText(last, left, baseline);
      ctx.fillStyle = colour;
      ctx.fillText(stop, left + ctx.measureText(last).width, baseline);
      ctx.textAlign = 'center';
      return;
    }
    ctx.fillStyle = isLast && words.length > 0 ? colour : '#171717';
    ctx.fillText(line, centre, baseline, maxWidth);
  });

  top += nameHeight + gap;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qr, Math.round(centre - code / 2), Math.round(top), Math.round(code), Math.round(code));
  top += code + gap;
  ctx.fillStyle = '#171717';
  ctx.font = font(message);
  ctx.fillText('SEE OUR MENU', centre, top + message * cap);
}

/** An A4 page with 1, 2 or 4 identical sections, and light dashed lines to cut along. */
export async function drawQrPage(tent: Tent, perPage: PerPage): Promise<HTMLCanvasElement> {
  const family = displayFamily();
  const { toDataURL } = await import('qrcode');
  const [qr] = await Promise.all([
    // No margin in the image: the section leaves a wider one around it.
    toDataURL(menuUrl(tent.slug), { width: 1800, margin: 0, errorCorrectionLevel: 'M' }).then(loadImage),
    document.fonts.load(`700 100px ${family}`, `${tent.name.toUpperCase()} SEE OUR MENU.`),
  ]);

  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = isLandscape(perPage) ? [A4_LONG, A4_SHORT] : [A4_SHORT, A4_LONG];
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot create the page.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const columns = perPage === 1 ? 1 : 2;
  const rows = perPage === 4 ? 2 : 1;
  const [w, h] = [canvas.width / columns, canvas.height / rows];
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) drawSection(ctx, qr, tent, family, column * w, row * h, w, h);

  ctx.strokeStyle = '#B5B5B5';
  ctx.lineWidth = 3;
  ctx.setLineDash([24, 24]);
  ctx.beginPath();
  if (columns === 2) {
    ctx.moveTo(w, 0);
    ctx.lineTo(w, canvas.height);
  }
  if (rows === 2) {
    ctx.moveTo(0, h);
    ctx.lineTo(canvas.width, h);
  }
  ctx.stroke();
  return canvas;
}

export async function downloadQrPagePdf(tent: Tent, perPage: PerPage): Promise<void> {
  const [{ jsPDF }, page] = await Promise.all([import('jspdf'), drawQrPage(tent, perPage)]);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: isLandscape(perPage) ? 'landscape' : 'portrait', compress: true });
  pdf.addImage(page.toDataURL('image/png'), 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight(), undefined, 'FAST');
  pdf.save(`${tent.slug}-qr-a4-${perPage}-per-page.pdf`);
}
