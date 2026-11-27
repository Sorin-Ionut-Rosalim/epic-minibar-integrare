-- Numele produselor în engleză și germană, pentru pagina oaspetelui (selectorul ro / en / de).
-- Opționale: dacă lipsesc, se arată numele românesc. Pe comandă și la NETOPIA rămâne numele românesc.
alter table public.minibar_products
  add column name_en text check (name_en is null or length(trim(name_en)) > 0),
  add column name_de text check (name_de is null or length(trim(name_de)) > 0);
