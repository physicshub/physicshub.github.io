-- "What describes you?" takes more than one answer: a student can also be a
-- developer. And the level can name the school of the member's country after the
-- international level: "upperSecondary:triennio". Same data and same purpose, so the consent stays the same.
--
-- Run it BEFORE deploying the code that uses it: the site reads the new column
-- with the profile. `role` stays only for pages still open on the old version,
-- and can be dropped later.

alter table public.member_details
  add column roles text[]
    check (
      cardinality(roles) between 1 and 5
      and roles <@ array['student', 'teacher', 'parent', 'developer', 'enthusiast']
    ),
  add constraint member_details_roles_need_consent
    check (roles is null or consent_version is not null);

update public.member_details set roles = array[role] where role is not null;

grant insert (roles), update (roles) on public.member_details to authenticated;

alter table public.member_details
  drop constraint member_details_level_check,
  add constraint member_details_level_check check (
    level ~ '^(elementary|lowerSecondary|upperSecondary|undergraduate)(:[a-z0-9]{1,20})?$'
  );
