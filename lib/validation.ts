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

export type ItemInput = z.input<typeof itemSchema>;
export type ProfileInput = z.input<typeof profileSchema>;
export type CreateRestaurantInput = z.input<typeof createRestaurantSchema>;
export type AdminPatch = z.input<typeof adminPatchSchema>['patch'];
