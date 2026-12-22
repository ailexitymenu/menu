import 'server-only';
import { z } from 'zod';
import { UserError } from './auth';
import { readSettings, type SettingKey } from './settings';
import type { GeminiModelCheck, GeminiSettingsView, SettingSource } from './types';

/**
 * Reads a photo of a printed menu with Google Gemini (free tier) and returns its sections and dishes, with a short
 * AI-written description for dishes that have none printed. Nothing is saved here: the owner checks the result first, then importMenu() adds it.
 */

export const DEFAULT_MODEL = 'gemini-3.8-flash';
/**
 * Tried in order when the main model is overloaded or out of free quota, which happens often on the free tier.
 * Lite models run on separate capacity. "none" turns the fallback off.
 */
export const DEFAULT_FALLBACK_MODELS = 'gemini-3.5-flash-lite';
const BASE_URL = () => (process.env.GEMINI_BASE_URL?.trim() || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '');

const SETTING_KEYS: SettingKey[] = ['gemini_api_key', 'gemini_model', 'gemini_fallback_models'];
const FROM_ENV: Record<SettingKey, () => string> = {
  gemini_api_key: () => process.env.GEMINI_API_KEY?.trim() ?? '',
  gemini_model: () => process.env.GEMINI_MODEL?.trim() ?? '',
  gemini_fallback_models: () => process.env.GEMINI_FALLBACK_MODELS?.trim() ?? '',
};
const DEFAULTS: Record<SettingKey, string> = {
  gemini_api_key: '',
  gemini_model: DEFAULT_MODEL,
  gemini_fallback_models: DEFAULT_FALLBACK_MODELS,
};

/**
 * The key and models in use. A value the super admin saved in the admin panel wins over the server's .env, which
 * wins over the built-in default. Read on every scan, so a change applies straight away without a restart.
 */
function geminiConfig() {
  const saved = readSettings(SETTING_KEYS);
  const pick = (key: SettingKey): { value: string; source: SettingSource } => {
    const stored = saved.get(key)?.value;
    return stored ? { value: stored, source: 'admin' } : unsavedValue(key);
  };
  return { saved, apiKey: pick('gemini_api_key'), model: pick('gemini_model'), fallbackModels: pick('gemini_fallback_models') };
}

/** What applies when the admin panel has no value: the .env value, or the built-in default. */
export function unsavedValue(key: SettingKey): { value: string; source: Exclude<SettingSource, 'admin'> } {
  const env = FROM_ENV[key]();
  return env ? { value: env, source: 'env' } : { value: DEFAULTS[key], source: 'default' };
}

/** "gemini-a, gemini-b" as a list. "none" means no models. */
export const parseModelList = (value: string) =>
  value.trim().toLowerCase() === 'none' ? [] : value.split(',').map((m) => m.trim()).filter(Boolean);

/** The main model first, then the fallbacks, without repeats. */
const modelOrder = (model: string, fallbackModels: string) => [...new Set([model, ...parseModelList(fallbackModels)])];

export const isScanConfigured = () => geminiConfig().apiKey.value.length > 0;

