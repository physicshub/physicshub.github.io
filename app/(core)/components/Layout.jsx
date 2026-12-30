"use client";
import Header from "./Header";
import Footer from "./Footer";
import NavigationWatchdog from "./NavigationWatchdog";
import useTranslation from "../hooks/useTranslation.ts";

// The lights in the margins (styles/layout/backdrop.css): the line of the squared
// paper they run on, counted from the middle of the page, and when they start.
const LIGHTS = [
  [-14, "2s"],
  [14, "11s"],
];

export default function Layout({ children }) {
  const { meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  return (
    <>
      <div className="backdrop" aria-hidden="true">
        {LIGHTS.map(([at, wait]) => (
          <i key={at} style={{ "--at": at, "--wait": wait }} />
        ))}
      </div>
      <NavigationWatchdog />
      <Header />
      <div
        style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}
        className={isCompleted ? "notranslate" : ""}
      >
        <div style={{ flex: 1 }}>{children}</div>
        <Footer />
      </div>
    </>
  );
}
