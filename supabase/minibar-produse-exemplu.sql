-- OPȚIONAL: produse și prețuri EXEMPLU, pentru test. Se rulează de mână în SQL Editor; în producție lista reală
-- se introduce din pagina de administrare.
insert into public.minibar_products (id, name, description, category, price_bani, stock, low_stock_threshold, sort_order) values
  ('p1', 'Fetească Regală, alb sec', 'Sticlă 750 ml, podgorie din Transilvania', 'vinuri', 8500, 6, 2, 1),
  ('p2', 'Fetească Neagră, roșu sec', 'Sticlă 750 ml, corpolent, cu note de prune', 'vinuri', 9500, 6, 2, 2),
  ('p3', 'Rosé sec', 'Sticlă 750 ml, proaspăt și fructat', 'vinuri', 8900, 4, 2, 3),
  ('p4', 'Spumant brut', 'Sticlă 750 ml, metodă tradițională', 'vinuri', 12000, 4, 2, 4),
  ('p5', 'Șampanie brut', 'Sticlă 750 ml, pentru ocazii speciale', 'vinuri', 39000, 2, 1, 5),
  ('p6', 'Bere artizanală IPA', 'Sticlă 330 ml, berărie locală din Sibiu', 'bere', 1800, 12, 4, 6),
  ('p7', 'Bere artizanală lager', 'Sticlă 330 ml, berărie locală din Sibiu', 'bere', 1600, 12, 4, 7),
  ('p8', 'Pachet beri locale', '4 × 330 ml, selecția casei', 'bere', 6000, 3, 1, 8),
  ('p9', 'Cold brew specialty', 'Sticlă 250 ml, extracție la rece 16 ore', 'cafea-ceai', 1950, 8, 3, 9),
  ('p10', 'Cafea boabe specialty', 'Pungă 250 g, prăjitorie locală, de luat acasă', 'cafea-ceai', 6500, 4, 2, 10),
  ('p11', 'Ceai premium', 'Cutie cu 15 pliculețe, amestec de plante', 'cafea-ceai', 3200, 5, 2, 11),
  ('p12', 'Apă plată', 'Sticlă 500 ml', 'apa-sucuri', 750, 20, 6, 12),
  ('p13', 'Apă minerală', 'Sticlă 500 ml', 'apa-sucuri', 750, 20, 6, 13),
  ('p14', 'Suc natural de mere', 'Sticlă 250 ml, presat la rece, fără zahăr adăugat', 'apa-sucuri', 1250, 10, 3, 14),
  ('p15', 'Limonadă artizanală', 'Sticlă 330 ml, cu mentă', 'apa-sucuri', 1400, 10, 3, 15),
  ('p16', 'Mix de nuci și fructe uscate', 'Pungă 80 g', 'snacks', 1600, 10, 3, 16),
  ('p17', 'Chipsuri artizanale', 'Pungă 100 g, cu sare de mare', 'snacks', 1450, 10, 3, 17),
  ('p18', 'Biscuiți sărați cu brânză', 'Cutie 90 g', 'snacks', 1300, 2, 3, 18),
  ('p19', 'Ciocolată neagră 70%', 'Tabletă 80 g', 'ciocolata', 2200, 8, 3, 19),
  ('p20', 'Ciocolată cu lapte și alune', 'Tabletă 80 g', 'ciocolata', 2200, 8, 3, 20),
  ('p21', 'Praline artizanale', 'Cutie cu 6 bucăți', 'ciocolata', 3800, 5, 2, 21);
