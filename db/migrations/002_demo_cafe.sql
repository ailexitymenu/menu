-- Demo restaurant linked from the landing page at /m/demo-cafe.
insert into restaurants
  (id, slug, name, tagline, logo_url, theme_color, phone, whatsapp, instagram, google_review_url, wifi_name, wifi_password, plan, renewal_date)
values
  ('00000000-0000-4000-8000-000000000001', 'demo-cafe', 'Demo Cafe', 'Chai, small plates and slow evenings',
   '/demo/logo.svg', '#5B2A4E', '+910000000000', '910000000000', 'instagram', 'https://www.google.com/maps',
   'DemoCafe_Guest', 'chai1234', 'yearly', date('now', '+1 year'));

insert into categories (id, restaurant_id, name, sort_order) values
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', 'Hot Drinks', 1),
  ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001', 'Small Plates', 2),
  ('00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000001', 'Mains', 3),
  ('00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000001', 'Desserts', 4);

with v (n, cat, name, description, price, image, is_veg, is_available, is_special, sort_order) as (values
  ('101', '11', 'Masala Chai', 'Assam tea simmered with ginger, cardamom and clove', 40, 'chai', 1, 1, 1, 1),
  ('102', '11', 'Filter Coffee', 'South Indian decoction with frothed milk', 60, 'coffee', 1, 1, 0, 2),
  ('103', '11', 'Hot Chocolate', 'Dark cocoa, whole milk and a marshmallow or two', 120, 'chocolate', 1, 1, 0, 3),
  ('104', '12', 'Samosa Chaat', 'Crushed samosa, chole, curd and tamarind chutney', 90, 'samosa', 1, 1, 0, 1),
  ('105', '12', 'Paneer Tikka', 'Charred cottage cheese with peppers and mint chutney', 220, 'paneer', 1, 1, 1, 2),
  ('106', '12', 'Chicken 65', 'Crisp fried chicken with curry leaves and red chilli', 240, 'chicken65', 0, 1, 0, 3),
  ('107', '13', 'Masala Dosa', 'Crisp rice crepe, potato filling, sambar and chutneys', 130, 'dosa', 1, 1, 0, 1),
  ('108', '13', 'Butter Chicken', 'Tandoori chicken in a tomato and butter gravy', 320, 'butterchicken', 0, 1, 1, 2),
  ('109', '13', 'Aloo Tikki Burger', 'Spiced potato patty, onion and house sauce', 150, 'burger', 1, 0, 0, 3),
  ('110', '14', 'Gulab Jamun', 'Two warm milk dumplings in rose syrup', 80, 'gulabjamun', 1, 1, 0, 1),
  ('111', '14', 'Walnut Brownie', 'Fudgy square served warm with vanilla ice cream', 140, 'brownie', 1, 1, 0, 2),
  ('112', '14', 'Mango Kulfi', 'Slow-reduced milk frozen with Alphonso mango', 90, 'kulfi', 1, 1, 0, 3)
)
insert into items
  (id, category_id, restaurant_id, name, description, price, image_url, is_veg, is_available, is_special, sort_order)
select '00000000-0000-4000-8000-000000000' || n, '00000000-0000-4000-8000-0000000000' || cat,
       '00000000-0000-4000-8000-000000000001', name, description, price, '/demo/' || image || '.svg',
       is_veg, is_available, is_special, sort_order
from v;
