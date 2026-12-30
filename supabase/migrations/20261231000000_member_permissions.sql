-- Three optional permissions next to the profile answers, each its own yes:
-- emails with news and offers, invitations to research, and totals that combine
-- the answers with the account's activity. The wording is the one of
-- consent_version (CONSENT_VERSION in lib/community.ts). Everyone starts, and
-- every earlier member stays, at "no".
-- Apply it before deploying the site: the profile query reads these columns.

alter table public.member_details
  add column allow_email boolean not null default false,
  add column allow_research boolean not null default false,
  add column allow_activity boolean not null default false,
  -- Without the consent, which only members of 16 or more can give, no permission.
  add constraint member_details_permissions_need_consent check (
    consent_version is not null
    or not (allow_email or allow_research or allow_activity)
  );

grant insert (allow_email, allow_research, allow_activity),
      update (allow_email, allow_research, allow_activity)
  on public.member_details to authenticated;
