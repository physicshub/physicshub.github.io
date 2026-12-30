// app/(pages)/privacy/page.tsx
//
// The privacy policy. A server component: static text, in the server HTML,
// readable without JavaScript. Keep it in step with what the site actually
// does — when a feature starts sending data somewhere new (a new analytics
// tool, a new sign-in provider, a new email sender), add it to "Who else
// processes data" in the same change, and bump LAST_UPDATED.

import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/app/(core)/constants/site.js";

const LAST_UPDATED = "31 December 2026";
const CONTACT = "mattq@physicshub.app";

const description =
  "What PhysicsHub collects, why, who processes it, how long it is kept, and how to download or delete your data. Written for students, parents and teachers.";

export const metadata: Metadata = {
  // Root layout's `title.template` appends " | PhysicsHub".
  title: "Privacy Policy",
  description,
  alternates: { canonical: "/privacy" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/privacy`,
    title: "Privacy Policy | PhysicsHub",
    description,
    images: ["/og/home.jpg"],
  },
};

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <header className="legal-page__head">
        <h1>Privacy Policy</h1>
        <p className="legal-page__updated">Last updated: {LAST_UPDATED}</p>
        <p className="legal-page__lead">
          PhysicsHub is a free, open-source physics learning site used by
          students, many of them under 18. We collect as little as we can, never
          sell anything, and show no ads. This page explains exactly what
          happens to your data, in plain language.
        </p>
      </header>

      <section>
        <h2>1. Who is responsible</h2>
        <p>
          PhysicsHub is an open-source project run by its maintainer (the data
          controller). For anything about privacy or your data, write to{" "}
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. We aim to answer within
          30 days.
        </p>
      </section>

      <section>
        <h2>2. Using the site without an account</h2>
        <p>
          Every simulation and article works without an account. If you never
          sign in, we do not know who you are. What still happens:
        </p>
        <ul>
          <li>
            <strong>Settings stored in your browser.</strong> Your theme,
            language, school curriculum, saved simulation parameters, the last
            simulations you used, the days you used one and the articles you are
            writing are kept in your browser&apos;s local storage. They never
            leave your device unless you sign in and save them to your account
            (see below), or send an article for review. Drafts stay in the
            browser until you delete them, also after you sign out: on a shared
            computer, delete them when you finish. Your curriculum is guessed
            from your browser&apos;s time zone and language, on your device — no
            location lookup is made.
          </li>
          <li>
            <strong>Usage statistics, only if you say yes.</strong> We ask
            first, and nothing is loaded before your answer; &quot;Cookies&quot;
            at the bottom of every page changes it. We use Google Analytics and
            Microsoft Clarity to understand which pages are used and where the
            site is confusing or broken. They record pages visited, clicks,
            scrolling, the first time you use a simulation or change one of its
            parameters, sharing and publishing, device and browser type and an
            approximate location derived from your IP address, and use cookies
            to recognise a returning browser. Clarity can replay how a page was
            used; fields with personal data (your email, nickname and account
            page) are masked so they are never recorded.
          </li>
          <li>
            <strong>Feedback.</strong> If you use &quot;Leave feedback&quot;,
            your rating, your comment, the page you were on and your device type
            are posted to the maintainers&apos; Discord server. We also keep
            them in our database, with the date, your browser version, language,
            window size and theme and, if you are signed in, your account, to
            fix problems and follow up. Don&apos;t put personal information in
            the comment.
          </li>
          <li>
            <strong>Community activity.</strong> When you create, rename or
            delete an account, publish, like, report or delete a preset, save a
            configuration, a profile picture or an article draft to your account
            for the first time, save a named setup, receive a role badge, answer
            the optional questions about you, hit a rate limit, or propose a
            blog post, a notice is posted to the same Discord server so
            maintainers can follow and moderate the community. It contains your
            public nickname, the sign-in method you used, the preset or
            simulation involved and, for reports, the reason you wrote — never
            your email address, your picture, the name of a setup, the title or
            text of a draft, nor what you answered (that notice doesn&apos;t say
            who answered either).
          </li>
          <li>
            <strong>Translation.</strong> Languages without a finished
            translation use the Google Translate widget, which sends the page
            text to Google and sets a <code>googtrans</code> cookie with the
            chosen language.
          </li>
          <li>
            <strong>Hosting.</strong> Like any website, the servers that deliver
            the pages (GitHub Pages, and Vercel for some features) receive your
            IP address and browser details to do so, and may keep them in
            short-lived security logs. Your browser also asks GitHub for the
            project&apos;s star and contributor counts.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. If you create an account</h2>
        <p>
          An account is optional. It only adds publishing community presets,
          liking presets and syncing your saved parameters and article drafts
          across devices. We store:
        </p>
        <ul>
          <li>
            <strong>Your email address</strong>, or the GitHub account you sign
            in with — to sign you in. There are no passwords. It is never shown
            to other users, sold or given to sponsors. We use it to write to you
            only if you allow it (see &quot;Permissions&quot; below). With
            GitHub sign-in we receive your public GitHub profile (username,
            name, avatar, email) from GitHub; we use only the username, to
            suggest a nickname.
          </li>
          <li>
            <strong>A public nickname</strong>, which you choose at your first
            sign-in and can change on your{" "}
            <Link href="/account">account page</Link>. Please don&apos;t use
            your full real name. Members can be found by nickname in the{" "}
            <Link href="/community">community</Link>.
          </li>
          <li>
            <strong>What you publish</strong>: preset titles, descriptions and
            simulation parameters, and which preset you started from if you
            credit it. These are public, with your nickname, and listed together
            on your public page in the <Link href="/community">community</Link>.
            That page also shows the month you joined, how many likes and new
            versions your presets received, and your badges. Badges are worked
            out from what you do here (publishing, likes received, joining
            early) or given by us for a role, such as contributor.
          </li>
          <li>
            <strong>Your streak</strong>: everyone can see your current and
            longest streak and the dates of your latest run of days in a row,
            unless you turn off &quot;Show my streak and its badge on my public
            page&quot; on your <Link href="/account">account page</Link>. For
            accounts created before this option it is off until you turn it on.
          </li>
          <li>
            <strong>A profile picture</strong>, only if you upload one. It is
            made small in your browser, which also removes details such as where
            a photo was taken. Everyone can see it on your public page and in
            the list of members, unless you turn off &quot;Show my picture on my
            public page&quot;. Pictures uploaded when they were private stay
            private until you turn it on. Members can report a picture; one
            reported by several people is hidden. If you are under 16,
            don&apos;t use a photo of yourself.
          </li>
          <li>
            <strong>Private activity</strong>: your likes, the presets and
            pictures you report, your saved simulation parameters, the names you
            give them and the article drafts you save to your account, the days
            you used a simulation while signed in (for your streak), and when
            you last read your news. They are not shown to other users, except
            your streak as described above. The author of a preset sees how many
            people like it, never who.
          </li>
          <li>
            <strong>Answers about you</strong>, only if you give them and agree:
            your age band, what you do (student, teacher…), the level you study
            or teach and your country. They are optional, asked only from the
            age of 16, and your account works the same without them. If you
            choose &quot;Under 16&quot; or &quot;Not now&quot;, we only record
            that the question was asked. We keep the date of your agreement and
            the version of the text you agreed to.
          </li>
          <li>
            <strong>Permissions</strong>, only if you tick them when you give
            those answers. Each one is separate and off at first: emails with
            news about PhysicsHub, tools for teachers and offers from sponsors;
            emails inviting you to surveys and interviews; and combining your
            answers with your activity.
          </li>
          <li>
            <strong>Technical data</strong> the sign-in service keeps to protect
            accounts: sign-in times and the IP address of recent sign-ins, and
            anonymous counters that stop anyone from sending too many requests.
          </li>
        </ul>
        <p>
          Your session is kept in your browser&apos;s local storage (not an
          advertising cookie) until you sign out.
        </p>
      </section>

      <section>
        <h2>4. Why we process it (legal basis)</h2>
        <ul>
          <li>
            <strong>Running the account you asked for</strong> (sign-in,
            publishing, likes, syncing): performance of the service you
            requested — GDPR Art. 6(1)(b).
          </li>
          <li>
            <strong>Keeping the site safe</strong> (rate limits, reports, hiding
            abusive content, security logs): our legitimate interest in
            protecting users — Art. 6(1)(f).
          </li>
          <li>
            <strong>Answers about you</strong>: your consent — Art. 6(1)(a). We
            use them to know who the site is for and, to help fund it, to share
            totals with partners such as sponsors (for example &quot;40% are
            teachers&quot;), never for groups so small that someone could be
            recognised. We don&apos;t give partners your answers, and we
            don&apos;t use them to decide what you see. For any other use we
            would ask you again. You can change or delete them on your{" "}
            <Link href="/account">account page</Link> at any time.
          </li>
          <li>
            <strong>Emails and combined totals</strong>: your consent, separate
            for each one — Art. 6(1)(a). If you allow emails with news and
            offers, or invitations to surveys and interviews, we send them
            ourselves and may use your answers to choose who gets them (for
            example, only teachers); sponsors never receive your address. If you
            allow combined totals, we join your answers with the days you used a
            simulation, the setups you saved and the presets you published, and
            share only totals, with the same care for small groups. You can
            withdraw each permission on your{" "}
            <Link href="/account">account page</Link> at any time, and your
            account works the same.
          </li>
          <li>
            <strong>Usage statistics</strong> (Google Analytics, Microsoft
            Clarity): your consent — Art. 6(1)(a). You can refuse or withdraw it
            at any time without losing access to anything.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Children</h2>
        <p>
          PhysicsHub is built for school use and needs no account at all. If you
          are under 16 (or under the age of digital consent in your country,
          which is between 13 and 16 in the EU and 13 in the United States),
          please ask a parent, guardian or teacher before creating an account —
          where the law requires it, they must give consent for you. We
          don&apos;t knowingly create accounts for children under 13. If you are
          a parent and believe your child has an account without your consent,
          write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a> and we will
          delete it.
        </p>
      </section>

      <section>
        <h2>6. Who else processes data</h2>
        <p>
          We use these providers to run the site. Each processes data only for
          the purpose listed, under its own data protection terms:
        </p>
        <div className="legal-page__table">
          <table>
            <thead>
              <tr>
                <th>Provider</th>
                <th>Used for</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Supabase</td>
                <td>Accounts and the community database</td>
                <td>
                  Account and community data (section 3), feedback messages
                </td>
              </tr>
              <tr>
                <td>GitHub (Microsoft)</td>
                <td>Hosting (GitHub Pages), GitHub sign-in, star counts</td>
                <td>
                  IP address, browser details; your GitHub profile if you sign
                  in with it
                </td>
              </tr>
              <tr>
                <td>Vercel</td>
                <td>Hosting for the blog editor</td>
                <td>IP address, browser details</td>
              </tr>
              <tr>
                <td>Google</td>
                <td>Google Analytics, Google Translate widget</td>
                <td>Usage data, page text, cookies</td>
              </tr>
              <tr>
                <td>Microsoft</td>
                <td>Microsoft Clarity</td>
                <td>Usage data, masked session recordings, cookies</td>
              </tr>
              <tr>
                <td>Discord</td>
                <td>Receiving feedback and community activity notices</td>
                <td>
                  Your rating, comment, page and device type; your nickname,
                  sign-in method, presets, likes, reports and their reasons
                </td>
              </tr>
              <tr>
                <td>Email delivery service</td>
                <td>Sending sign-in links, and the emails you allow</td>
                <td>Your email address</td>
              </tr>
              <tr>
                <td>Cloudflare</td>
                <td>Forwarding the emails you write to us</td>
                <td>Your email address and your message</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Some of these providers are based in the United States, so data may be
          transferred outside the European Union. Where that happens it is
          covered by the EU–US Data Privacy Framework or by the European
          Commission&apos;s Standard Contractual Clauses.
        </p>
      </section>

      <section>
        <h2>7. How long we keep it</h2>
        <ul>
          <li>
            Account data and everything you published: until you delete it or
            delete your account. Deleting your account removes your profile,
            picture, presets, likes, reports, saved parameters, article drafts,
            answers and active days immediately.
          </li>
          <li>
            Answers about you and permissions: until you delete them on your
            account page or delete your account.
          </li>
          <li>
            Presets hidden after reports: until a maintainer reviews them, then
            restored or deleted.
          </li>
          <li>
            Sign-in and security logs at our providers: for the short period
            they keep them (typically days to a few weeks).
          </li>
          <li>
            Usage statistics: Google Analytics keeps them for up to 14 months,
            Microsoft Clarity for up to 13 months (recordings for up to 30
            days).
          </li>
          <li>
            Feedback messages: until the maintainers delete them. If you delete
            your account, they stay without any link to you.
          </li>
        </ul>
      </section>

      <section>
        <h2>8. Your rights</h2>
        <p>
          You can, at any time and free of charge: see the data we hold about
          you, correct it, download it, object to its use, restrict it, and
          delete it. Most of this is self-service on your{" "}
          <Link href="/account">account page</Link>:{" "}
          <strong>Download my data</strong> gives you everything in one file,
          and <strong>Delete my account</strong> erases it. For anything else,
          write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. If you think we
          have not handled your data properly, you can also complain to your
          national data protection authority (in Italy, the Garante per la
          protezione dei dati personali).
        </p>
      </section>

      <section>
        <h2>9. Security</h2>
        <p>
          Connections are encrypted (HTTPS). There are no passwords to leak.
          Access rules are enforced in the database itself, so one user can
          never read another user&apos;s private data, and every kind of write
          is rate-limited. The code is open source, so anyone can check how it
          works.
        </p>
      </section>

      <section>
        <h2>10. Changes</h2>
        <p>
          When this policy changes, we update the date at the top. Significant
          changes are also announced in the project&apos;s release notes on
          GitHub.
        </p>
      </section>
    </main>
  );
}
