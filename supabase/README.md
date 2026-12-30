# Community backend (Supabase)

Accounts, community presets, likes/reports and cloud-saved configurations run on
one free Supabase project. The site stays a static export: the browser talks to
Supabase directly with the public anon key, and **all rules live in the
database** (`migrations/`), never in the client.

Without `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` the whole
community layer switches itself off, so forks and local checkouts need none of this.

## What the database enforces

| Threat                                        | Defence (migration)                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reading someone's private data                | RLS: the streak (public while `show_streak` is on), profile pictures (others get them only from `private.public_picture()`, while `shared` is on), saved configs, named setups, article drafts, profile answers, active days, likes and reports are readable only by their owner; anon sees only the public columns of presets and nicknames (column grants)      |
| Writing as someone else / to protected fields | RLS `with check (auth.uid())`; column grants make `featured`, `hidden` and the counters unwritable by users                                                                                                                                                                                                                                                       |
| Spam / flooding                               | Per-user rate limits in the hidden `private` schema: presets 3/min & 20/day, likes 120/h, reports 20/day, saved configs ~60 saves/h, article drafts 60 saves/h (at most 10 of ~1 MB each), named setups 60/h (at most 100), picture changes ~20/day, renames 5/day, profile answers ~10/day, feedback 10/day (100/h for all visitors without an account together) |
| Malicious preset payloads                     | `inputs` must be a flat object of ≤64 short keys with number/boolean/≤32-char string values; the browser re-validates each value against the simulation's config (hex colours only, select values only from their options)                                                                                                                                        |
| Link spam                                     | No URLs in preset titles/descriptions or nicknames                                                                                                                                                                                                                                                                                                                |
| Bait-and-switch                               | Presets can't be edited after publishing, only deleted                                                                                                                                                                                                                                                                                                            |
| Anonymous accounts                            | Sign-up assigns only a suggestion: `presets_need_nickname` refuses to publish until the user has sent a nickname (`nickname_chosen`, not writable), and `Physicist-xxxxxx` names are refused                                                                                                                                                                      |
| Impersonation                                 | Nicknames unique (case-insensitive); nothing like "PhysicsHub", "admin", "moderator", "official"                                                                                                                                                                                                                                                                  |
| Like inflation / griefing by report           | No liking your own presets; reporting needs an account ≥ 24 h old and never your own preset; 3 reports hide a preset, or a member's picture, pending review                                                                                                                                                                                                       |
| GDPR                                          | Data export and self-service account deletion on `/account` (cascades to everything)                                                                                                                                                                                                                                                                              |

## One-time setup

1. **Create a project** at <https://supabase.com> (free plan; pick an EU region
   if most readers are in Europe). Tick _Enable automatic RLS_.
2. **Apply the schema** in order, in _SQL Editor → New query → Run_ (or
   `supabase db push` with the CLI linked to the project):
   1. `migrations/20260924000000_community.sql`
   2. `migrations/20260925000000_hardening.sql`
   3. `migrations/20260926000000_official_presets.sql` — one or two featured
      starter presets per simulation, signed by a banned, password-less "PhysicsHub" system account
   4. `migrations/20261111000000_discord_notifications.sql` — Discord embeds
      for every community event (see "Discord notifications" below)
   5. `migrations/20261226000000_custom_domain.sql` — points the links in those
      embeds at physicshub.app
   6. `migrations/20261228000000_article_drafts.sql` — private article drafts of
      the editor (`/blog/create`)
   7. `migrations/20261229000000_account_features.sql` — nickname chosen at the
      first sign-in, private profile pictures, named setups. Run it **before**
      deploying the code that uses it: without it no nickname can be read
   8. `migrations/20261230000000_retention.sql` — optional profile answers with
      their consent, active days (streak), remix credits, notifications. Run it
      **before** deploying the code that uses it: without it no presets list or
      nickname can be read
   9. `migrations/20261231000000_member_permissions.sql` — the three optional
      permissions next to the profile answers. Run it **before** deploying the
      code that uses it: without it no profile can be read
   10. `migrations/20261231120000_member_profiles.sql` — members' public pages:
       roles, badges, the streak its owner chose to show, badge notifications.
       Run it **before** deploying the code that uses it: without it members'
       pages don't open
   11. `migrations/20261231180000_feedback.sql` — the messages of the feedback
       dialog, with or without an account
   12. `migrations/20261231200000_public_pictures.sql` — pictures on members'
       pages and their reports, the search of members, the streak shown by
       default for new accounts. Run it **before** deploying the code that uses
       it: without it no profile can be read
   13. `migrations/20261231210000_member_roles.sql` — more than one role in the
       profile answers, and levels named after each country's schools. Run it **before** deploying the code that uses it:
       without it no profile can be read
   14. `migrations/20261231220000_stress_test_presets.sql` — the three levels of
       the browser stress test, as featured presets
