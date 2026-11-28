-- Pokémon Scroll — initial game schema.
-- Non-destructive: creates objects only. Review before applying to a shared project.
--
-- Security model
--   * Every private row is keyed to auth.uid() and protected by Row Level Security.
--   * Clients can never write reel_passes, user_creatures, visits or reward_transactions.
--     Those change only inside SECURITY DEFINER functions, each one a single transaction.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null default 'Trainer' check (char_length(username) between 1 and 24),
  reel_passes integer not null default 0 check (reel_passes >= 0),
  destinations_visited integer not null default 0 check (destinations_visited >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.avatars (
  user_id uuid primary key references auth.users (id) on delete cascade,
  skin text not null default 'tone-3' check (char_length(skin) <= 64),
  hair text not null default 'short-dark' check (char_length(hair) <= 64),
  shirt text not null default 'jacket-blue' check (char_length(shirt) <= 64),
  pants text not null default 'cargo-navy' check (char_length(pants) <= 64),
  accessory text not null default 'cap' check (char_length(accessory) <= 64),
  updated_at timestamptz not null default now()
);

create table if not exists public.creatures (
  id text primary key,
  name text not null,
  rarity text not null check (rarity in ('common', 'uncommon', 'rare', 'epic', 'legendary')),
  element text not null,
  image text not null,
  description text not null default ''
);

create table if not exists public.user_creatures (
  user_id uuid not null references auth.users (id) on delete cascade,
  creature_id text not null references public.creatures (id),
  quantity integer not null default 1 check (quantity >= 1),
  first_discovered_at timestamptz not null default now(),
  last_discovered_at timestamptz not null default now(),
  primary key (user_id, creature_id)
);

-- Discovery Points the server can verify arrivals against.
create table if not exists public.destinations (
  id text primary key,
  name text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  category text not null default 'landmark',
  description text not null default '',
  radius_m integer not null default 75 check (radius_m between 10 and 500),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- One claim per user, destination and day. Stores only the check-in point, not a location history.
create table if not exists public.visits (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  destination_id text not null references public.destinations (id),
  creature_id text not null references public.creatures (id),
  distance_m double precision not null,
  accuracy_m double precision not null,
  visited_on date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, destination_id, visited_on)
);

create table if not exists public.walking_goals (
  user_id uuid primary key references auth.users (id) on delete cascade,
  daily_goal_km numeric(6, 2) not null default 3 check (daily_goal_km > 0 and daily_goal_km <= 100),
  weekly_goal_km numeric(6, 2) not null default 15 check (weekly_goal_km > 0 and weekly_goal_km <= 700),
  updated_at timestamptz not null default now()
);

create table if not exists public.walking_sessions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  distance_km numeric(6, 3) not null check (distance_km > 0 and distance_km <= 100),
  recorded_at timestamptz not null default now()
);

create index if not exists walking_sessions_user_time_idx on public.walking_sessions (user_id, recorded_at);

-- Ledger of every Reel Pass earned or spent. request_id makes spends idempotent.
create table if not exists public.reward_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('earn', 'spend')),
  amount integer not null check (amount > 0),
  source text not null,
  request_id text,
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.avatars enable row level security;
alter table public.creatures enable row level security;
alter table public.user_creatures enable row level security;
alter table public.destinations enable row level security;
alter table public.visits enable row level security;
alter table public.walking_goals enable row level security;
alter table public.walking_sessions enable row level security;
alter table public.reward_transactions enable row level security;

create policy "Read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "Rename own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Read own avatar" on public.avatars for select to authenticated using (user_id = auth.uid());
create policy "Create own avatar" on public.avatars for insert to authenticated with check (user_id = auth.uid());
create policy "Update own avatar" on public.avatars for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Anyone can read creatures" on public.creatures for select to anon, authenticated using (true);

create policy "Read own creatures" on public.user_creatures for select to authenticated using (user_id = auth.uid());

create policy "Read active destinations" on public.destinations for select to authenticated using (active);

create policy "Read own visits" on public.visits for select to authenticated using (user_id = auth.uid());

create policy "Read own goals" on public.walking_goals for select to authenticated using (user_id = auth.uid());
create policy "Create own goals" on public.walking_goals for insert to authenticated with check (user_id = auth.uid());
create policy "Update own goals" on public.walking_goals for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Read own walks" on public.walking_sessions for select to authenticated using (user_id = auth.uid());
create policy "Record own walks" on public.walking_sessions for insert to authenticated with check (user_id = auth.uid());

create policy "Read own reward history" on public.reward_transactions for select to authenticated using (user_id = auth.uid());

