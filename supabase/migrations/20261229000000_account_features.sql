-- Account page: a nickname every member has chosen, a profile picture, and
-- several named setups per simulation.
--
-- Run it BEFORE deploying the code that reads `nickname_chosen` and `avatars`.
-- The site already online keeps working, except that whoever still has the
-- automatic pseudonym must rename on /account before publishing.

-- ---------------------------------------------------------------------------
-- 1. Nicknames: the name given at sign-up is only a suggestion. The site asks
-- for one at the first sign-in, and nothing can be published before.
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column nickname_chosen boolean not null default false;

-- Whoever still has the automatic pseudonym is asked at the next visit.
update public.profiles
set nickname_chosen = true
where display_name !~* '^physicist-[0-9a-f]{6,8}$';

-- Users can't write nickname_chosen (column grants): sending a display_name,
-- even the current one, is what sets it. "update of" fires in both cases.
create function public.profiles_choose_nickname()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null
     and new.display_name ~* '^physicist-[0-9a-f]{6,8}$' then
    raise exception 'nickname_required';
  end if;
  new.nickname_chosen := true;
  return new;
end;
$$;

create trigger profiles_choose_nickname
  before update of display_name on public.profiles
  for each row execute function public.profiles_choose_nickname();

create function public.presets_need_nickname()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not exists (
    select 1 from public.profiles where id = auth.uid() and nickname_chosen
  ) then
    raise exception 'nickname_required';
  end if;
  return new;
end;
$$;

create trigger presets_need_nickname
  before insert on public.presets
  for each row execute function public.presets_need_nickname();

revoke execute on function public.profiles_choose_nickname() from public, anon, authenticated;
revoke execute on function public.presets_need_nickname() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Profile pictures. Private: only their owner can read them, because many
-- users are minors and a public picture would need reviewing. A table of its
-- own, since profiles are readable by everyone. The browser sends a 256 px
-- JPEG it has drawn again, so no location or camera data comes with it.
-- ---------------------------------------------------------------------------

create table public.avatars (
  user_id uuid primary key default auth.uid()
    references public.profiles (id) on delete cascade,
  image text not null
    check (char_length(image) <= 100000)
    check (image ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+={0,2}$')
);

alter table public.avatars enable row level security;

revoke all on public.avatars from anon, authenticated;
grant select, delete on public.avatars to authenticated;
grant insert (image), update (image) on public.avatars to authenticated;

create policy "Users manage their own picture"
  on public.avatars for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create function public.avatars_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- An upsert fires both the insert and the update trigger: ~20 changes a day.
  perform private.hit_rate_limit('avatar', 40, interval '1 day');
  return new;
end;
$$;

create trigger avatars_limits
  before insert or update on public.avatars
  for each row execute function public.avatars_limits();

revoke execute on function public.avatars_limits() from public, anon, authenticated;

-- Discord: that there is a picture, never the picture.
create function private.notify_avatar_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.discord_post('activity', private.embed(
    '🖼️ Profile picture added', 3900150,
    format('%s added a profile picture, which only they can see.', private.nick(new.user_id)),
    '[]'::jsonb, null, 'User ' || left(new.user_id::text, 8)
  ));
  return null;
end;
$$;

create trigger avatars_notify_added
  after insert on public.avatars
  for each row execute function private.notify_avatar_added();

revoke all on function private.notify_avatar_added() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Named setups: any number per simulation. Private. user_configs stays what
-- the Save button writes and the simulation opens with.
-- ---------------------------------------------------------------------------

create table public.saved_setups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  sim_id text not null check (sim_id ~ '^[A-Za-z0-9]{1,64}$'),
  name text not null
    check (char_length(btrim(name)) between 1 and 60)
    check (name !~ '[[:cntrl:]]'),
  inputs jsonb not null
    check (pg_column_size(inputs) <= 4096)
    check (public.is_valid_inputs(inputs)),
  created_at timestamptz not null default now()
);

create index saved_setups_user_idx on public.saved_setups (user_id, created_at desc);

alter table public.saved_setups enable row level security;

revoke all on public.saved_setups from anon, authenticated;
grant select, delete on public.saved_setups to authenticated;
grant insert (sim_id, name, inputs) on public.saved_setups to authenticated;

create policy "Users manage their own setups"
  on public.saved_setups for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create function public.saved_setups_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Also locks the user's counter, so two inserts at once can't both be the 100th.
  perform private.hit_rate_limit('setup', 60, interval '1 hour');
  if (select count(*) from public.saved_setups where user_id = new.user_id) >= 100 then
    raise exception 'too_many_setups';
  end if;
  return new;
end;
$$;

create trigger saved_setups_limits
  before insert on public.saved_setups
  for each row execute function public.saved_setups_limits();

revoke execute on function public.saved_setups_limits() from public, anon, authenticated;

-- Discord: the simulation, never the name, which is private.
create function private.notify_setup_saved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.discord_post('activity', private.embed(
    '🔖 Named setup saved', 3900150,
    format('%s saved a named %s setup to their account.', private.nick(new.user_id), private.sim_link(new.sim_id)),
    jsonb_build_array(
      private.field('Named setups', (select count(*) from public.saved_setups where user_id = new.user_id)::text)
    ),
    null, 'User ' || left(new.user_id::text, 8)
  ));
  return null;
end;
$$;

create trigger saved_setups_notify_saved
  after insert on public.saved_setups
  for each row execute function private.notify_setup_saved();

revoke all on function private.notify_setup_saved() from public, anon, authenticated;
