import { z } from 'zod';

const text = (max: number, label: string) =>
  z.string().trim().max(max, `${label} can be at most ${max} characters.`);
const required = (max: number, label: string) => text(max, label).min(1, `${label} is required.`);
const optional = (max: number, label: string) => text(max, label).transform((v) => v || null);

const id = z.uuid('That record could not be found.');
const restaurant = { restaurantId: id };

const phone = (label: string) =>
  optional(20, label).refine((v) => v === null || /^\+?[\d\s()-]{8,20}$/.test(v), `${label} does not look like a phone number.`);

export const categorySchema = z.object({ ...restaurant, id: id.optional(), name: required(60, 'Category name') });
export const deleteSchema = z.object({ ...restaurant, id });
export const reorderSchema = z.object({ ...restaurant, ids: z.array(id).min(1).max(500) });

export const itemSchema = z.object({
  ...restaurant,
  id: id.optional(),
  category_id: z.uuid('Choose a category.'),
  name: required(100, 'Dish name'),
  description: optional(300, 'Description'),
  price: z
    .number('Enter a price.')
    .min(0, 'Price cannot be negative.')
    .max(999999, 'That price is too high.')
    .transform((v) => Math.round(v * 100) / 100),
  image_url: z.string().max(500).nullable(),
  is_veg: z.boolean(),
  is_available: z.boolean(),
  is_special: z.boolean(),
});

/** Dishes read from a printed menu, after the owner has checked them. */
export const importSchema = z
  .object({
    ...restaurant,
    categories: z
      .array(
        z.object({
          name: required(60, 'Category name'),
          items: z.array(itemSchema.pick({ name: true, description: true, price: true, is_veg: true })).min(1).max(400),
        }),
      )
      .min(1, 'Choose at least one dish to add.')
      .max(60, 'That is too many categories at once.'),
  })
  .refine((v) => v.categories.reduce((n, c) => n + c.items.length, 0) <= 600, 'You can add at most 600 dishes at once.');

export const toggleSchema = z.object({
  ...restaurant,
  id,
  field: z.enum(['is_available', 'is_special']),
  value: z.boolean(),
});

export const profileSchema = z.object({
  ...restaurant,
  name: required(80, 'Restaurant name'),
  tagline: optional(140, 'Tagline'),
  logo_url: z.string().max(500).nullable(),
  theme_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Enter a colour such as #F25623.'),
  phone: phone('Phone number'),
  whatsapp: phone('WhatsApp number').transform((v) => {
    const digits = v?.replace(/\D/g, '') ?? '';
    return digits ? (digits.length === 10 ? `91${digits}` : digits) : null;
  }),
  instagram: text(200, 'Instagram')
    .transform((v) => v.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '') || null)
    .refine((v) => v === null || /^[\w.]{1,30}$/.test(v), 'Enter an Instagram username, such as democafe.'),
  google_review_url: text(500, 'Google review link')
    .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v) || null)
    .refine((v) => v === null || z.url().safeParse(v).success, 'Enter a full Google review link.'),
  wifi_name: optional(60, 'Wi-Fi name'),
  wifi_password: optional(80, 'Wi-Fi password'),
});

/** A guest's note for the public feedback board. */
export const feedbackSchema = z.object({
  slug: z.string().trim().min(1).max(60),
  name: required(40, 'Your name'),
  rating: z.number('Choose a rating.').int().min(1, 'Choose a rating.').max(5, 'Choose a rating.'),
  // Keeps paragraph breaks but not long runs of empty lines.
  message: required(300, 'Feedback').transform((v) => v.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n')),
  // Hidden from people. Bots that fill every field reveal themselves here.
  website: z.string().max(200).optional(),
});

export const passwordSchema = z.object({
  password: z.string().min(8, 'Use at least 8 characters.').max(72, 'Use at most 72 characters.'),
});

const date = z.iso.date('Enter a valid date.');

export const createRestaurantSchema = z.object({
  name: required(80, 'Restaurant name'),
  slug: z
    .string()
    .trim()
    .min(2, 'The link needs at least 2 characters.')
    .max(60, 'The link can be at most 60 characters.')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens in the link.'),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid owner email.')),
  plan: z.enum(['yearly', 'lifetime']),
});

