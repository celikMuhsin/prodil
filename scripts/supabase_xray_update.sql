-- ============================================================================
-- Prodil ÖSYM Kelime Radarı - Öğrenci "Tam Röntgen" SQL Güncellemesi
-- Supabase -> SQL Editor -> New query içine yapıştırıp "Run" deyin.
-- (Güvenli / idempotenttir; mevcut verileri silmez.)
-- ============================================================================

-- 1. ogrenci_ilerleme tablosuna detaylı röntgen sütunlarını ekle
alter table public.ogrenci_ilerleme
  add column if not exists stats jsonb not null default '{}'::jsonb,
  add column if not exists last_active_at timestamptz default now();

-- 2. API erişim iznini teyit et (RLS kuralları güvenliği korumaya devam eder)
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.ogrenci_ilerleme to authenticated;
