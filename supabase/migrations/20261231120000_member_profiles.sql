-- Members' public page: roles, badges and, only if the member wants, the streak.
--
-- Run it BEFORE deploying the code that uses it: the site calls
-- member_profile() on every member's page and reads the new columns of
-- my_notifications().

-- ---------------------------------------------------------------------------
-- 1. The streak was promised to be private: it stays so until its owner says
-- otherwise.
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column show_streak boolean not null default false;

grant update (show_streak) on public.profiles to authenticated;

create or replace function public.profiles_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.display_name is distinct from old.display_name then
    perform private.hit_rate_limit('rename', 5, interval '1 day');
  end if;
  if new.show_streak is distinct from old.show_streak then
    perform private.hit_rate_limit('show_streak', 20, interval '1 day');
  end if;
  return new;
end;
$$;

-- When a day was added: dates the streak badges. Null for the days before this
-- migration. Not writable by users (column grants).
alter table public.active_days add column created_at timestamptz;
alter table public.active_days alter column created_at set default now();

-- ---------------------------------------------------------------------------
-- 2. Roles and other badges given by hand, from the dashboard (see README).
-- ---------------------------------------------------------------------------

create table public.member_badges (
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge text not null check (badge in (
    'owner', 'moderator', 'contributor', 'author', 'bug_hunter', 'supporter'
  )),
  granted_at timestamptz not null default now(),
  primary key (user_id, badge)
);

alter table public.member_badges enable row level security;

-- Users never write here; reading one's own rows is for the data export.
revoke all on public.member_badges from anon, authenticated;
grant select on public.member_badges to authenticated;

create policy "Users see their own given badges"
  on public.member_badges for select
  to authenticated
  using (user_id = (select auth.uid()));

create function private.notify_badge_given()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.discord_post('activity', private.embed(
    '🏅 Badge given', 16096779,
    format('%s is now **%s**', private.nick(new.user_id), private.md(new.badge)),
    '[]'::jsonb
  ));
  return null;
end;
$$;

create trigger member_badges_notify_given
  after insert on public.member_badges
  for each row execute function private.notify_badge_given();

revoke all on function private.notify_badge_given() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Badges. Nothing is stored for the earned ones: they are worked out from
-- what the member did, each dated by the action that reached its goal. The
-- goals are also in data/badges.js, which explains them: change both.
-- ---------------------------------------------------------------------------

-- Each run of days in a row.
create function private.streak_runs(p_user uuid)
returns table (last_day date, days integer)
language sql
stable
set search_path = ''
as $$
  select max(d.day), count(*)::integer
  from (
    select day, day - (row_number() over (order by day))::integer as run
    from public.active_days
    where user_id = p_user
  ) d
  group by d.run;
$$;

create function private.badges_of(p_user uuid)
returns table (badge text, level integer, earned_at timestamptz)
language sql
stable
set search_path = ''
as $$
  select b.badge, 1, b.granted_at
  from public.member_badges b
  where b.user_id = p_user

  union all
  select 'early', 1, p.created_at
  from public.profiles p
  where p.id = p_user and p.created_at < '2027-04-01'

  -- Presets on different simulations.
  union all
  select 'experimenter', goal.level, done.at
  from (
    select min(p.created_at) as at,
           row_number() over (order by min(p.created_at)) as n
    from public.presets p
    where p.author_id = p_user and not p.hidden
    group by p.sim_id
  ) done
  join (values (1, 1), (2, 5), (3, 15)) as goal (level, n) on goal.n = done.n

  union all
  select 'attractor', goal.level, done.at
  from (
    select l.created_at as at, row_number() over (order by l.created_at) as n
    from public.preset_likes l
    join public.presets p on p.id = l.preset_id
    where p.author_id = p_user and not p.hidden
  ) done
  join (values (1, 10), (2, 50), (3, 250)) as goal (level, n) on goal.n = done.n

  -- Versions that other members made of one's presets.
  union all
  select 'chain_reaction', goal.level, done.at
  from (
    select r.created_at as at, row_number() over (order by r.created_at) as n
    from public.presets p
    join public.presets r on r.remix_of = p.id
    where p.author_id = p_user and not p.hidden
      and r.author_id <> p_user and not r.hidden
  ) done
  join (values (1, 1), (2, 5), (3, 25)) as goal (level, n) on goal.n = done.n

  -- The first time a run of days reached each length.
  union all
  select 'resonance', goal.level, min(coalesce(done.created_at, done.day::timestamptz))
  from (
    select d.day, d.created_at,
           row_number() over (partition by d.run order by d.day) as n
    from (
      select day, created_at,
             day - (row_number() over (order by day))::integer as run
      from public.active_days
      where user_id = p_user
    ) d
  ) done
  join (values (1, 7), (2, 30), (3, 100)) as goal (level, n) on goal.n = done.n
  group by goal.level;