3. **Auth → URL Configuration**
   - Site URL: `https://physicshub.app`
   - Redirect URLs — exactly these, no broader wildcards:
     `https://physicshub.app/**`, `http://localhost:3000/**`, and your
     Vercel domain `https://<app>.vercel.app/**`.
4. **Auth → Providers**
   - _Email_: on by default (magic link). The built-in mailer is heavily
     rate-limited (a few emails per hour). For real traffic, add free SMTP
     under _Auth → SMTP Settings_ (e.g. Resend or Brevo free tiers).
   - _Email templates_ (_Auth → Email Templates_): paste the files in
     `templates/`; the repo copy is the source, the dashboard doesn't read it.
     `confirm-signup.html` goes in "Confirm signup" (first sign-in), subject
     `Confirm your email for PhysicsHub`; `magic-link.html` in "Magic Link"
     (every later one), subject `Your PhysicsHub sign-in link`. Keep
     `{{ .ConfirmationURL }}`: it is the sign-in link. They say the link lasts
     an hour, so change that line if you change the email OTP expiration.
   - _GitHub_: create an OAuth App at <https://github.com/settings/developers>
     with callback `https://<project-ref>.supabase.co/auth/v1/callback`; paste
     client id/secret. (This is a separate app from the blog editor's
     `GITHUB_CLIENT_ID`, whose callback points at `/api/auth/github/callback`.)
   - _Google_ (not enabled yet): create an OAuth client (Web) in Google Cloud
     Console with the same Supabase callback URL; paste client id/secret, then
     add `"google"` to `OAUTH_PROVIDERS` in `app/(core)/lib/supabase.ts` so the
     sign-in dialog shows its button.
   - Leave _Anonymous sign-ins_ **off**.
5. **Hardening settings** (dashboard, one-off):
   - _Project Settings → Data API → Max rows_: `100` (caps what any single
     request can return; the site never asks for more than 60).
   - _Database → Extensions_: disable `pg_graphql` if it is enabled — the site
     only uses the REST API, so it is attack surface for nothing.
   - _Authentication → Rate Limits_: keep the defaults (they cap sign-in
     emails and sign-ups per IP).
   - _Advisors → Security Advisor_: run it after the migrations; it should
     report no errors.
6. **Env vars** (_Project Settings → API Keys_: URL + **publishable** key, never
   the secret one):
   - local: `.env` or `.env.local`
   - GitHub Pages: repo _Settings → Secrets and variables → Actions →
     Variables_ → `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     (read by `release.yml` and `supabase-keepalive.yml`)
   - Vercel: _Project → Settings → Environment Variables_, same two names.

## Moderation (no dashboard to build)

Everything is in _Table Editor → presets_:

- **Feature a preset**: set `featured = true` (shown first, with a badge).
- **Review hidden presets**: filter `hidden = true`. They were reported by 3
  users. Set `hidden = false` to restore, or delete the row.
- **Ban a user**: _Authentication → Users → … → Ban_, or delete the user (cascades
  to everything they published).

- **Review reported pictures**: the alert in Discord has the user's id. Three
  rows in `picture_reports` hide whatever picture that member has, also a new
  one: delete the rows to show it again, or the row in `avatars` to remove it.
- **Read the feedback**: _Table Editor → feedback_. `user_id` links to the
  member's profile; it is empty for who had no account. Rows with a
  `discord_message_id` were copied from the Discord channel.

## Badges

Most badges are worked out by `private.badges_of()` from what a member did, and
need nothing. Its goals are repeated in `app/(core)/data/badges.js`, which
explains them to the reader: change both.

Roles are given by hand, in _SQL Editor_: `owner`, `moderator`, `contributor`,
`author`, `bug_hunter`, `supporter`. The member finds the badge in their news.

```sql
insert into public.member_badges (user_id, badge)
select id, 'contributor' from public.profiles
where display_name in ('Nickname', 'Another one')
on conflict do nothing;
```

Contributors who signed in with GitHub can be found by their GitHub name:

```sql
insert into public.member_badges (user_id, badge)
select user_id, 'contributor' from auth.identities
where provider = 'github'
  and lower(identity_data ->> 'user_name') in ('octocat', 'another')