export const adminPatchSchema = z.object({
  id,
  patch: z
    .object({
      plan: z.enum(['yearly', 'lifetime']),
      status: z.enum(['active', 'suspended']),
      setup_paid: z.boolean(),
      renewal_date: date,
    })
    .partial()
    .strict()
    .refine((p) => Object.keys(p).length > 0, 'Nothing to change.'),
});
export const adminIdSchema = z.object({ id });

/** Most quotes the admin panel accepts. The landing page shows them three to a row. */
export const MAX_TESTIMONIALS = 30;

/**
 * An owner quote for the landing page. It shows as one paragraph inside quotation marks the page adds, so line
 * breaks are folded and any marks pasted around it are dropped.
 */
export const testimonialSchema = z.object({
  id: id.optional(),
  quote: required(400, 'Quote')
    .transform((v) => v.replace(/\s+/g, ' ').replace(/^["“”]+|["“”]+$/g, '').trim())
    .refine((v) => v.length > 0, 'Quote is required.'),
  name: required(60, 'Name'),
  place: optional(80, 'Restaurant and city'),
  is_visible: z.boolean(),
});
export const testimonialVisibilitySchema = z.object({ id, is_visible: z.boolean() });
export const testimonialReorderSchema = z.object({ ids: z.array(id).min(1).max(MAX_TESTIMONIALS) });

// Model names go into Google's URL, so only the characters real ones use. "models/" is dropped if pasted with it.
const MODEL_NAME = /^[a-z0-9][a-z0-9.-]{1,79}$/i;
const modelName = (v: string) => v.trim().replace(/^models\//i, '');
const modelList = z
  .string()
  .trim()
  .max(300, 'That list of models is too long.')
  .transform((v) => (v.toLowerCase() === 'none' ? 'none' : v.split(',').map(modelName).filter(Boolean).join(', ')))
  .refine((v) => v === '' || v === 'none' || v.split(', ').every((m) => MODEL_NAME.test(m)), 'Model names look like gemini-3.5-flash-lite, separated by commas.');

/** Empty model fields mean "use the .env value or the default". */
const geminiModels = {
  model: z
    .string()
    .max(80, 'That model name is too long.')
    .transform(modelName)
    .refine((v) => v === '' || MODEL_NAME.test(v), 'Model names look like gemini-3.8-flash.'),
  fallbackModels: modelList,
};
const apiKey = z
  .string()
  .trim()
  .regex(/^[\x21-\x7e]{20,300}$/, 'That does not look like a Gemini API key. Copy it again from Google AI Studio.');

export const geminiSettingsSchema = z.object({
  ...geminiModels,
  /** A new key to save, or null to keep the current one. */
  apiKey: apiKey.nullable(),
  removeApiKey: z.boolean(),
});
/** What the Test button checks: the form as typed, with null meaning the key in use now. */
export const geminiTestSchema = z.object({ ...geminiModels, apiKey: apiKey.nullable() });

export type ItemInput = z.input<typeof itemSchema>;
export type ImportInput = z.input<typeof importSchema>;
export type FeedbackInput = z.input<typeof feedbackSchema>;
export type ProfileInput = z.input<typeof profileSchema>;
export type CreateRestaurantInput = z.input<typeof createRestaurantSchema>;
export type AdminPatch = z.input<typeof adminPatchSchema>['patch'];
export type TestimonialInput = z.input<typeof testimonialSchema>;
export type GeminiSettingsInput = z.input<typeof geminiSettingsSchema>;
export type GeminiTestInput = z.input<typeof geminiTestSchema>;
