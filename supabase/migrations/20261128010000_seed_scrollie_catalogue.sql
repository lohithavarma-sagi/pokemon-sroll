-- Scrollie catalogue (keep in sync with src/data/creatures.json).
-- Data only: no schema changes. Names are temporary until final names are chosen.

insert into public.creatures (id, name, rarity, element, image, description) values
  ('fox', 'Fox', 'common', '', '/assets/creatures/fox.png', ''),
  ('jellyfish', 'Jellyfish', 'common', '', '/assets/creatures/jellyfish.png', ''),
  ('spiral', 'Spiral', 'common', '', '/assets/creatures/spiral.png', ''),
  ('christmas-tree', 'Christmas Tree', 'uncommon', '', '/assets/creatures/christmas-tree.png', ''),
  ('penguin', 'Penguin', 'uncommon', '', '/assets/creatures/penguin.png', ''),
  ('rainbow', 'Rainbow', 'rare', '', '/assets/creatures/rainbow.png', ''),
  ('saturn', 'Saturn', 'rare', '', '/assets/creatures/saturn.png', '')
on conflict (id) do update set
  name = excluded.name, rarity = excluded.rarity, element = excluded.element,
  image = excluded.image, description = excluded.description;
