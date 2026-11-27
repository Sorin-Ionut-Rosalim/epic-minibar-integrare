-- Produsele, prețurile (cu TVA inclus) și stocul de pornire din meniul Epic Minibar. Se rulează o dată, în SQL
-- Editor; după aceea totul se editează din pagina de administrare.
-- Variantele de pe aceeași linie din meniu (apă plată/minerală, Coca Cola/Zero, Jidvei alb/rosé) sunt produse
-- separate, ca stocul să se țină pe fiecare.
-- Cota de TVA (vat_percent) e PROPUSĂ, de confirmat cu contabilul: 11% apa, 21% restul (băuturi cu zahăr, alcool).
insert into public.minibar_products
  (id, name, description, category, price_bani, vat_percent, stock, low_stock_threshold, sort_order)
values
  ('p1', 'Apă plată', '500 ml', 'soft-drinks', 800, 11, 12, 4, 1),
  ('p2', 'Apă minerală', '500 ml', 'soft-drinks', 800, 11, 12, 4, 2),
  ('p3', 'Coca Cola', '330 ml', 'soft-drinks', 1000, 21, 12, 3, 3),
  ('p4', 'Coca Cola Zero', '330 ml', 'soft-drinks', 1000, 21, 12, 3, 4),
  ('p5', 'Fanta', '330 ml', 'soft-drinks', 1000, 21, 12, 2, 5),
  ('p6', 'Sprite', '330 ml', 'soft-drinks', 1000, 21, 12, 2, 6),
  ('p7', 'Santal', '250 ml', 'soft-drinks', 1000, 21, 24, 2, 7),
  ('p8', 'Aqua Carpatica flavours', '330 ml', 'soft-drinks', 1200, 21, 48, 2, 8),
  ('p9', 'Ciucaș', '330 ml', 'bere', 1000, 21, 24, 3, 9),
  ('p10', 'Heineken', '330 ml', 'bere', 1500, 21, 24, 3, 10),
  ('p11', 'Corona', '355 ml', 'bere', 1800, 21, 24, 2, 11),
  ('p12', 'Jidvei Tezaur alb', '750 ml', 'vin', 8000, 21, 3, 1, 12),
  ('p13', 'Jidvei Tezaur rosé', '750 ml', 'vin', 8000, 21, 3, 1, 13),
  ('p14', 'Purcari roșu', '750 ml', 'vin', 8000, 21, 3, 1, 14),
  ('p15', 'Vodka', '200 ml', 'spirtoase', 5000, 21, 3, 1, 15),
  ('p16', 'Whiskey', '200 ml', 'spirtoase', 5000, 21, 2, 1, 16),
  ('p17', 'Jägermeister', '200 ml', 'spirtoase', 5000, 21, 3, 1, 17);

-- Numele în engleză și germană, doar unde diferă de cel românesc (mărcile rămân la fel).
update public.minibar_products set name_en = 'Still water', name_de = 'Stilles Wasser' where id = 'p1';
update public.minibar_products set name_en = 'Sparkling water', name_de = 'Mineralwasser' where id = 'p2';
update public.minibar_products set name_en = 'Jidvei Tezaur white', name_de = 'Jidvei Tezaur weiß' where id = 'p12';
update public.minibar_products set name_en = 'Purcari red', name_de = 'Purcari rot' where id = 'p14';