on conflict do nothing;
```

To take one back, delete its row. A new role needs its id in the table's `check`,
an entry in `data/badges.js`, and a drawing and a colour (`Badges.tsx`,
`community.css`).

## Who uses the site (profile answers)

`member_details` holds the optional answers of members aged 16 or more, each
with the consent it was given under (`consent_version`, `consented_at`). What
that consent allows is in the privacy policy: knowing who the site is for, and
sharing **totals**. Three columns hold separate permissions, off by default:
`allow_email` (news and sponsors' offers), `allow_research` (surveys and
interviews) and `allow_activity` (totals combined with active days, saved setups
and published presets). So:

- never export single rows to anyone;
- join them to emails only for members with `allow_email` or `allow_research`,
  each for its own purpose. Read the list again before every sending, because a
  permission can be withdrawn, and put a way to unsubscribe in every email;
- join them to activity only for members with `allow_activity`;
- a new purpose means a new wording, a new `CONSENT_VERSION`
  (`app/(core)/lib/community.ts`) and a new question: old answers keep the old
  version and can't be reused for it.

`level` is the international level, followed by the school where the country has
its own (`upperSecondary:triennio`): group by `split_part(level, ':', 1)` to
compare countries.

Totals to share, without groups small enough to recognise someone:

```sql
select role, country, count(*) as members -- counted once in each of their roles
from public.member_details, unnest(roles) as role
where consent_version is not null
group by role, country
having count(*) >= 10
order by members desc;
```

## Discord notifications

The database posts an embed to Discord for every community event, through
`pg_net` from triggers — never from the browser, so events can't be faked or
suppressed and the webhook URLs stay secret. Create two webhooks in Discord
(_Channel settings → Integrations → Webhooks_) and store them in Vault once:

```sql
select vault.create_secret('https://discord.com/api/webhooks/…', 'discord_webhook_activity');
select vault.create_secret('https://discord.com/api/webhooks/…', 'discord_webhook_moderation');
```

| Channel      | Events                                                                                                                                                                                                                                                                                                                           |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activity`   | role badge given, new account, nickname change, account deleted, new preset, preset deleted, like, unlike, like milestones (10/25/50/…), first cloud save, named setup (never its name), first profile picture (never the picture), new article draft (never its title or text), profile questions answered (never who nor what) |
| `moderation` | report of a preset or a picture, preset auto-hidden, picture hidden, featured/hidden/restored from the dashboard, rate limit hit                                                                                                                                                                                                 |

`moderation` falls back to `activity` when unset; with neither set nothing is
sent. To change a URL: `select vault.update_secret(id, 'new-url') from
vault.secrets where name = 'discord_webhook_activity';`. Rows removed by a
cascade (a deleted account's presets and likes) are not notified one by one.
Rate limits are reported by `report_rate_limit()`, which the browser calls on a
`rate_limited` error: the rejected write rolls back anything it queued, so the
function re-checks the counters and alerts once per window. Blog proposals come
from `/api/publish` with the server-only `DISCORD_WEBHOOK_URL_ACTIVITY` env var
(set it on Vercel; the same URL as the `activity` secret).

When you add a community write path, give it a notify trigger next to its
limiter trigger, built from the `private.embed` / `private.field` helpers.
(`active_days` has none on purpose: one notice per member per day. Nor has
`show_streak`, a privacy choice.)

## Staying free

- Free projects pause after ~7 days without requests. Normal traffic prevents
  it; `.github/workflows/supabase-keepalive.yml` pings every 3 days as a
  safety net.
- The site's request budget is small by design (see the header of
  `app/(core)/lib/community.ts`): the SDK isn't even downloaded for visitors
  who never signed in until they open sign-in or scroll to the presets; a
  simulation's presets cost one request per visit, only once the section is
  near the viewport.
- The free plan has a hard spend cap: exceeding a quota degrades the service
  until the next month, it never produces a bill.
