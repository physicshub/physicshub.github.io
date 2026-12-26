-- The site moved from physicshub.github.io to physicshub.app: point the links
-- in the Discord embeds at the new address. Only the URLs change.

create or replace function private.sim_link(p_sim text)
returns text
language sql
immutable
set search_path = ''
as $$
  select format('[%s](https://physicshub.app/simulations/%s)', p_sim, p_sim);
$$;

create or replace function private.preset_url(p_sim text, p_inputs jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'https://physicshub.app/simulations/' || p_sim || coalesce('?' || (
    select string_agg(private.urlencode(key) || '=' || private.urlencode(value #>> '{}'), '&' order by key)
    from jsonb_each(p_inputs)
  ), '');
$$;
