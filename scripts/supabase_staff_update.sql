-- ============================================================================
-- Prodil ÖSYM Kelime Radarı - Personel / Yönetim Paneli SQL Güncellemesi
-- Supabase -> SQL Editor içine yapıştırıp "Run" deyin.
-- NOT: En alttaki kendi e-posta adresinizi yazıp personel yetkisi verin.
-- ============================================================================

-- 0. API Erişim İzinleri (RLS kuralları güvenliği korumaya devam eder)
grant usage on schema public to anon, authenticated;
grant select, update on public.ogrenciler to authenticated;
grant select, insert, update on public.ogrenci_ilerleme to authenticated;

-- 1. ogrenciler tablosuna 'rol' sütunu ekle ('ogrenci' veya 'personel')
alter table public.ogrenciler
  add column if not exists rol text not null default 'ogrenci';

-- 2. Personel kontrol fonksiyonu
create or replace function public.is_staff()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.ogrenciler
    where id = auth.uid()
      and rol = 'personel'
  );
$$;

-- 3. Personel tüm öğrencileri okuyabilsin ve güncelleyebilsin (aktif, bitis_tarihi, notlar, ad_soyad)
drop policy if exists "Personel tum ogrencileri okur" on public.ogrenciler;
create policy "Personel tum ogrencileri okur"
  on public.ogrenciler
  for select
  to authenticated
  using (public.is_staff());

drop policy if exists "Personel ogrenci gunceller" on public.ogrenciler;
create policy "Personel ogrenci gunceller"
  on public.ogrenciler
  for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- 4. Personel öğrencilerin kelime ilerlemesini (known_count) görebilsin
drop policy if exists "Personel ilerlemeleri okur" on public.ogrenci_ilerleme;
create policy "Personel ilerlemeleri okur"
  on public.ogrenci_ilerleme
  for select
  to authenticated
  using (public.is_staff());

-- 5. KENDİ HESABINIZA PERSONEL YETKİSİ VERİN:
-- (Aşağıdaki e-postayı kendi giriş yaptığınız e-postayla değiştirip çalıştırabilirsiniz,
--  veya Table Editor -> ogrenciler tablosundan rol sütununu 'personel' yapabilirsiniz.)
update public.ogrenciler
set rol = 'personel', aktif = true
where email = 'muhsincelik1@gmail.com';
