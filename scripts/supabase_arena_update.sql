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
