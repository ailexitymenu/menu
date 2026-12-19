-- Notes guests pin to a restaurant's feedback board. They are public; the owner can delete any of them.
create table feedback (
  id text primary key,
  restaurant_id text not null references restaurants (id) on delete cascade,
  name text not null check (length(name) between 1 and 40),
  rating integer not null check (rating between 1 and 5),
  message text not null check (length(message) between 1 and 300),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) strict;
create index feedback_restaurant_time_idx on feedback (restaurant_id, created_at);
