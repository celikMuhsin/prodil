-- ============================================================================
-- PRODIL EGITIM PORTALI - TUM GUNCELLEMELER TEK SEFERDE (Tam Rontgen + Faz 1-5)
-- Supabase -> SQL Editor -> New query icine yapistirip bir kez Run deyin.
-- Tum komutlar guvenli / idempotenttir; mevcut ogrenci verilerini silmez.
-- ============================================================================



-- >>>>>>>>>> supabase_xray_update.sql <<<<<<<<<<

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


-- >>>>>>>>>> supabase_rbac_update.sql <<<<<<<<<<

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


-- >>>>>>>>>> supabase_profile_update.sql <<<<<<<<<<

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


-- >>>>>>>>>> supabase_arena_update.sql <<<<<<<<<<

-- ============================================================================
-- Prodil Eğitim Portalı - Faz 3: 4'lü Liderlik Kürsüsü & 1v1 Düello (SQL)
-- Supabase -> SQL Editor -> New query içine yapıştırıp "Run" deyin.
-- (Güvenli / idempotenttir; mevcut verileri silmez.)
-- ============================================================================

-- 1. ogrenci_ilerleme tablosuna liderlik indeks sütunları ekle
alter table public.ogrenci_ilerleme
  add column if not exists weekly_xp integer not null default 0,
  add column if not exists week_key text not null default '',
  add column if not exists sprint_best integer not null default 0,
  add column if not exists streak_days integer not null default 0,
  add column if not exists duel_wins integer not null default 0,
  add column if not exists duel_played integer not null default 0;

