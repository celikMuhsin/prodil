-- ============================================================================
-- Prodil ÖSYM Kelime Radarı - Supabase Kurulum SQL (Adım 2)
-- Bu kodun tamamını Supabase -> SQL Editor içine yapıştırıp "Run" deyin.
-- ============================================================================

-- 1. Öğrenci Yetki Tablosu
create table if not exists public.ogrenciler (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  ad_soyad text default '',
  aktif boolean not null default false,
  bitis_tarihi timestamptz default null,
  notlar text default '',
  created_at timestamptz not null default now()
);

-- 2. Öğrenci Kelime İlerleme Tablosu (ydtKnown senkronizasyonu)
create table if not exists public.ogrenci_ilerleme (
  user_id uuid primary key references auth.users(id) on delete cascade,
  known_words jsonb not null default '{}'::jsonb,
  known_count integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 3. RLS (Satır Bazlı Güvenlik) Aktifleştir
alter table public.ogrenciler enable row level security;
alter table public.ogrenci_ilerleme enable row level security;

-- 4. Aktif Yetkili Öğrenci Kontrol Fonksiyonu
create or replace function public.is_active_student()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.ogrenciler
    where id = auth.uid()
      and aktif = true
      and (bitis_tarihi is null or bitis_tarihi > now())
  );
$$;

-- 5. Öğrenciler Tablosu Güvenlik Kuralları
-- Öğrenci sadece KENDİ yetki bilgisini okuyabilir; değiştiremez (sadece siz panelden değiştirebilirsiniz).
drop policy if exists "Ogrenci kendi kaydini okur" on public.ogrenciler;
create policy "Ogrenci kendi kaydini okur"
  on public.ogrenciler
  for select
  to authenticated
  using (id = auth.uid());

-- 6. İlerleme Tablosu Güvenlik Kuralları
-- Öğrenci sadece kendi kelime ilerlemesini okuyup güncelleyebilir.
drop policy if exists "Ogrenci kendi ilerlemesini okur" on public.ogrenci_ilerleme;
create policy "Ogrenci kendi ilerlemesini okur"
  on public.ogrenci_ilerleme
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Ogrenci kendi ilerlemesini ekler" on public.ogrenci_ilerleme;
create policy "Ogrenci kendi ilerlemesini ekler"
  on public.ogrenci_ilerleme
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Ogrenci kendi ilerlemesini gunceller" on public.ogrenci_ilerleme;
create policy "Ogrenci kendi ilerlemesini gunceller"
  on public.ogrenci_ilerleme
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 7. Yeni Kullanıcı Eklendiğinde Otomatik ogrenciler Tablosuna Düşsün (varsayılan aktif=false)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.ogrenciler (id, email, ad_soyad, aktif)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'ad_soyad', ''),
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 8. Kilitli Kelime Paketi için Özel (Private) Storage Bucket Oluştur
insert into storage.buckets (id, name, public)
values ('premium-data', 'premium-data', false)
on conflict (id) do update set public = false;

-- 9. Storage Güvenlik Kuralı: Sadece AKTİF ve SÜRESİ DOLMAMIŞ öğrenciler indirebilir!
drop policy if exists "Sadece aktif ogrenciler premium veriyi indirir" on storage.objects;
create policy "Sadece aktif ogrenciler premium veriyi indirir"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'premium-data'
    and public.is_active_student()
  );
