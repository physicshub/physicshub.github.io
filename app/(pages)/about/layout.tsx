import { Metadata } from "next";
import { SITE_URL } from "@/app/(core)/constants/site.js";
import { DESCRIPTION as description } from "./_components/content.js";

// The root layout's `title.template` appends " | PhysicsHub"; keep the brand out
// of this `title` to avoid "… PhysicsHub | PhysicsHub". OG/Twitter titles below
// are not templated, so they keep the standalone form.
export const metadata: Metadata = {
  title: "About – Free Physics Simulations for School",
  description,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/about`,
    title: "About PhysicsHub – Free Physics Simulations for School",
    description,
    images: ["/og/home.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "About PhysicsHub – Free Physics Simulations for School",
    description,
    images: ["/og/home.jpg"],
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
