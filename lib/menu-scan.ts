import 'server-only';
import { z } from 'zod';
import { UserError } from './auth';

/**
 * Reads a photo of a printed menu with Google Gemini (free tier) and returns its sections and dishes, with a short
 * AI-written description for dishes that have none printed. Nothing is saved here: the owner checks the result first, then importMenu() adds it.
 */

const API_KEY = () => process.env.GEMINI_API_KEY?.trim() ?? '';
const MODEL = () => process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
const BASE_URL = () => (process.env.GEMINI_BASE_URL?.trim() || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '');

export const isScanConfigured = () => API_KEY().length > 0;

export type ScannedItem = {
  name: string;
  description: string | null;
  /** The model wrote the description itself, rather than copying one printed on the menu. */
  ai_description: boolean;
  price: number | null;
  is_veg: boolean;
};
export type ScannedCategory = { name: string; items: ScannedItem[] };

const INSTRUCTIONS = `You copy printed restaurant menus from photos into structured data for a digital menu in India, and write short descriptions for dishes that have none.

Rules:
- Dishes and prices: copy only what is printed. Never invent a dish or a price.
- Keep the menu's own sections (for example Starters, Main Course, Beverages) as categories, in printed order. If the menu has no sections, put everything in one category named "Menu".
- Dish names: as printed. If a name is printed in all capitals, write it in Title Case. Leave out item numbers and codes.
- price: the number in rupees only, without the currency sign. If a dish has several prices (Half/Full, Small/Medium/Large, Glass/Bottle, Single/Double), make one dish per price and put the size in brackets, for example "Paneer Tikka (Half)". If no price is printed for a dish, use 0.
- description: if the menu prints a description or ingredient line for the dish, copy it and set ai_description to false. Otherwise write one and set ai_description to true:
  - One short line of at most 15 words, the way a menu describes a dish: what it is, its main ingredients and how it is cooked. For example "Black lentils simmered with butter, cream and mild spices." or "Crisp rice and lentil crepe filled with spiced potato."
  - Plain and factual. No praise or selling words such as tender, rich, delicious, refreshing, traditional, authentic, signature, famous, best, fresh, freshly made or homemade.
  - Use only the dish name, its section, the rest of the menu, and what the dish usually is in India. Do not claim what you cannot know about this restaurant: no health claims, no portion sizes, no sides or accompaniments unless printed, no spice level unless the name says it.
  - It must agree with is_veg: never mention meat, fish or egg for a veg dish.
  - If you are not sure what a dish is (house specials, combos, names you do not recognise), or it needs no description (bottled water, extra cheese, add-ons), leave the description empty and set ai_description to false.
  - Write descriptions in English with Indian English spelling (flavoured, yoghurt), even when the menu mixes languages.
- is_veg: follow the printed marks if there are any (a green square or dot is veg; a red or brown one is non-veg). Otherwise decide from the name: chicken, mutton, lamb, fish, prawn, crab, seafood, egg, keema and other meat are non-veg; everything else is veg.
- Skip anything that is not a dish: taxes, service charges, phone numbers, addresses, timings, offers and notes.
- If the photo does not show a menu, return an empty list of categories.`;

/** JSON Schema for Gemini's structured output. Plain types only, so every Gemini model accepts it. */
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    categories: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Section heading as printed.' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                description: { type: 'string', description: 'As printed, or a short one you wrote, or an empty string.' },
                ai_description: { type: 'boolean', description: 'true only when you wrote the description yourself.' },
                price: { type: 'number', description: 'Price in rupees. 0 when none is printed.' },
                is_veg: { type: 'boolean' },
              },
              required: ['name', 'description', 'ai_description', 'price', 'is_veg'],
            },
          },
        },
        required: ['name', 'items'],
      },
    },
  },
  required: ['categories'],
};

const clip = (max: number) => z.string().transform((v) => v.replace(/\s+/g, ' ').trim().slice(0, max));

/** What we accept back from the model. Anything outside these limits is trimmed or dropped, never trusted. */
const modelOutput = z.object({
  categories: z
    .array(
      z.object({
        name: clip(60),
        items: z
          .array(
            z.object({
              name: clip(100),
              description: clip(300).optional().default(''),
              ai_description: z.boolean().optional().default(false),
              price: z.coerce.number().optional().default(0),
              is_veg: z.boolean().optional().default(true),
            }),
          )
          .max(400),
      }),
    )
    .max(60),
});

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: string; thought?: boolean }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
};

export async function scanMenuPhoto(photo: Buffer, mimeType: string): Promise<ScannedCategory[]> {
  const key = API_KEY();
  if (!key) throw new UserError('Menu scanning is not set up on this server yet.');

  let response: Response;
  try {
    response = await fetch(`${BASE_URL()}/v1beta/models/${encodeURIComponent(MODEL())}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
        contents: [
          {
            role: 'user',
            parts: [
              { text: 'Copy every dish from this menu photo, and write a short description for each dish that has none printed.' },
              { inlineData: { mimeType, data: photo.toString('base64') } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseJsonSchema: RESPONSE_SCHEMA,
          // Thinking tokens count towards this, so leave room for a long menu.
          maxOutputTokens: 32768,
        },
      }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    console.error('Menu scan request failed', error);
    throw new UserError('The menu reader could not be reached. Check the internet connection and try again.');
  }

  const body = (await response.json().catch(() => null)) as GeminiResponse | null;
  if (!response.ok) {
    console.error('Menu scan error', response.status, body?.error?.status, body?.error?.message);
    if (response.status === 429)
      throw new UserError('The free menu reader is busy or its daily limit is used up. Wait a minute and try again.');
    if (response.status === 400 && /api key/i.test(body?.error?.message ?? ''))
      throw new UserError('Menu scanning is not set up correctly: the AI key was refused.');
    if (response.status === 401 || response.status === 403)
      throw new UserError('Menu scanning is not set up correctly: the AI key was refused.');
    if (response.status === 404) throw new UserError('Menu scanning is not set up correctly: the AI model was not found.');
    throw new UserError('The menu reader had a problem. Please try again in a moment.');
  }

  const candidate = body?.candidates?.[0];
  if (body?.promptFeedback?.blockReason || !candidate)
    throw new UserError('This photo could not be read. Try a clearer photo of the menu.');
  if (candidate.finishReason === 'MAX_TOKENS')
    throw new UserError('This page has too many dishes to read at once. Take a closer photo of half the page at a time.');

  const text = (candidate.content?.parts ?? []).filter((p) => !p.thought && p.text).map((p) => p.text).join('');
  let parsed: z.infer<typeof modelOutput>;
  try {
    parsed = modelOutput.parse(JSON.parse(text));
  } catch (error) {
    console.error('Menu scan returned unexpected output', error, text.slice(0, 500));
    throw new UserError('The menu reader returned something unexpected. Please try again.');
  }

  return parsed.categories
    .map((c) => ({
      name: c.name || 'Menu',
      items: c.items
        .filter((i) => i.name)
        .map((i) => ({
          name: i.name,
          description: i.description || null,
          ai_description: Boolean(i.description) && i.ai_description,
          // 0 or nonsense means no price was printed: the owner fills it in before adding.
          price: Number.isFinite(i.price) && i.price > 0 && i.price <= 999999 ? Math.round(i.price * 100) / 100 : null,
          is_veg: i.is_veg,
        })),
    }))
    .filter((c) => c.items.length > 0);
}