/** For the super admin's settings panel. Shows only the end of the key, never the key itself. */
export function geminiSettingsView(): GeminiSettingsView {
  const { saved, apiKey } = geminiConfig();
  const last = [...saved.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
  const model = (key: SettingKey) => {
    const whenEmpty = unsavedValue(key);
    return { saved: saved.get(key)?.value ?? null, whenEmpty: whenEmpty.value, whenEmptyFrom: whenEmpty.source };
  };
  return {
    key: { hint: apiKey.value ? `…${apiKey.value.slice(-4)}` : null, source: apiKey.source },
    envHasKey: FROM_ENV.gemini_api_key().length > 0,
    model: model('gemini_model'),
    fallbackModels: model('gemini_fallback_models'),
    lastChange: last ? { at: last.updated_at, by: last.updated_by } : null,
  };
}

/** The key the Test button uses when the super admin has not typed a new one. */
export const currentGeminiKey = () => geminiConfig().apiKey.value;

/** All tries for one photo together. Keep it under the web server's proxy timeout (180 s in deploy/nginx.conf). */
const DEADLINE_MS = 120_000;
/**
 * One try. A normal page takes 10 to 30 s; an overloaded model can hang for minutes. Past this, the faster fallback
 * model is the better bet even for a long page.
 */
const ATTEMPT_TIMEOUT_MS = 45_000;
/** Not worth starting a try with less time than this left. */
const MIN_ATTEMPT_MS = 20_000;
const TRIES_PER_MODEL = 2;
const RETRY_DELAY_MS = 2_000;

const BUSY = 'The menu reader is very busy right now. Wait a minute and try again.';
const KEY_REFUSED = 'Menu scanning is not set up correctly: the AI key was refused.';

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

/**
 * What to do after a failed try: try the same model again (a brief overload), move on to the next model (its quota
 * is used up, it hung, or it is gone), or give up (the key is wrong, so no model will work).
 */
type Attempt =
  | { ok: true; body: GeminiResponse | null }
  /** error is for restaurant owners; problem is the technical reason, for the super admin. */
  | { ok: false; error: UserError; problem: string; next: 'retry' | 'model' | 'stop' };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function scanMenuPhoto(photo: Buffer, mimeType: string): Promise<ScannedCategory[]> {
  const config = geminiConfig();
  const key = config.apiKey.value;
  if (!key) throw new UserError('Menu scanning is not set up on this server yet.');

  const payload = {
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
  };
  const models = modelOrder(config.model.value, config.fallbackModels.value);
  const started = Date.now();
  let lastError = new UserError(BUSY);
  nextModel: for (const model of models) {
    for (let attempt = 0; attempt < TRIES_PER_MODEL; attempt++) {
      if (attempt > 0) await sleep(RETRY_DELAY_MS);
      const remaining = DEADLINE_MS - (Date.now() - started);
      if (remaining < MIN_ATTEMPT_MS) break nextModel;
      const result = await callGemini(model, key, payload, Math.min(remaining, ATTEMPT_TIMEOUT_MS));
      if (result.ok) {
        if (model !== models[0]) console.warn(`Menu scan used the fallback model ${model}`);
        return readResult(result.body);
      }
      lastError = result.error;
      if (result.next === 'stop') throw result.error;
      if (result.next === 'model') continue nextModel;
    }
  }
  throw lastError;
}

/** One generateContent request, sorted into what to do next. */
async function callGemini(model: string, key: string, payload: object, timeoutMs: number): Promise<Attempt> {
  let response: Response;
  let raw: string;
  try {
    response = await fetch(`${BASE_URL()}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
    raw = await response.text();
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      const seconds = Math.round(timeoutMs / 1000);
      console.error(`Gemini ${model} timed out after ${seconds} s`);
      return { ok: false, error: new UserError(BUSY), problem: `No answer within ${seconds} s. Google may be overloaded.`, next: 'model' };
    }
    console.error(`Gemini request to ${model} failed`, error);
    return {
      ok: false,
      error: new UserError('The menu reader could not be reached. Check the internet connection and try again.'),
      problem: 'Google could not be reached from this server.',
      next: 'retry',
    };
  }

  let body: GeminiResponse | null = null;
  try {
    body = JSON.parse(raw) as GeminiResponse;
  } catch {
    // Gateways sometimes answer with an HTML error page.
  }
  if (response.ok) return { ok: true, body };

  const status = response.status;
  const message = body?.error?.message ?? '';
  console.error('Gemini error', model, status, body?.error?.status, message);
  const detail = `${status}${body?.error?.status ? ` ${body.error.status}` : ''}${message ? `: ${message}` : ''}`.slice(0, 300);
  if (status === 401 || status === 403 || (status === 400 && /api key/i.test(message)))
    return { ok: false, error: new UserError(KEY_REFUSED), problem: `Key refused. ${detail}`, next: 'stop' };
  // Free-tier quotas are per model, so another model may still have some left.
  if (status === 429)
    return {
      ok: false,
      error: new UserError('The free menu reader is busy or its daily limit is used up. Wait a minute and try again.'),
      problem: `Free quota used up, or too many requests. ${detail}`,
      next: 'model',
    };
  if (status === 404)
    return {
      ok: false,
      error: new UserError('Menu scanning is not set up correctly: the AI model was not found.'),
      problem: `Model not found. ${detail}`,
      next: 'model',
    };
  // Google uses these for "high demand" spikes, which usually pass within seconds.
  if (status === 500 || status === 502 || status === 503 || status === 504)
    return { ok: false, error: new UserError(BUSY), problem: `Busy. ${detail}`, next: 'retry' };
  return {
    ok: false,
    error: new UserError('The menu reader had a problem. Please try again in a moment.'),
    problem: detail,
    next: 'stop',
  };
}

const CHECK_TIMEOUT_MS = 25_000;

/** Sends a tiny request to each model a scan would try, for the super admin's Test button. */
export async function checkGeminiModels(key: string, model: string, fallbackModels: string): Promise<GeminiModelCheck[]> {
  const payload = { contents: [{ role: 'user', parts: [{ text: 'Reply with the word OK.' }] }] };
  return Promise.all(
    modelOrder(model, fallbackModels).map(async (name) => {
      const started = Date.now();
      const result = await callGemini(name, key, payload, CHECK_TIMEOUT_MS);
      return { model: name, ok: result.ok, message: result.ok ? 'Working' : result.problem, ms: Date.now() - started };
    }),
  );
}

/** Turns a successful Gemini answer into checked categories and dishes. */
function readResult(body: GeminiResponse | null): ScannedCategory[] {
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
