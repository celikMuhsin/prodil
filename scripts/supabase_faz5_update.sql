-- ============================================================================
-- Prodil Eğitim Portalı - Faz 5: Sınıf Etiketleri, Sınıf Bazlı Liderlik & Veli Karne Linki
-- Supabase -> SQL Editor -> New query içine yapıştırıp "Run" deyin.
-- (Güvenli / idempotenttir; mevcut verileri silmez.)
-- ============================================================================

-- 1. ogrenciler tablosuna 'sinif' ve benzersiz 'karne_token' sütunları ekle
alter table public.ogrenciler
  add column if not exists sinif text not null default '',
  add column if not exists karne_token uuid not null default gen_random_uuid();

create unique index if not exists idx_ogrenciler_karne_token on public.ogrenciler(karne_token);

-- 2. Trigger güncellemesi: Öğrenci kendi sinif veya karne_token alanını değiştiremesin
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

  if (new.karne_token is distinct from old.karne_token) and (not public.is_super_admin()) then
    raise exception 'Veli karne bağlantısı değiştirilemez.';
  end if;

  if (new.notlar is distinct from old.notlar) and (not public.is_staff()) then
    raise exception 'Yönetici notlarını değiştirme izniniz yok.';
  end if;

  if (new.sinif is distinct from old.sinif) and (not public.has_perm('ogrenci_onayla')) then
    raise exception 'Sınıf etiketini değiştirme izniniz yok.';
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

-- 3. Liderlik RPC güncellemesi: Sınıf filtresi (p_sinif) desteği
-- PostgREST overload çakışmasını önlemek için eski 2 parametreli sürümü kaldır
drop function if exists public.get_leaderboard(text, text);
create or replace function public.get_leaderboard(
  board_type text,
  week_id text default '',
  p_sinif text default ''
)
returns table (
  user_id uuid,
  display_name text,
  avatar_preset text,
  avatar_url text,
  score integer,
  sub_value integer,
  is_me boolean
)
language sql
security definer
stable
as $$
  select
    o.id as user_id,
    public.mask_display_name(o.ad_soyad, o.takma_ad, o.liderlik_gorunur) as display_name,
    coalesce(o.avatar_preset, 'owl') as avatar_preset,
    o.avatar_url,
    case
      when board_type = 'weekly' then (case when i.week_key = week_id then coalesce(i.weekly_xp, 0) else 0 end)
      when board_type = 'streak' then coalesce(i.streak_days, 0)
      when board_type = 'duel' then coalesce(i.duel_wins, 0)
      else coalesce(i.sprint_best, 0)
    end as score,
    case
      when board_type = 'duel' then coalesce(i.duel_played, 0)
      else coalesce(i.known_count, 0)
    end as sub_value,
    (o.id = auth.uid()) as is_me
  from public.ogrenciler o
  left join public.ogrenci_ilerleme i on i.user_id = o.id
  where (o.aktif = true or o.rol in ('super_admin', 'admin', 'ogretmen', 'personel'))
    and (
      nullif(trim(coalesce(p_sinif, '')), '') is null
      or upper(trim(coalesce(o.sinif, ''))) = upper(trim(p_sinif))
    )
  order by score desc, sub_value desc, o.created_at asc
  limit 20;
$$;

-- 4. RPC: Veli için şifresiz salt-okunur karne (yalnızca karne_token ile, e-posta sızdırmaz!)
create or replace function public.get_parent_report_by_token(p_token uuid)
returns jsonb
language plpgsql
security definer
stable
as $$
declare
  rec record;
  clean_stats jsonb;
begin
  select
    o.ad_soyad,
    o.sinif,
    coalesce(o.avatar_preset, 'owl') as avatar_preset,
    o.avatar_url,
    coalesce(i.known_count, 0) as known_count,
    coalesce(i.sprint_best, 0) as sprint_best,
    coalesce(i.streak_days, 0) as streak_days,
    coalesce(i.duel_wins, 0) as duel_wins,
    coalesce(i.duel_played, 0) as duel_played,
    i.last_active_at,
    i.stats
  into rec
  from public.ogrenciler o
  left join public.ogrenci_ilerleme i on i.user_id = o.id
  where o.karne_token = p_token
  limit 1;

  if not found then
    return null;
  end if;

  clean_stats := coalesce(rec.stats, '{}'::jsonb) - 'verified_words';

  return jsonb_build_object(
    'ad_soyad', coalesce(nullif(trim(rec.ad_soyad), ''), 'Prodil Öğrencisi'),
    'sinif', coalesce(rec.sinif, ''),
    'avatar_preset', rec.avatar_preset,
    'avatar_url', rec.avatar_url,
    'known_count', rec.known_count,
    'sprint_best', rec.sprint_best,
    'streak_days', rec.streak_days,
    'duel_wins', rec.duel_wins,
    'duel_played', rec.duel_played,
    'last_active_at', rec.last_active_at,
    'stats', clean_stats
  );
end;
$$;

-- 5. API İzinleri
grant usage on schema public to anon, authenticated;
grant execute on function public.get_leaderboard(text, text, text) to authenticated;
grant execute on function public.get_parent_report_by_token(uuid) to anon, authenticated;
