import { Metadata } from "next";
import { SITE_URL } from "@/app/(core)/constants/site.js";
import { DESCRIPTION as description } from "./_components/content.js";

// The root layout's `title.template` appends " | PhysicsHub"; keep the brand out
// of this `title`. OG/Twitter titles below are not templated.
export const metadata: Metadata = {
  title: "Contribute to Open-Source Physics Simulations",
  description,
  alternates: { canonical: "/contribute" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/contribute`,
    title: "Contribute to PhysicsHub – Open-Source Physics Simulations",
    description,
    images: ["/og/home.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contribute to PhysicsHub – Open-Source Physics Simulations",
    description,
    images: ["/og/home.jpg"],
  },
};

export default function ContributeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
