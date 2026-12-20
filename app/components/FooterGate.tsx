"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

// Pages that should NOT show the footer.
// To hide it on another page later, add its path here.
const HIDE_FOOTER_ON = ["/contact"];

export default function FooterGate({ children }: { children: ReactNode }) {
  // The current URL path, e.g. "/", "/contact", "/work/taskforge"
  const pathname = usePathname();

  // On a listed page (or anything under it), render nothing
  const hidden = HIDE_FOOTER_ON.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  if (hidden) return null;

  // Everywhere else, show whatever was passed in (the real Footer)
  return <>{children}</>;
}