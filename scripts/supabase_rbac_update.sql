-- ============================================================================
-- Prodil Eğitim Portalı - Çoklu Rol & Onay Kutulu Yetki Sistemi (RBAC)
-- Supabase -> SQL Editor -> New query içine yapıştırıp "Run" deyin.
-- (Güvenli / idempotenttir; mevcut verileri silmez.)
-- ============================================================================

-- 1. ogrenciler tablosuna çoklu rol (roller) ve ince yetki (yetkiler) sütunları ekle
alter table public.ogrenciler
  add column if not exists roller text[] not null default array['ogrenci']::text[],
  add column if not exists yetkiler jsonb not null default '{}'::jsonb;

-- 2. Mevcut hesapları doldur: Baş Sistem Yöneticisi = muhsincelik1@gmail.com
update public.ogrenciler
set
  rol = 'super_admin',
  roller = array['super_admin']::text[],
  aktif = true,
  yetkiler = '{"ogrenci_onayla":true,"rontgen_gor":true,"sinif_tuzaklari":true,"duello_gor":true,"rol_yonet":true}'::jsonb
where lower(email) = 'muhsincelik1@gmail.com';

-- Diğer mevcut personel hesaplarına varsayılan personel rolleri/yetkileri
update public.ogrenciler
set
  roller = array['personel']::text[],
  yetkiler = '{"ogrenci_onayla":true,"rontgen_gor":true,"sinif_tuzaklari":true,"duello_gor":true,"rol_yonet":false}'::jsonb
where rol = 'personel'
  and lower(email) <> 'muhsincelik1@gmail.com'
  and (roller is null or roller = array['ogrenci']::text[]);

-- 3. Yardımcı Yetki Fonksiyonları
create or replace function public.is_super_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.ogrenciler
    where id = auth.uid()
      and (rol = 'super_admin' or 'super_admin' = any(coalesce(roller, array[]::text[])))
  );
$$;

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
      and (
        rol in ('super_admin', 'admin', 'ogretmen', 'personel')
        or coalesce(roller, array[]::text[]) && array['super_admin', 'admin', 'ogretmen', 'personel']::text[]
      )
  );
$$;

create or replace function public.has_perm(p text)
returns boolean
language sql
security definer
stable
as $$
  select
    public.is_super_admin()
    or exists (
      select 1
      from public.ogrenciler
      where id = auth.uid()
        and (
          rol in ('admin', 'ogretmen', 'personel')
          or coalesce(roller, array[]::text[]) && array['admin', 'ogretmen', 'personel']::text[]
        )
        and coalesce((yetkiler->>p)::boolean, false) = true
    );
$$;

-- 4. Baş Sistem Yöneticisi ve Rol Değişiklik Koruma Trigger'ı
create or replace function public.protect_super_admin_and_roles()
returns trigger
language plpgsql
security definer
as $$
declare
  old_is_super boolean;
  new_is_super boolean;
begin
  -- Supabase SQL Editor / service_role üzerinden yapılan işlemlere izin ver
  if auth.uid() is null then
    return new;
  end if;

  old_is_super := (old.rol = 'super_admin' or 'super_admin' = any(coalesce(old.roller, array[]::text[])));
  new_is_super := (new.rol = 'super_admin' or 'super_admin' = any(coalesce(new.roller, array[]::text[])));

  -- Baş Sistem Yöneticisi hesabını başkası değiştiremez ve kendi super_admin rolü kazayla silinemez
  if old_is_super then
    if not public.is_super_admin() then
      raise exception 'Baş Sistem Yöneticisi hesabı değiştirilemez.';
    end if;
    if not new_is_super then
      raise exception 'Baş Sistem Yöneticisi rolü uygulama içinden kaldırılamaz.';
    end if;
  end if;

  -- Baş Sistem Yöneticisi dışındaki kimse super_admin rolü atayamaz
  if (not old_is_super) and new_is_super and (not public.is_super_admin()) then
    raise exception 'super_admin rolünü yalnızca Baş Sistem Yöneticisi atayabilir.';
  end if;

  -- Rol veya yetki değişikliği için rol_yonet izni şart
  if (new.rol is distinct from old.rol)
     or (new.roller is distinct from old.roller)
     or (new.yetkiler is distinct from old.yetkiler) then
    if not public.has_perm('rol_yonet') then
      raise exception 'Rol ve yetki değiştirme izniniz yok.';
    end if;
  end if;

  -- Aktiflik veya bitiş tarihi değişikliği için ogrenci_onayla izni şart
  if (new.aktif is distinct from old.aktif)
     or (new.bitis_tarihi is distinct from old.bitis_tarihi) then
    if not public.has_perm('ogrenci_onayla') then
      raise exception 'Öğrenci onaylama/kilitleme izniniz yok.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_super_admin_and_roles on public.ogrenciler;
create trigger trg_protect_super_admin_and_roles
  before update on public.ogrenciler
  for each row execute procedure public.protect_super_admin_and_roles();

-- 5. API erişim izinlerini teyit et
grant usage on schema public to anon, authenticated;
grant select, update on public.ogrenciler to authenticated;
grant select, insert, update on public.ogrenci_ilerleme to authenticated;