-- Column-level lock: the only profile field a client may change is its username.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (username) on public.profiles to authenticated;
revoke insert, update, delete on public.user_creatures, public.visits, public.reward_transactions, public.creatures, public.destinations
  from anon, authenticated;

-- ---------------------------------------------------------------------------
-- New account bootstrap
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'username'), 24), ''), 'Trainer')
  )
  on conflict (id) do nothing;
  insert into public.avatars (user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.walking_goals (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Rewards: verified arrival → exactly one creature + one Reel Pass
-- ---------------------------------------------------------------------------

create or replace function public.complete_destination(
  p_destination_id text,
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_m double precision
)
returns table (creature_id text, reel_passes integer)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_user uuid := auth.uid();
  v_destination public.destinations%rowtype;
  v_distance double precision;
  v_creature text;
  v_visit bigint;
  v_balance integer;
begin
  if v_user is null then
    raise exception 'Sign in to claim rewards.' using errcode = '28000';
  end if;
  if p_latitude is null or p_longitude is null or p_latitude not between -90 and 90 or p_longitude not between -180 and 180 then
    raise exception 'Invalid location.' using errcode = '22023';
  end if;
  if p_accuracy_m is null or p_accuracy_m < 0 or p_accuracy_m > 100 then
    raise exception 'Your location is too imprecise right now. Move to open sky and try again.' using errcode = '22023';
  end if;

  select * into v_destination from public.destinations d where d.id = p_destination_id and d.active;
  if not found then
    raise exception 'That Discovery Point is not available.' using errcode = 'P0002';
  end if;

  -- Haversine distance in metres.
  v_distance := 6371000 * 2 * asin(sqrt(
    power(sin(radians(p_latitude - v_destination.latitude) / 2), 2) +
    cos(radians(v_destination.latitude)) * cos(radians(p_latitude)) *
    power(sin(radians(p_longitude - v_destination.longitude) / 2), 2)
  ));

  if v_distance > v_destination.radius_m + least(p_accuracy_m, 50) then
    raise exception 'You are about % m away. Get a little closer to check in.', round(v_distance)::int using errcode = '22023';
  end if;

  -- Weighted random draw (Efraimidis–Spirakis). Weights mirror the client's demo mode.
  select c.id into v_creature
  from public.creatures c
  order by -ln(greatest(random(), 1e-12)) /
    case c.rarity when 'common' then 50 when 'uncommon' then 25 when 'rare' then 15 when 'epic' then 7 else 3 end
  limit 1;
  if v_creature is null then
    raise exception 'No creatures are configured yet.' using errcode = 'P0002';
  end if;

  insert into public.visits (user_id, destination_id, creature_id, distance_m, accuracy_m)
  values (v_user, v_destination.id, v_creature, v_distance, p_accuracy_m)
  on conflict (user_id, destination_id, visited_on) do nothing
  returning id into v_visit;
  if v_visit is null then
    raise exception 'You already explored this Discovery Point today. Try another one!' using errcode = '23505';
  end if;

  insert into public.user_creatures as uc (user_id, creature_id)
  values (v_user, v_creature)
  on conflict (user_id, creature_id)
  do update set quantity = uc.quantity + 1, last_discovered_at = now();

  update public.profiles p
  set reel_passes = p.reel_passes + 1, destinations_visited = p.destinations_visited + 1
  where p.id = v_user
  returning p.reel_passes into v_balance;

  insert into public.reward_transactions (user_id, kind, amount, source)
  values (v_user, 'earn', 1, 'destination:' || v_destination.id);

  return query select v_creature, v_balance;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reel Passes (used by the browser extension)
-- ---------------------------------------------------------------------------

create or replace function public.get_reel_pass_balance()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.reel_passes from public.profiles p where p.id = auth.uid()), 0);
$$;

