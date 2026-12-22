// Row types match db/migrations.
export type Plan = 'yearly' | 'lifetime';
export type Status = 'active' | 'suspended';
export type Role = 'admin' | 'owner';

/** The fields shown on the public menu. */
export type PublicRestaurant = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  logo_url: string | null;
  theme_color: string;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  google_review_url: string | null;
  wifi_name: string | null;
  wifi_password: string | null;
};
export type Restaurant = PublicRestaurant & {
  plan: Plan;
  status: Status;
  setup_paid: boolean;
  renewal_date: string | null;
  renewals_paid: number;
  created_at: string;
};
export type Category = { id: string; restaurant_id: string; name: string; sort_order: number };
export type Item = {
  id: string;
  category_id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_veg: boolean;
  is_available: boolean;
  is_special: boolean;
  sort_order: number;
};
export type MenuCategory = Pick<Category, 'id' | 'name'> & { items: Item[] };
export type Menu = { restaurant: PublicRestaurant; categories: MenuCategory[] };
export type ScanStats = { today: number; week: number; total: number };

/** A guest's note on the feedback board. Everything here is public. */
export type FeedbackNote = { id: string; name: string; rating: number; message: string; created_at: string };
export type FeedbackSummary = { count: number; average: number | null };

/** An owner quote for the landing page. place is the restaurant and city, such as "Spice Route, Pune". */
export type Testimonial = {
  id: string;
  quote: string;
  name: string;
  place: string | null;
  is_visible: boolean;
  sort_order: number;
};
export type PublicTestimonial = Pick<Testimonial, 'id' | 'quote' | 'name' | 'place'>;

/** Where a server setting's value comes from: saved in the admin panel, the server's .env, or the built-in default. */
export type SettingSource = 'admin' | 'env' | 'default';
/** Menu-scanning settings as the super admin sees them. Never carries the API key itself. */
export type GeminiSettingsView = {
  key: { hint: string | null; source: SettingSource };
  /** The .env file has a key, so removing the saved one keeps scanning on. */
  envHasKey: boolean;
  model: ModelSetting;
  fallbackModels: ModelSetting;
  lastChange: { at: string; by: string | null } | null;
};
/** saved is null when the admin panel has no value, and whenEmpty applies. */
export type ModelSetting = { saved: string | null; whenEmpty: string; whenEmptyFrom: Exclude<SettingSource, 'admin'> };
export type GeminiModelCheck = { model: string; ok: boolean; message: string; ms: number };

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };
