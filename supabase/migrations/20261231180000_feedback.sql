-- The feedback dialog, kept: until now it only reached Discord. Readers send it
-- with or without an account; only the maintainers (dashboard) read it, and
-- everyone their own. The Discord notice still comes from the browser
-- (utils/sendFeedback.ts), so there is no notify trigger here.

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- Null: sent without an account, or the account was deleted since.
  user_id uuid default auth.uid()
    references public.profiles (id) on delete set null,
  -- Null: the dialog once let people send without a rating (from Discord).
  rating smallint check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 4000),
  page text not null check (char_length(page) <= 300),
  -- For the messages from Discord, only the device part.
  user_agent text check (char_length(user_agent) <= 500),
  language text check (char_length(language) <= 35),
  -- Of the window, in CSS pixels: "1440x900".
  viewport text check (viewport ~ '^[0-9]{1,5}x[0-9]{1,5}$'),
  theme text check (theme in ('light', 'dark')),
  -- Only for the messages copied from Discord, so none is copied twice.
  discord_message_id text unique
);

create index feedback_latest_idx on public.feedback (created_at desc);
create index feedback_user_idx on public.feedback (user_id);

alter table public.feedback enable row level security;

revoke all on public.feedback from anon, authenticated;
grant select on public.feedback to authenticated;
-- user_id and created_at are out of reach: the database sets them.
grant insert (rating, comment, page, user_agent, language, viewport, theme)
  on public.feedback to anon, authenticated;

create policy "Anyone sends feedback as themselves"
  on public.feedback for insert
  to anon, authenticated
  with check (user_id is not distinct from (select auth.uid()));

create policy "Users see their own feedback"
  on public.feedback for select
  to authenticated
  using (user_id = (select auth.uid()));

create function public.feedback_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.hit_rate_limit('feedback', 10, interval '1 day');
  -- Without an account there is nobody to count: one limit for all of them.
  -- Past it the message still reaches Discord. auth.role() is null in the
  -- dashboard, which is never limited.
  if auth.role() = 'anon' and (
    select count(*) from public.feedback
    where user_id is null and created_at > now() - interval '1 hour'
  ) >= 100 then
    raise exception 'rate_limited';
  end if;
  return new;
end;
$$;

create trigger feedback_limits
  before insert on public.feedback
  for each row execute function public.feedback_limits();

revoke execute on function public.feedback_limits() from public, anon, authenticated;
