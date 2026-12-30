-- Optional profile answers, active days (the streak), remix credits and
-- on-site notifications.
--
-- Run it BEFORE deploying the code that uses it: the site reads
-- presets.remix_of in every presets list.

-- ---------------------------------------------------------------------------
-- 1. Profile answers: who uses the site. Private, optional, never asked under
-- 16. Kept only with a consent, whose wording is identified by its version
-- (CONSENT_VERSION in lib/community.ts): a new purpose needs a new version and
-- a new question, never a reuse of the old answers.
--
-- A row without a consent means "asked, nothing given": it holds no answer, and
-- doesn't say whether the person declined or is too young.
-- ---------------------------------------------------------------------------

create table public.member_details (
  user_id uuid primary key default auth.uid()
    references public.profiles (id) on delete cascade,
  age_band text check (age_band in ('16-17', '18-24', '25-44', '45+')),
  role text check (role in ('student', 'teacher', 'parent', 'developer', 'enthusiast')),
  country text check (country ~ '^[A-Z]{2}$'),
  level text check (level in ('elementary', 'lowerSecondary', 'upperSecondary', 'undergraduate')),
  consent_version text check (consent_version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  consented_at timestamptz,
  constraint member_details_need_consent check (
    case when consent_version is null
      then num_nonnulls(age_band, role, country, level, consented_at) = 0
      else age_band is not null and consented_at is not null
    end
  )
);

alter table public.member_details enable row level security;

revoke all on public.member_details from anon, authenticated;
grant select on public.member_details to authenticated;
-- user_id is out of reach (it defaults to the caller), and so is consented_at.
grant insert (age_band, role, country, level, consent_version),
      update (age_band, role, country, level, consent_version)
  on public.member_details to authenticated;

create policy "Users manage their own details"
  on public.member_details for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create function public.member_details_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- An upsert fires both the insert and the update trigger: ~10 changes a day.
  perform private.hit_rate_limit('details', 20, interval '1 day');
  -- The proof of consent is dated by the database, not by the browser.
  new.consented_at := case when new.consent_version is not null then now() end;
  return new;
end;
$$;

create trigger member_details_write
  before insert or update on public.member_details
  for each row execute function public.member_details_write();

revoke execute on function public.member_details_write() from public, anon, authenticated;

-- Discord: that someone answered, never who nor what.
create function private.notify_details_given()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.discord_post('activity', private.embed(
    '📋 Profile questions answered', 3900150,
    'A member answered the optional profile questions.',
    jsonb_build_array(
      private.field('Answers so far', (select count(*) from public.member_details where consent_version is not null)::text)
    )
  ));
  return null;
end;
$$;

create trigger member_details_notify_given
  after insert on public.member_details
  for each row when (new.consent_version is not null)
  execute function private.notify_details_given();

revoke all on function private.notify_details_given() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Active days: one row per day a simulation was used, for the streak.
-- Private. No Discord notice: it would be one per member per day.
-- ---------------------------------------------------------------------------

create table public.active_days (
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);

alter table public.active_days enable row level security;

revoke all on public.active_days from anon, authenticated;
grant select on public.active_days to authenticated;
grant insert (day) on public.active_days to authenticated;

create policy "Users see their own days"
  on public.active_days for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users add their own days"
  on public.active_days for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create function public.active_days_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.hit_rate_limit('active_day', 30, interval '1 day');
  -- The reader's own calendar day: a day off UTC at most.
  if new.day not between current_date - 1 and current_date + 1 then
    raise exception 'invalid_day';
  end if;
  return new;
end;
$$;

create trigger active_days_limits
  before insert on public.active_days
  for each row execute function public.active_days_limits();

revoke execute on function public.active_days_limits() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Remixes: a preset made from another one credits it.
-- ---------------------------------------------------------------------------

alter table public.presets
  add column remix_of uuid references public.presets (id) on delete set null;

create index presets_remix_idx on public.presets (remix_of) where remix_of is not null;
-- The community page: the latest presets of every simulation.
create index presets_latest_idx on public.presets (created_at desc);

grant insert (remix_of) on public.presets to authenticated;
grant select (remix_of) on public.presets to anon;

create function public.presets_check_remix()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- The original may have been deleted or hidden in the meantime: publish
  -- without the credit instead of failing.
  if not exists (
    select 1 from public.presets
    where id = new.remix_of and sim_id = new.sim_id and not hidden
  ) then
    new.remix_of := null;
  end if;
  return new;
end;
$$;

create trigger presets_check_remix
  before insert on public.presets
  for each row when (new.remix_of is not null)
  execute function public.presets_check_remix();

revoke execute on function public.presets_check_remix() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Notifications: likes and remixes of one's presets. Worked out from the
-- likes and presets themselves, so an unlike or a deletion takes its notice
-- away. Likes are private: only their number is told, never who.
-- ---------------------------------------------------------------------------

create table public.notification_reads (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now()
);

alter table public.notification_reads enable row level security;

revoke all on public.notification_reads from anon, authenticated;
grant select on public.notification_reads to authenticated;

create policy "Users see their own reading time"
  on public.notification_reads for select
  to authenticated
  using (user_id = (select auth.uid()));

create function public.my_notifications()
returns table (
  kind text, preset_id uuid, title text, likes bigint, actor text,
  happened_at timestamptz, unread boolean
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
           null::text as actor, max(l.created_at) as happened_at
    from public.presets p
    join public.preset_likes l on l.preset_id = p.id
    where p.author_id = auth.uid()
    group by p.id
    union all
    select 'remix', r.id, p.title, null, author.display_name, r.created_at
    from public.presets p
    join public.presets r on r.remix_of = p.id
    join public.profiles author on author.id = r.author_id
    where p.author_id = auth.uid() and r.author_id <> auth.uid() and not r.hidden
  )
  select events.*, events.happened_at > seen.read_at
  from events, seen
  order by events.happened_at desc
  limit 20;
$$;

create function public.mark_notifications_read()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  perform private.hit_rate_limit('notifications_read', 120, interval '1 hour');
  insert into public.notification_reads (user_id) values (auth.uid())
  on conflict (user_id) do update set read_at = now();
end;
$$;

revoke execute on function public.my_notifications() from public, anon;
revoke execute on function public.mark_notifications_read() from public, anon;
grant execute on function public.my_notifications() to authenticated;
grant execute on function public.mark_notifications_read() to authenticated;