-- Atomically spends one pass. Re-sending the same request_id never spends twice.
create or replace function public.consume_reel_pass(p_request_id text)
returns table (granted boolean, remaining integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_remaining integer;
begin
  if v_user is null then
    raise exception 'Sign in to use Reel Passes.' using errcode = '28000';
  end if;
  if p_request_id is null or char_length(p_request_id) not between 8 and 100 then
    raise exception 'A request id is required.' using errcode = '22023';
  end if;

  if exists (select 1 from public.reward_transactions t where t.user_id = v_user and t.request_id = p_request_id) then
    return query select true, public.get_reel_pass_balance();
    return;
  end if;

  -- The row lock taken by UPDATE serialises concurrent spends from multiple tabs.
  update public.profiles p
  set reel_passes = p.reel_passes - 1
  where p.id = v_user and p.reel_passes > 0
  returning p.reel_passes into v_remaining;

  if not found then
    return query select false, 0;
    return;
  end if;

  insert into public.reward_transactions (user_id, kind, amount, source, request_id)
  values (v_user, 'spend', 1, 'reel', p_request_id);

  return query select true, v_remaining;
end;
$$;

-- ---------------------------------------------------------------------------
-- Exploration distance summary (runs as the caller, so RLS applies)
-- ---------------------------------------------------------------------------

create or replace function public.walking_totals(p_day_start timestamptz, p_week_start timestamptz)
returns table (daily_km numeric, weekly_km numeric, total_km numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select
    coalesce(sum(distance_km) filter (where recorded_at >= p_day_start), 0),
    coalesce(sum(distance_km) filter (where recorded_at >= p_week_start), 0),
    coalesce(sum(distance_km), 0)
  from public.walking_sessions
  where user_id = auth.uid();
$$;

revoke execute on function public.complete_destination(text, double precision, double precision, double precision) from public, anon;
revoke execute on function public.get_reel_pass_balance() from public, anon;
revoke execute on function public.consume_reel_pass(text) from public, anon;
revoke execute on function public.walking_totals(timestamptz, timestamptz) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.complete_destination(text, double precision, double precision, double precision) to authenticated;
grant execute on function public.get_reel_pass_balance() to authenticated;
grant execute on function public.consume_reel_pass(text) to authenticated;
grant execute on function public.walking_totals(timestamptz, timestamptz) to authenticated;

-- ---------------------------------------------------------------------------
-- Creature catalogue (keep in sync with src/data/creatures.json)
-- ---------------------------------------------------------------------------

insert into public.creatures (id, name, rarity, element, image, description) values
  ('sprout', 'Sprout', 'common', 'Nature', '/assets/creatures/sprout.svg', 'A curious little forager that naps in sunny park corners and wakes up whenever someone walks by.'),
  ('pebblit', 'Pebblit', 'common', 'Stone', '/assets/creatures/pebblit.svg', 'Collects smooth stones from trails and stacks them into tiny towers along the path.'),
  ('puddlepup', 'Puddlepup', 'common', 'Water', '/assets/creatures/puddlepup.svg', 'Splashes in every puddle it can find, especially the ones right after a rain shower.'),
  ('breezle', 'Breezle', 'common', 'Air', '/assets/creatures/breezle.svg', 'Rides gentle gusts across open fields and hums softly when the wind changes direction.'),
  ('mossling', 'Mossling', 'common', 'Nature', '/assets/creatures/mossling.svg', 'A shy companion that blends into old stone walls and shaded garden benches.'),
  ('glimmoth', 'Glimmoth', 'uncommon', 'Light', '/assets/creatures/glimmoth.svg', 'Its wings shimmer at dusk, lighting the way for explorers heading home.'),
  ('tidefin', 'Tidefin', 'uncommon', 'Water', '/assets/creatures/tidefin.svg', 'Spotted near fountains and riverbanks, always swimming against the current.'),
  ('cindercub', 'Cindercub', 'uncommon', 'Fire', '/assets/creatures/cindercub.svg', 'A warm-hearted cub whose tail glows brighter the farther it has travelled.'),
  ('thistlewing', 'Thistlewing', 'uncommon', 'Nature', '/assets/creatures/thistlewing.svg', 'Drifts between wildflower meadows, scattering seeds wherever it lands.'),
  ('ember', 'Ember', 'rare', 'Fire', '/assets/creatures/ember.svg', 'An energetic companion with a fiery spirit that loves sunrise walks.'),
  ('voltkit', 'Voltkit', 'rare', 'Electric', '/assets/creatures/voltkit.svg', 'Crackles with static energy and dashes between streetlights after dark.'),
  ('frostling', 'Frostling', 'rare', 'Ice', '/assets/creatures/frostling.svg', 'Leaves delicate frost patterns on benches and windows wherever it rests.'),
  ('umbrafox', 'Umbrafox', 'epic', 'Shadow', '/assets/creatures/umbrafox.svg', 'A mysterious fox that appears only to explorers who wander somewhere new.'),
  ('crystalon', 'Crystalon', 'epic', 'Crystal', '/assets/creatures/crystalon.svg', 'Its crystal crest refracts sunlight into tiny rainbows across the ground.'),
  ('aurorix', 'Aurorix', 'legendary', 'Cosmic', '/assets/creatures/aurorix.svg', 'A legendary wanderer said to trace the northern lights across the night sky.')
on conflict (id) do update set
  name = excluded.name, rarity = excluded.rarity, element = excluded.element,
  image = excluded.image, description = excluded.description;
