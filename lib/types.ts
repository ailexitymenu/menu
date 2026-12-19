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

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };
