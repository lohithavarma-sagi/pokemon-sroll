-- Checkpoint Scrollies: the map shows which Scrollie waits at each checkpoint, and
-- arriving collects that Scrollie. Adds an optional p_creature_id to complete_destination
-- (validated against the catalogue; omitted = weighted random draw as before).
-- Location verification, once-per-day claims and the Reel Pass award are unchanged.

drop function if exists public.complete_destination(text, double precision, double precision, double precision);

create or replace function public.complete_destination(
  p_destination_id text,
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_m double precision,
  p_creature_id text default null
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

  -- The Scrollie shown at the checkpoint, when it is a real catalogue entry.
  if p_creature_id is not null then
    select c.id into v_creature from public.creatures c where c.id = p_creature_id;
  end if;
  -- Otherwise a weighted random draw (Efraimidis–Spirakis). Weights mirror the client's demo mode.
  if v_creature is null then
    select c.id into v_creature
    from public.creatures c
    order by -ln(greatest(random(), 1e-12)) /
      case c.rarity when 'common' then 50 when 'uncommon' then 25 when 'rare' then 15 when 'epic' then 7 else 3 end
    limit 1;
  end if;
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

revoke execute on function public.complete_destination(text, double precision, double precision, double precision, text) from public, anon;
grant execute on function public.complete_destination(text, double precision, double precision, double precision, text) to authenticated;
