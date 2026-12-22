-- Owner quotes in "What owners say" on the landing page. The super admin manages them in the admin panel.
-- Hidden ones stay saved, so a quote can be taken down for a while and shown again later.
create table testimonials (
  id text primary key,
  quote text not null check (length(quote) between 1 and 400),
  name text not null check (length(name) between 1 and 60),
  place text check (length(place) <= 80),
  is_visible integer not null default 1 check (is_visible in (0, 1)),
  sort_order integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) strict;
create index testimonials_order_idx on testimonials (sort_order);
