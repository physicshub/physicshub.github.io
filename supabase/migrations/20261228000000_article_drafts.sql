-- Article drafts: articles being written in /blog/create, kept in the account
-- so they can be continued on another device. Private, like user_configs:
-- nothing here is ever shown to anyone but its author.

create table public.article_drafts (
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  -- Chosen by the browser, which already knows the draft by this id. Keyed with
  -- the user, so an id can be neither guessed nor taken by someone else.
  id uuid not null,
  title text not null default '' check (char_length(title) <= 300),
  -- Pictures travel inside the article as data URLs, hence the size.
  content jsonb not null
    check (jsonb_typeof(content) = 'object')
    check (jsonb_typeof(content -> 'sections') is not distinct from 'array')
    check (octet_length(content::text) <= 1100000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.article_drafts enable row level security;

-- updated_at is out of the users' reach: the browser compares it to notice that
-- a draft was changed from another device before overwriting it.
revoke all on public.article_drafts from anon, authenticated;
grant select, delete on public.article_drafts to authenticated;
grant insert (id, title, content) on public.article_drafts to authenticated;
grant update (title, content) on public.article_drafts to authenticated;

create policy "Users manage their own drafts"
  on public.article_drafts for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create trigger article_drafts_touch_updated_at
  before update on public.article_drafts
  for each row execute function public.touch_updated_at();

-- At most 60 saves an hour and 10 drafts a user (about 10 MB).
create function public.article_drafts_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Also locks the user's counter, so two inserts at once can't both be the 10th.
  perform private.hit_rate_limit('draft', 60, interval '1 hour');
  if tg_op = 'INSERT' and (
    select count(*) from public.article_drafts where user_id = new.user_id
  ) >= 10 then
    raise exception 'too_many_drafts';
  end if;
  return new;
end;
$$;

create trigger article_drafts_limits
  before insert or update on public.article_drafts
  for each row execute function public.article_drafts_limits();

revoke execute on function public.article_drafts_limits() from public, anon, authenticated;

-- Discord: that a draft was started, never its title or its text.
create function private.notify_draft_saved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.discord_post('activity', private.embed(
    '✏️ New article draft', 3900150,
    format('%s saved a new article draft to their account.', private.nick(new.user_id)),
    jsonb_build_array(
      private.field('Drafts', (select count(*) from public.article_drafts where user_id = new.user_id)::text)
    ),
    null, 'User ' || left(new.user_id::text, 8)
  ));
  return null;
end;
$$;

create trigger article_drafts_notify_saved
  after insert on public.article_drafts
  for each row execute function private.notify_draft_saved();

revoke all on function private.notify_draft_saved() from public, anon, authenticated;
