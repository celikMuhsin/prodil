-- ============================================================================
-- Prodil Eğitim Portalı - Faz 2: Öğrenci Profili, Avatar & Şifre (SQL)
-- Supabase -> SQL Editor -> New query içine yapıştırıp "Run" deyin.
-- (Güvenli / idempotenttir; mevcut verileri silmez.)
-- ============================================================================

-- 1. ogrenciler tablosuna profil ve avatar sütunlarını ekle
alter table public.ogrenciler
  add column if not exists avatar_preset text not null default 'owl',
  add column if not exists avatar_url text default null,
  add column if not exists takma_ad text not null default '',
  add column if not exists liderlik_gorunur boolean not null default true;

-- 2. Öğrencinin kendi profil alanlarını güncelleyebilmesi için RLS politikası
-- (rol, roller, yetkiler, aktif, bitis_tarihi alanları trigger ile korunmaya devam eder!)
drop policy if exists "Ogrenci kendi profilini gunceller" on public.ogrenciler;
create policy "Ogrenci kendi profilini gunceller"
  on public.ogrenciler
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- 3. Trigger güncellemesi: Öğrenci kendi email veya notlar alanını değiştiremesin
create or replace function public.protect_super_admin_and_roles()
returns trigger
language plpgsql
security definer
as $$
declare
  old_is_super boolean;
  new_is_super boolean;
begin
  if auth.uid() is null then
    return new;
  end if;

  old_is_super := (old.rol = 'super_admin' or 'super_admin' = any(coalesce(old.roller, array[]::text[])));
  new_is_super := (new.rol = 'super_admin' or 'super_admin' = any(coalesce(new.roller, array[]::text[])));

  if old_is_super then
    if not public.is_super_admin() then
      raise exception 'Baş Sistem Yöneticisi hesabı değiştirilemez.';
    end if;
    if not new_is_super then
      raise exception 'Baş Sistem Yöneticisi rolü uygulama içinden kaldırılamaz.';
    end if;
  end if;

  if (not old_is_super) and new_is_super and (not public.is_super_admin()) then
    raise exception 'super_admin rolünü yalnızca Baş Sistem Yöneticisi atayabilir.';
  end if;

  if (new.email is distinct from old.email) and (not public.is_super_admin()) then
    raise exception 'E-posta adresi bu ekrandan değiştirilemez.';
  end if;

  if (new.notlar is distinct from old.notlar) and (not public.is_staff()) then
    raise exception 'Yönetici notlarını değiştirme izniniz yok.';
  end if;

  if (new.rol is distinct from old.rol)
     or (new.roller is distinct from old.roller)
     or (new.yetkiler is distinct from old.yetkiler) then
    if not public.has_perm('rol_yonet') then
      raise exception 'Rol ve yetki değiştirme izniniz yok.';
    end if;
  end if;

  if (new.aktif is distinct from old.aktif)
     or (new.bitis_tarihi is distinct from old.bitis_tarihi) then
    if not public.has_perm('ogrenci_onayla') then
      raise exception 'Öğrenci onaylama/kilitleme izniniz yok.';
    end if;
  end if;

  return new;
end;
$$;

-- 4. Profil fotoğrafları için 'avatars' Storage Bucket (maks 150 KB, sadece görsel)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 153600, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = true,
      file_size_limit = 153600,
      allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

-- 5. Storage RLS Politikaları (herkes görebilir, herkes sadece KENDİ klasörüne yükleyebilir)
drop policy if exists "Avatarlar herkese acik okunur" on storage.objects;
create policy "Avatarlar herkese acik okunur"
  on storage.objects
  for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Kullanici kendi avatarini yukler" on storage.objects;
create policy "Kullanici kendi avatarini yukler"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Kullanici kendi avatarini gunceller" on storage.objects;
create policy "Kullanici kendi avatarini gunceller"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Kullanici kendi avatarini siler" on storage.objects;
create policy "Kullanici kendi avatarini siler"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

grant usage on schema public to anon, authenticated;
grant select, update on public.ogrenciler to authenticated;
