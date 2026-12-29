import { Metadata } from "next";
import { SITE_URL } from "@/app/(core)/constants/site.js";

const description =
  "Physics simulation setups published by students, teachers and curious people. Open one, change its values and share your own version.";

export const metadata: Metadata = {
  // Root layout's `title.template` appends " | PhysicsHub".
  title: "Community – Shared Simulation Setups",
  description,
  // Also for a member's page (?by=nickname): people are not search results.
  alternates: { canonical: "/community" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/community`,
    title: "Community – Shared Simulation Setups | PhysicsHub",
    description,
    images: ["/og/library.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Community – Shared Simulation Setups | PhysicsHub",
    description,
    images: ["/og/library.jpg"],
  },
};

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
