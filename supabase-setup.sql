create table if not exists public.product_prices (
  product_id text primary key,
  price numeric(10, 2) check (price is null or price >= 0),
  unit text not null default 'kg' check (char_length(unit) between 1 and 30),
  updated_at timestamptz not null default now()
);

alter table public.product_prices enable row level security;
grant select on public.product_prices to anon, authenticated;
grant update on public.product_prices to authenticated;

drop policy if exists "Anyone can read product prices" on public.product_prices;
create policy "Anyone can read product prices"
  on public.product_prices for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can update product prices" on public.product_prices;
create policy "Admins can update product prices"
  on public.product_prices for update
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop trigger if exists set_product_prices_updated_at on public.product_prices;
create or replace function public.set_product_prices_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_product_prices_updated_at
  before update on public.product_prices
  for each row execute function public.set_product_prices_updated_at();

update public.product_prices as old_price
set product_id = 'kuru-kahve'
where old_price.product_id = 'kuru-kayisi'
  and not exists (
    select 1 from public.product_prices where product_id = 'kuru-kahve'
  );

update public.product_prices as old_price
set product_id = 'kuru-meyve-cesitleri'
where old_price.product_id = 'paylasmalik'
  and not exists (
    select 1 from public.product_prices where product_id = 'kuru-meyve-cesitleri'
  );

insert into public.product_prices (product_id, price, unit)
values
  ('antep-fistigi', null, 'kg'),
  ('siirt-fistigi', null, 'kg'),
  ('badem', null, 'kg'),
  ('badem-sekeri', null, 'kg'),
  ('dakota-cekirdek', null, 'kg'),
  ('kabak-cekirdegi', null, 'kg'),
  ('yer-fistigi', null, 'kg'),
  ('findik', null, 'kg'),
  ('kuru-kahve', null, 'kg'),
  ('kaju', null, 'kg'),
  ('hurma', null, 'kg'),
  ('kuru-meyve-cesitleri', null, 'kg'),
  ('ceviz', null, 'kg'),
  ('leblebi', null, 'kg'),
  ('kuru-kayisi', null, 'kg'),
  ('kuru-incir', null, 'kg'),
  ('kuru-uzum', null, 'kg'),
  ('kuru-erik', null, 'kg'),
  ('karisik-kuruyemis', null, 'kg'),
  ('lokum-cesitleri', null, 'kg'),
  ('bakliyat-cesitleri', null, 'kg'),
  ('baharat-cesitleri', null, 'kg')
on conflict (product_id) do nothing;

-- Yönetici hesabı oluşturulduktan sonra aşağıdaki sorgudaki e-posta adresini
-- değiştirmelisiniz. Bu sorguyu Supabase SQL Editor'de ayrı olarak çalıştırın.
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- where email = 'yonetici@example.com';
