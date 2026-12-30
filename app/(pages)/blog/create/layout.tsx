import { Metadata } from "next";

// The article editor is an authenticated app screen, not a search landing page.
export const metadata: Metadata = {
  // Root layout's `title.template` appends " | PhysicsHub".
  title: "Write an article",
  robots: { index: false, follow: true },
  alternates: { canonical: "/blog/create" },
};

export default function CreateBlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
