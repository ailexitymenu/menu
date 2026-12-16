-- Matches Demo Cafe to the black and orange theme, unless its colour was already changed.
update restaurants set theme_color = '#171717'
where id = '00000000-0000-4000-8000-000000000001' and theme_color = '#5B2A4E';
