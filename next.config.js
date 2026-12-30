import { existsSync } from "fs";
import path from "path";
import packageJson from "./package.json" with { type: "json" };
import { SITE_URL } from "./app/(core)/constants/site.js";

// This app is built in two modes.
//
//   npm run build         → a normal Next.js app: `app/api` is present, so the
//                           route handlers (OAuth sign-in, blog publishing)
//                           actually run server-side. This is what Vercel uses,
//                           and what you want locally.
//   npm run build:static  → the GitHub Pages export. `output: "export"` cannot
//                           coexist with request-time route handlers, so
//                           scripts/strip-api-for-static-export.js moves
//                           `app/api` aside first (and restores it after).
//
// The absence of `app/api` is therefore the switch: one source of truth, set by
// the strip script rather than by an env var, so it behaves identically in CI,
// on Vercel and on any contributor's machine (Windows included).
const shouldStaticExport = !existsSync(path.resolve("app/api"));

// The Vercel copy sends its visitors to the real domain, so search engines see
// one site. The article editor and the API it needs only work there, so they stay.
// 301 and not `permanent` (308): Search Console's change of address asks for a 301.
const VERCEL_HOST = [{ type: "host", value: "physicshub-github.vercel.app" }];
const redirects = async () => [
  { source: "/", has: VERCEL_HOST, destination: SITE_URL, statusCode: 301 },
  {
    source: "/:path((?!api/|_next/|blog/create).+)",
    has: VERCEL_HOST,
    destination: `${SITE_URL}/:path`,
    statusCode: 301,
  },
];

const nextConfig = {
  ...(shouldStaticExport ? { output: "export" } : { redirects }),
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
