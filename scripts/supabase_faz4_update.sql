-- ============================================================================
-- Prodil Eğitim Portalı - Faz 4: Ödev, Duyuru Bandı & Canlı Sınıf Turnuvası
-- Supabase -> SQL Editor -> New query içine yapıştırıp "Run" deyin.
-- (Güvenli / idempotenttir; mevcut verileri silmez.)
-- ============================================================================

-- 1. Haftanın Görevi / Ödevi Tablosu
create table if not exists public.gorevler (
  id uuid primary key default gen_random_uuid(),
  baslik text not null,
  hedef_tur text not null default 'test_q',
  hedef_sayi integer not null default 50,
  son_tarih date default null,
  aktif boolean not null default true,
  created_by uuid references public.ogrenciler(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.gorevler enable row level security;

drop policy if exists "Gorevleri giris yapan herkes okur" on public.gorevler;
create policy "Gorevleri giris yapan herkes okur"
  on public.gorevler
  for select
  to authenticated
  using (true);

drop policy if exists "Yetkili gorev yonetir" on public.gorevler;
create policy "Yetkili gorev yonetir"
  on public.gorevler
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- 2. Kurum İçi Duyuru Bandı Tablosu (tek satır id = 1)
create table if not exists public.duyurular (
  id integer primary key default 1,
  mesaj text not null default '',
  aktif boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.duyurular (id, mesaj, aktif)
values (1, '', false)
on conflict (id) do nothing;

alter table public.duyurular enable row level security;

drop policy if exists "Duyuru herkese acik okunur" on public.duyurular;
create policy "Duyuru herkese acik okunur"
  on public.duyurular
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Yetkili duyuru gunceller" on public.duyurular;
create policy "Yetkili duyuru gunceller"
  on public.duyurular
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- 3. Akıllı Tahta Canlı Sınıf Turnuvası Tabloları
create table if not exists public.turnuvalar (
  kod text primary key,
  baslik text not null default 'Sınıf 60 Sn Turnuvası',
  seed integer not null,
  aktif boolean not null default true,
  created_by uuid references public.ogrenciler(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.turnuva_skorlari (
  id uuid primary key default gen_random_uuid(),
  kod text not null references public.turnuvalar(kod) on delete cascade,
  user_id uuid not null references public.ogrenciler(id) on delete cascade,
  score integer not null default 0,
  wrong integer not null default 0,
  created_at timestamptz not null default now(),
  unique (kod, user_id)
);

alter table public.turnuvalar enable row level security;
alter table public.turnuva_skorlari enable row level security;

drop policy if exists "Turnuvalari giris yapan okur" on public.turnuvalar;
create policy "Turnuvalari giris yapan okur"
  on public.turnuvalar
  for select
  to authenticated
  using (true);

drop policy if exists "Yetkili turnuva yonetir" on public.turnuvalar;
create policy "Yetkili turnuva yonetir"
  on public.turnuvalar
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "Turnuva skorlarini giris yapan okur" on public.turnuva_skorlari;
create policy "Turnuva skorlarini giris yapan okur"
  on public.turnuva_skorlari
  for select
  to authenticated
  using (true);

drop policy if exists "Ogrenci kendi turnuva skorunu yazar" on public.turnuva_skorlari;
create policy "Ogrenci kendi turnuva skorunu yazar"
  on public.turnuva_skorlari
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Ogrenci kendi turnuva skorunu gunceller" on public.turnuva_skorlari;
create policy "Ogrenci kendi turnuva skorunu gunceller"
  on public.turnuva_skorlari
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

do $$
begin
  alter publication supabase_realtime add table public.turnuva_skorlari;
exception when others then
  null;
end $$;

-- 4. RPC: Turnuva Canlı Podyum (Yetkili tam ad görür, öğrenci gizli/kısaltılmış ad görür)
create or replace function public.get_tournament_board(p_kod text)
returns table (
  user_id uuid,
  display_name text,
  avatar_preset text,
  avatar_url text,
  score integer,
  wrong integer,
  created_at timestamptz
)
language sql
security definer
stable
as $$
  select
    s.user_id,
    case
      when public.is_staff() then coalesce(nullif(trim(o.ad_soyad), ''), o.email)
      else public.mask_display_name(o.ad_soyad, o.takma_ad, o.liderlik_gorunur)
    end as display_name,
    coalesce(o.avatar_preset, 'owl') as avatar_preset,
    o.avatar_url,
    s.score,
    s.wrong,
    s.created_at
  from public.turnuva_skorlari s
  join public.ogrenciler o on o.id = s.user_id
  where s.kod = upper(trim(coalesce(p_kod, '')))
  order by s.score desc, s.wrong asc, s.created_at asc
  limit 100;
$$;

-- 5. API İzinleri
grant usage on schema public to anon, authenticated;
grant select on public.duyurular to anon, authenticated;
grant insert, update, delete on public.duyurular to authenticated;
grant select, insert, update, delete on public.gorevler to authenticated;
grant select, insert, update, delete on public.turnuvalar to authenticated;
grant select, insert, update on public.turnuva_skorlari to authenticated;
grant execute on function public.get_tournament_board(text) to authenticated;
