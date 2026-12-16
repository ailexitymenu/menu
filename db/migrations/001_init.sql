-- Booleans are 0/1. Timestamps are ISO 8601 text in UTC, so they sort and compare as strings.

create table restaurants (
  id text primary key,
  slug text not null unique check (slug not glob '*[^a-z0-9-]*' and length(slug) between 2 and 60),
  name text not null check (length(name) between 1 and 80),
  tagline text check (length(tagline) <= 140),
  logo_url text,
  theme_color text not null default '#12402F' check (length(theme_color) = 7),
  phone text,
  whatsapp text,
  instagram text,
  google_review_url text check (google_review_url like 'http://%' or google_review_url like 'https://%'),
  wifi_name text,
  wifi_password text,
  plan text not null default 'yearly' check (plan in ('yearly', 'lifetime')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  setup_paid integer not null default 0 check (setup_paid in (0, 1)),
  renewal_date text check (renewal_date is date(renewal_date)),
  renewals_paid integer not null default 0 check (renewals_paid >= 0),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) strict;

create table users (
  id text primary key,
  email text not null unique collate nocase,
  password_hash text not null,
  role text not null check (role in ('admin', 'owner')),
  restaurant_id text references restaurants (id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  check (role = 'admin' or restaurant_id is not null)
) strict;
create index users_restaurant_idx on users (restaurant_id);

-- Only a hash of the cookie is stored, so a leaked database cannot be used to sign in.
create table sessions (
  token_hash text primary key,
  user_id text not null references users (id) on delete cascade,
  expires_at text not null
) strict;
create index sessions_user_idx on sessions (user_id);

create table categories (
  id text primary key,
  restaurant_id text not null references restaurants (id) on delete cascade,
  name text not null check (length(name) between 1 and 60),
  sort_order integer not null default 0,
  unique (id, restaurant_id)
) strict;
create index categories_restaurant_idx on categories (restaurant_id, sort_order);

create table items (
  id text primary key,
  category_id text not null,
  restaurant_id text not null references restaurants (id) on delete cascade,
  name text not null check (length(name) between 1 and 100),
  description text check (length(description) <= 300),
  price real not null check (price >= 0),
  image_url text,
  is_veg integer not null default 1 check (is_veg in (0, 1)),
  is_available integer not null default 1 check (is_available in (0, 1)),
  is_special integer not null default 0 check (is_special in (0, 1)),
  sort_order integer not null default 0,
  -- An item can only sit in a category of the same restaurant.
  foreign key (category_id, restaurant_id) references categories (id, restaurant_id) on delete cascade
) strict;
create index items_restaurant_idx on items (restaurant_id, sort_order);
create index items_category_idx on items (category_id, restaurant_id);

create table scans (
  id integer primary key,
  restaurant_id text not null references restaurants (id) on delete cascade,
  scanned_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) strict;
create index scans_restaurant_time_idx on scans (restaurant_id, scanned_at);
