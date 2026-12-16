-- A fuller Demo Cafe with real dish photos. Replaces only the four starter categories and the dishes inside them.
delete from categories
where restaurant_id = '00000000-0000-4000-8000-000000000001'
  and id between '00000000-0000-4000-8000-000000000011' and '00000000-0000-4000-8000-000000000014';

update restaurants set tagline = 'Chai, chaat and Indian classics, all day'
where id = '00000000-0000-4000-8000-000000000001' and tagline = 'Chai, small plates and slow evenings';

with v (n, name, sort_order) as (values
  ('21', 'Hot Drinks', 1), ('22', 'Cold Drinks', 2), ('23', 'Small Plates', 3),
  ('24', 'Mains', 4), ('25', 'Rice & Breads', 5), ('26', 'Desserts', 6)
)
insert into categories (id, restaurant_id, name, sort_order)
select '00000000-0000-4000-8000-0000000000' || n, r.id, v.name, v.sort_order
from v join restaurants r on r.id = '00000000-0000-4000-8000-000000000001';

with v (n, cat, name, description, price, image, is_veg, is_available, is_special, sort_order) as (values
  ('201', '21', 'Masala Chai', 'Assam tea simmered with ginger, cardamom and clove', 40, 'chai', 1, 1, 1, 1),
  ('202', '21', 'Filter Coffee', 'South Indian decoction with frothed milk', 60, 'coffee', 1, 1, 0, 2),
  ('203', '21', 'Hot Chocolate', 'Dark cocoa with marshmallows and chocolate sauce', 120, 'chocolate', 1, 1, 0, 3),
  ('204', '22', 'Mango Lassi', 'Thick curd blended with ripe mango', 110, 'lassi', 1, 1, 1, 1),
  ('205', '22', 'Iced Coffee', 'Chilled coffee with milk over ice', 130, 'coldcoffee', 1, 1, 0, 2),
  ('206', '22', 'Mint Lime Soda', 'Fresh lime, mint and soda over ice', 70, 'limesoda', 1, 1, 0, 3),
  ('207', '23', 'Samosa', 'Crisp pastry with spiced potato and peas, served with chutney', 90, 'samosa', 1, 1, 0, 1),
  ('208', '23', 'Paneer Tikka', 'Charred cottage cheese with peppers and mint chutney', 220, 'paneer', 1, 1, 1, 2),
  ('209', '23', 'Vada Pav', 'Potato fritter in a soft bun with dry garlic chutney', 50, 'vadapav', 1, 1, 0, 3),
  ('210', '23', 'Pani Puri', 'Crisp puris with spiced potato and tangy mint water', 70, 'panipuri', 1, 1, 0, 4),
  ('211', '23', 'Chicken 65', 'Crisp fried chicken with curry leaves and red chilli', 240, 'chicken65', 0, 1, 0, 5),
  ('212', '24', 'Masala Dosa', 'Crisp rice crepe, potato filling, sambar and chutneys', 130, 'dosa', 1, 1, 0, 1),
  ('213', '24', 'Pav Bhaji', 'Buttery mashed vegetables with toasted pav', 150, 'pavbhaji', 1, 1, 1, 2),
  ('214', '24', 'Chole Bhature', 'Spiced chickpeas with puffed fried bread', 170, 'cholebhature', 1, 1, 0, 3),
  ('215', '24', 'Dal Makhani', 'Black lentils simmered slowly with butter and cream', 210, 'dalmakhani', 1, 1, 0, 4),
  ('216', '24', 'Butter Chicken', 'Tandoori chicken in a tomato and butter gravy', 320, 'butterchicken', 0, 1, 1, 5),
  ('217', '24', 'Veg Burger', 'Vegetable patty, lettuce, tomato and house sauce', 150, 'burger', 1, 0, 0, 6),
  ('218', '25', 'Chicken Biryani', 'Basmati rice layered with spiced chicken', 280, 'biryani', 0, 1, 1, 1),
  ('219', '25', 'Naan', 'Soft leavened bread from the tandoor', 50, 'naan', 1, 1, 0, 2),
  ('220', '26', 'Gulab Jamun', 'Warm milk dumplings in rose syrup', 80, 'gulabjamun', 1, 1, 1, 1),
  ('221', '26', 'Rasmalai', 'Soft paneer discs in saffron milk', 110, 'rasmalai', 1, 1, 0, 2),
  ('222', '26', 'Choco Lava Cake', 'Molten chocolate cake with vanilla ice cream', 160, 'lavacake', 1, 1, 0, 3),
  ('223', '26', 'Pista Kulfi', 'Slow-reduced milk frozen with pistachio', 90, 'kulfi', 1, 1, 0, 4)
)
insert into items
  (id, category_id, restaurant_id, name, description, price, image_url, is_veg, is_available, is_special, sort_order)
select '00000000-0000-4000-8000-000000000' || n, '00000000-0000-4000-8000-0000000000' || cat, r.id,
       v.name, v.description, v.price, '/demo/' || v.image || '.webp', v.is_veg, v.is_available, v.is_special, v.sort_order
from v join restaurants r on r.id = '00000000-0000-4000-8000-000000000001';