$$;

revoke all on function private.streak_runs(uuid) from public, anon, authenticated;
revoke all on function private.badges_of(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. The public page. Null when nobody has that nickname. The streak, and the
-- badge that comes from it, only for its owner or if the owner shows it. The
-- joining date is only a month, and badges carry no date.
-- ---------------------------------------------------------------------------

create function public.member_profile(p_nickname text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'joined', to_char(p.created_at at time zone 'utc', 'YYYY-MM'),
    'show_streak', p.show_streak,
    'remixes', (
      select count(*)
      from public.presets mine
      join public.presets r on r.remix_of = mine.id
      where mine.author_id = p.id and not mine.hidden
        and r.author_id <> p.id and not r.hidden
    ),
    'badges', coalesce((
      select jsonb_agg(jsonb_build_object('badge', b.badge, 'level', b.level))
      from (
        select badge, max(level) as level
        from private.badges_of(p.id)
        group by badge
      ) b
      where b.badge <> 'resonance' or p.show_streak or p.id = auth.uid()
    ), '[]'::jsonb),
    'streak', case when p.show_streak or p.id = auth.uid() then (
      select jsonb_build_object(
        'last_day', runs.last_day,
        'days', runs.days,
        'longest', max(runs.days) over ()
      )
      from private.streak_runs(p.id) runs
      order by runs.last_day desc
      limit 1
    ) end
  )
  from public.profiles p
  where p.display_name = p_nickname;
$$;

revoke execute on function public.member_profile(text) from public;
grant execute on function public.member_profile(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Notifications: new badges too. Same function, two more columns.
-- ---------------------------------------------------------------------------

drop function public.my_notifications();

create function public.my_notifications()
returns table (
  kind text, preset_id uuid, title text, likes bigint, actor text,
  happened_at timestamptz, badge text, level integer, unread boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with seen as (
    select coalesce(
      (select read_at from public.notification_reads where user_id = auth.uid()),
      '-infinity'::timestamptz
    ) as read_at
  ), events as (
    select 'like' as kind, p.id as preset_id, p.title, count(*) as likes,
           null::text as actor, max(l.created_at) as happened_at,
           null::text as badge, null::integer as level
    from public.presets p
    join public.preset_likes l on l.preset_id = p.id
    where p.author_id = auth.uid()
    group by p.id
    union all
    select 'remix', r.id, p.title, null, author.display_name, r.created_at,
           null, null
    from public.presets p
    join public.presets r on r.remix_of = p.id
    join public.profiles author on author.id = r.author_id
    where p.author_id = auth.uid() and r.author_id <> auth.uid() and not r.hidden
    union all
    select 'badge', null, null, null, null, b.earned_at, b.badge, b.level
    from private.badges_of(auth.uid()) b
  )
  select events.*, events.happened_at > seen.read_at
  from events, seen
  order by events.happened_at desc
  limit 20;
$$;

revoke execute on function public.my_notifications() from public, anon;
grant execute on function public.my_notifications() to authenticated;
