// constants/site.js
//
// Single source of truth for the public identity of the site. Kept as plain JS
// (not .ts) so plain Node ESM (scripts/, site-seo-kit.config.mjs) can import it
// directly alongside the app.

export const SITE_URL = "https://physicshub.app";
export const SITE_NAME = "PhysicsHub";
export const REPO_URL = "https://github.com/physicshub/physicshub.github.io";
export const DISCORD_URL = "https://discord.gg/hT68DTcwfD";
export const KOFI_URL = "https://ko-fi.com/W7W41MA4Y1";

// Appended to every page <title> via the root layout's `title.template`.
// Child routes must NOT re-add this suffix in their own `title` strings.
export const TITLE_SUFFIX = ` | ${SITE_NAME}`;

// Stable JSON-LD @id anchors for the two site-wide entities defined in
// app/layout.tsx. Referenced from per-page graphs (publisher, isPartOf, …).
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
