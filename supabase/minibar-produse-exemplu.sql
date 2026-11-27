-- Produsele și prețurile din meniul Epic Minibar. Se rulează o dată, în SQL Editor; după aceea se editează din
-- pagina de administrare. Stocurile de pornire sunt PROVIZORII: se pun cele reale din admin.
-- Variantele de pe aceeași linie din meniu (apă plată/minerală, Coca Cola/Zero, Jidvei alb/rosé) sunt produse
-- separate, ca stocul să se țină pe fiecare.
insert into public.minibar_products (id, name, description, category, price_bani, stock, low_stock_threshold, sort_order) values
  ('p1', 'Apă plată', '500 ml', 'soft-drinks', 800, 12, 4, 1),
  ('p2', 'Apă minerală', '500 ml', 'soft-drinks', 800, 12, 4, 2),
  ('p3', 'Coca Cola', '330 ml', 'soft-drinks', 1000, 10, 3, 3),
  ('p4', 'Coca Cola Zero', '330 ml', 'soft-drinks', 1000, 10, 3, 4),
  ('p5', 'Fanta', '330 ml', 'soft-drinks', 1000, 6, 2, 5),
  ('p6', 'Sprite', '330 ml', 'soft-drinks', 1000, 6, 2, 6),
  ('p7', 'Santal', '250 ml', 'soft-drinks', 1000, 6, 2, 7),
  ('p8', 'Aqua Carpatica flavours', '330 ml', 'soft-drinks', 1200, 6, 2, 8),
  ('p9', 'Ciucaș', '330 ml', 'bere', 1000, 10, 3, 9),
  ('p10', 'Heineken', '330 ml', 'bere', 1500, 10, 3, 10),
  ('p11', 'Corona', '355 ml', 'bere', 1800, 6, 2, 11),
  ('p12', 'Jidvei Tezaur alb', '750 ml', 'vin', 8000, 3, 1, 12),
  ('p13', 'Jidvei Tezaur rosé', '750 ml', 'vin', 8000, 3, 1, 13),
  ('p14', 'Purcari roșu', '750 ml', 'vin', 8000, 3, 1, 14),
  ('p15', 'Vodka', '200 ml', 'spirtoase', 4000, 2, 1, 15),
  ('p16', 'Whiskey', '200 ml', 'spirtoase', 4000, 2, 1, 16),
  ('p17', 'Jägermeister', '200 ml', 'spirtoase', 4000, 1, 1, 17);
