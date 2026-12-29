// /community — the presets people published, for every simulation; with
// ?by=<nickname>, the public page of a member. One route for both: the export
// is static, so members can't have a path each.
import { Suspense } from "react";
import Community, { CommunityHead } from "./_components/Community";

export default function CommunityPage() {
  return (
    // The query is only known in the browser: until then, the heading.
    <Suspense
      fallback={
        <main className="pj account">
          <CommunityHead />
        </main>
      }
    >
      <Community />
    </Suspense>
  );
}
