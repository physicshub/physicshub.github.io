-- Public pictures (with a way to report them), a list of members to find each
-- other, and the streak shown by default for new accounts.
--
-- Run it BEFORE deploying the code that uses it: the site reads
-- avatars.shared with the profile and calls find_members() on /community.

-- ---------------------------------------------------------------------------
-- 1. The streak: on for new accounts. The ones that exist were told it is
-- private, so they keep what they have.
-- ---------------------------------------------------------------------------

alter table public.profiles alter column show_streak set default true;

-- ---------------------------------------------------------------------------
-- 2. Pictures. `shared` is false here because the ones already uploaded were
-- promised to stay private; the site sends true with a first picture, next to
-- the text that says so. The table is still readable only by its owner: others
-- receive a picture only through public_picture().
-- ---------------------------------------------------------------------------

alter table public.avatars add column shared boolean not null default false;
grant insert (shared), update (shared) on public.avatars to authenticated;

-- Reports outlive the picture, so deleting it and uploading it again doesn't
-- clear them. Three hide whatever picture the member has.
create table public.picture_reports (
  user_id uuid not null references public.profiles (id) on delete cascade,
  reporter_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, reporter_id),
  check (user_id <> reporter_id)
);

create index picture_reports_reporter on public.picture_reports (reporter_id);

alter table public.picture_reports enable row level security;

revoke all on public.picture_reports from anon, authenticated;
grant select on public.picture_reports to authenticated;
grant insert (user_id) on public.picture_reports to authenticated;

create policy "Users see the picture reports they made"
  on public.picture_reports for select
  to authenticated
  using (reporter_id = (select auth.uid()));

create policy "Users report pictures as themselves"
  on public.picture_reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()));

create function private.public_picture(p_user uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select a.image
  from public.avatars a
  where a.user_id = p_user and a.shared
    and (select count(*) from public.picture_reports r where r.user_id = p_user) < 3;
$$;

-- Same rules as for presets: an account a day old, 20 reports a day in all.
create function public.picture_reports_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.public_picture(new.user_id) is null then
    raise exception 'no_public_picture';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = new.reporter_id and created_at < now() - interval '1 day'
  ) then
    raise exception 'account_too_new';
  end if;
  perform private.hit_rate_limit('report', 20, interval '1 day');
  return new;
end;
$$;

create trigger picture_reports_guard
  before insert on public.picture_reports
  for each row execute function public.picture_reports_guard();

create function private.notify_picture_reported()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  reports bigint;
begin
  select count(*) into reports
  from public.picture_reports where user_id = new.user_id;
  perform private.discord_post('moderation', private.embed(
    case when reports >= 3 then '🚫 Picture hidden' else '🚩 Picture reported' end,
    case when reports >= 3 then 15680580 else 16347926 end,
    format('The profile picture of %s was reported.', private.nick(new.user_id)),
    jsonb_build_array(
      private.field('Reported by', private.nick(new.reporter_id)),
      private.field('Reports', reports || ' / 3'),
      private.field('Review', format(
        'User id `%s`. Table Editor → picture_reports: delete its rows to show the picture again; avatars: delete its row to remove it.',
        new.user_id), false)
    ),
    'https://physicshub.app/community?by=' || private.urlencode(
      (select display_name from public.profiles where id = new.user_id)),
    'Moderation'
  ));
  return null;
end;
$$;

create trigger picture_reports_notify
  after insert on public.picture_reports
  for each row execute function private.notify_picture_reported();

create or replace function private.notify_avatar_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.discord_post('activity', private.embed(
    '🖼️ Profile picture added', 3900150,
    format('%s added a profile picture, %s.', private.nick(new.user_id),
      case when new.shared then 'shown on their public page' else 'which only they can see' end),
    '[]'::jsonb, null, 'User ' || left(new.user_id::text, 8)
  ));
  return null;
end;
$$;

revoke all on function private.public_picture(uuid) from public, anon, authenticated;
revoke all on function public.picture_reports_guard() from public, anon, authenticated;
revoke all on function private.notify_picture_reported() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. The public page: same function, plus the id (already public, needed to
-- report) and the picture.
-- ---------------------------------------------------------------------------

create or replace function public.member_profile(p_nickname text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'picture', private.public_picture(p.id),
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

-- ---------------------------------------------------------------------------
-- 4. Finding members: those who chose their nickname, the most active first.
-- Eight at a time, because each may bring a picture.
-- ---------------------------------------------------------------------------

create function public.find_members(p_search text default '')
returns table (nickname text, presets bigint, picture text)
language sql
stable
security definer
set search_path = ''
as $$
  select found.display_name, found.presets, private.public_picture(found.id)
  from (
    select p.id, p.display_name, p.created_at, (
      select count(*) from public.presets
      where author_id = p.id and not hidden
    ) as presets
    from public.profiles p
    where p.nickname_chosen
      and p.id <> '00000000-0000-4000-8000-00000000c0de' -- signs our presets
      and strpos(lower(p.display_name), lower(btrim(left(p_search, 32)))) > 0
    order by presets desc, p.created_at
    limit 8
  ) found
  order by found.presets desc, found.created_at;
$$;

revoke execute on function public.find_members(text) from public;
grant execute on function public.find_members(text) to anon, authenticated;
