-- Server settings the super admin changes in the admin panel, such as the menu-scanning AI key.
-- A missing row means the value comes from the server's .env, or the built-in default.
create table settings (
  key text primary key,
  value text not null,
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_by text
) strict;