-- 2. 1v1 Meydan Okuma (Düellolar) Tablosu
create table if not exists public.duellolar (
  id uuid primary key default gen_random_uuid(),
  challenger_id uuid not null references public.ogrenciler(id) on delete cascade,
  opponent_id uuid not null references public.ogrenciler(id) on delete cascade,
  status text not null default 'pending',
  seed integer not null,
  challenger_score integer default null,
  challenger_wrong integer default null,
  opponent_score integer default null,
  opponent_wrong integer default null,
  winner_id uuid references public.ogrenciler(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint duello_farkli_oyuncu check (challenger_id <> opponent_id)
);

create index if not exists idx_duellolar_challenger on public.duellolar(challenger_id);
create index if not exists idx_duellolar_opponent on public.duellolar(opponent_id);
create index if not exists idx_duellolar_created on public.duellolar(created_at desc);

alter table public.duellolar enable row level security;

drop policy if exists "Duello katilimcisi veya yetkili okur" on public.duellolar;
create policy "Duello katilimcisi veya yetkili okur"
  on public.duellolar
  for select
  to authenticated
  using (
    challenger_id = auth.uid()
    or opponent_id = auth.uid()
    or public.has_perm('duello_gor')
  );

drop policy if exists "Aktif ogrenci duello baslatir" on public.duellolar;
create policy "Aktif ogrenci duello baslatir"
  on public.duellolar
  for insert
  to authenticated
  with check (
    challenger_id = auth.uid()
    and (public.is_active_student() or public.is_staff())
  );

drop policy if exists "Duello katilimcisi gunceller" on public.duellolar;
create policy "Duello katilimcisi gunceller"
  on public.duellolar
  for update
  to authenticated
  using (challenger_id = auth.uid() or opponent_id = auth.uid())
  with check (challenger_id = auth.uid() or opponent_id = auth.uid());

-- Canlı bildirim (Realtime) için güvenli ekleme
do $$
begin
  alter publication supabase_realtime add table public.duellolar;
exception when others then
  null;
end $$;

-- 3. Yardımcı Gizlilik Fonksiyonu: "Ahmet Yılmaz" -> "Ahmet Y."
create or replace function public.mask_display_name(
  p_ad_soyad text,
  p_takma_ad text,
  p_gorunur boolean
)
returns text
language plpgsql
immutable
as $$
declare
  parts text[];
  clean_name text;
begin
  if coalesce(p_gorunur, true) = false then
    return 'Anonim Öğrenci';
  end if;
  if nullif(trim(coalesce(p_takma_ad, '')), '') is not null then
    return trim(p_takma_ad);
  end if;
  clean_name := trim(coalesce(p_ad_soyad, ''));
  if clean_name = '' then
    return 'Öğrenci';
  end if;
  parts := regexp_split_to_array(clean_name, '\s+');
  if array_length(parts, 1) >= 2 then
    return parts[1] || ' ' || upper(left(parts[array_length(parts, 1)], 1)) || '.';
  end if;
  return parts[1];
end;
$$;

-- 4. RPC: 4'lü Liderlik Kürsüsü (KVKK dostu, e-posta sızdırmaz, ilk 20)
create or replace function public.get_leaderboard(board_type text, week_id text default '')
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
  order by score desc, sub_value desc, o.created_at asc
  limit 20;
$$;

-- 5. RPC: Düello Rakip Listesi (aktif öğrenciler, kendi hesabı hariç)
create or replace function public.get_duel_opponents()
returns table (
  id uuid,
  display_name text,
  avatar_preset text,
  avatar_url text,
  sprint_best integer,
  duel_wins integer
)
language sql
security definer
stable
as $$
  select
    o.id,
    public.mask_display_name(o.ad_soyad, o.takma_ad, o.liderlik_gorunur) as display_name,
    coalesce(o.avatar_preset, 'owl') as avatar_preset,
    o.avatar_url,
    coalesce(i.sprint_best, 0) as sprint_best,
    coalesce(i.duel_wins, 0) as duel_wins
  from public.ogrenciler o
  left join public.ogrenci_ilerleme i on i.user_id = o.id
  where o.id <> auth.uid()
    and (o.aktif = true or o.rol in ('super_admin', 'admin', 'ogretmen', 'personel'))
  order by coalesce(i.sprint_best, 0) desc, o.created_at desc
  limit 100;
$$;

-- 6. RPC: Düello Skorunu Kaydet & Kazananı Belirle
create or replace function public.submit_duel_score(
  p_duel_id uuid,
  p_right integer,
  p_wrong integer,
  p_week_id text default ''
)
returns jsonb
language plpgsql
security definer
as $$
declare
  d public.duellolar;
  v_right integer := greatest(0, least(30, coalesce(p_right, 0)));
  v_wrong integer := greatest(0, least(60, coalesce(p_wrong, 0)));
  v_winner uuid := null;
  v_status text;
begin
  select * into d from public.duellolar where id = p_duel_id for update;
  if not found then
    raise exception 'Düello bulunamadı.';
  end if;
  if d.challenger_id <> auth.uid() and d.opponent_id <> auth.uid() then
    raise exception 'Bu düellonun katılımcısı değilsiniz.';
  end if;

  if d.challenger_id = auth.uid() then
    if d.challenger_score is not null then
      return to_jsonb(d);
    end if;
    d.challenger_score := v_right;
    d.challenger_wrong := v_wrong;
  else
    if d.opponent_score is not null then
      return to_jsonb(d);
    end if;
    d.opponent_score := v_right;
    d.opponent_wrong := v_wrong;
  end if;

  if d.challenger_score is not null and d.opponent_score is not null then
    v_status := 'completed';
    if d.challenger_score > d.opponent_score then
      v_winner := d.challenger_id;
    elsif d.opponent_score > d.challenger_score then
      v_winner := d.opponent_id;
    elsif coalesce(d.challenger_wrong, 0) < coalesce(d.opponent_wrong, 0) then
      v_winner := d.challenger_id;
    elsif coalesce(d.opponent_wrong, 0) < coalesce(d.challenger_wrong, 0) then
      v_winner := d.opponent_id;
    else
      v_winner := null;
    end if;

    -- Her iki oyuncunun oynadığı düello sayısını artır
    insert into public.ogrenci_ilerleme (user_id, duel_played, duel_wins, week_key, weekly_xp)
    values (d.challenger_id, 1, case when v_winner = d.challenger_id then 1 else 0 end, p_week_id, case when v_winner = d.challenger_id then 25 else 5 end)
    on conflict (user_id) do update set
      duel_played = coalesce(ogrenci_ilerleme.duel_played, 0) + 1,
      duel_wins = coalesce(ogrenci_ilerleme.duel_wins, 0) + (case when v_winner = d.challenger_id then 1 else 0 end),
      weekly_xp = case
        when ogrenci_ilerleme.week_key = p_week_id then coalesce(ogrenci_ilerleme.weekly_xp, 0) + (case when v_winner = d.challenger_id then 25 else 5 end)
        else (case when v_winner = d.challenger_id then 25 else 5 end)
      end,
      week_key = p_week_id,
      updated_at = now();

    insert into public.ogrenci_ilerleme (user_id, duel_played, duel_wins, week_key, weekly_xp)
    values (d.opponent_id, 1, case when v_winner = d.opponent_id then 1 else 0 end, p_week_id, case when v_winner = d.opponent_id then 25 else 5 end)
    on conflict (user_id) do update set
      duel_played = coalesce(ogrenci_ilerleme.duel_played, 0) + 1,
      duel_wins = coalesce(ogrenci_ilerleme.duel_wins, 0) + (case when v_winner = d.opponent_id then 1 else 0 end),
      weekly_xp = case
        when ogrenci_ilerleme.week_key = p_week_id then coalesce(ogrenci_ilerleme.weekly_xp, 0) + (case when v_winner = d.opponent_id then 25 else 5 end)
        else (case when v_winner = d.opponent_id then 25 else 5 end)
      end,
      week_key = p_week_id,
      updated_at = now();
  else
    v_status := case when d.status = 'pending' then 'pending' else 'accepted' end;
  end if;

  update public.duellolar
  set
    challenger_score = d.challenger_score,
    challenger_wrong = d.challenger_wrong,
    opponent_score = d.opponent_score,
    opponent_wrong = d.opponent_wrong,
    winner_id = v_winner,
    status = v_status,
    updated_at = now()
  where id = p_duel_id
  returning * into d;

  return to_jsonb(d);
end;
$$;

-- 7. RPC: Öğretmen / Yönetim Paneli için Tüm Kapışmalar Listesi
create or replace function public.get_staff_duels(p_limit integer default 50)
returns table (
  id uuid,
  status text,
  challenger_name text,
  challenger_avatar_preset text,
  challenger_avatar_url text,
  challenger_score integer,
  challenger_wrong integer,
  opponent_name text,
  opponent_avatar_preset text,
  opponent_avatar_url text,
  opponent_score integer,
  opponent_wrong integer,
  winner_id uuid,
  challenger_id uuid,
  opponent_id uuid,
  created_at timestamptz
)
language plpgsql
security definer
stable
as $$
begin
  if not public.has_perm('duello_gor') then
    raise exception 'Düello raporlarını görme izniniz yok.';
  end if;

  return query
  select
    d.id,
    d.status,
    coalesce(nullif(trim(c.ad_soyad), ''), c.email) as challenger_name,
    coalesce(c.avatar_preset, 'owl') as challenger_avatar_preset,
    c.avatar_url as challenger_avatar_url,
    d.challenger_score,
    d.challenger_wrong,
    coalesce(nullif(trim(o.ad_soyad), ''), o.email) as opponent_name,
    coalesce(o.avatar_preset, 'owl') as opponent_avatar_preset,
    o.avatar_url as opponent_avatar_url,
    d.opponent_score,
    d.opponent_wrong,
    d.winner_id,
    d.challenger_id,
    d.opponent_id,
    d.created_at
  from public.duellolar d
  join public.ogrenciler c on c.id = d.challenger_id
  join public.ogrenciler o on o.id = d.opponent_id
  order by d.created_at desc
  limit greatest(1, least(200, coalesce(p_limit, 50)));
end;
$$;

-- 8. API İzinleri
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.duellolar to authenticated;
grant execute on function public.get_leaderboard(text, text) to authenticated;
grant execute on function public.get_duel_opponents() to authenticated;
grant execute on function public.submit_duel_score(uuid, integer, integer, text) to authenticated;
grant execute on function public.get_staff_duels(integer) to authenticated;


-- >>>>>>>>>> supabase_faz4_update.sql <<<<<<<<<<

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


-- >>>>>>>>>> supabase_faz5_update.sql <<<<<<<<<<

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
