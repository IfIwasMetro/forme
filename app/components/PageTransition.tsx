"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { prefersReducedMotion } from "../lib/motion";

const HIDDEN = "inset(100% 0% 0% 0%)"; // collapsed below the screen
const COVERING = "inset(0% 0% 0% 0%)"; // fills the screen
const EXITED = "inset(0% 0% 100% 0%)"; // collapsed above the screen

export default function PageTransition() {
  const panel = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const busy = useRef(false); // a transition is running
  const waiting = useRef(false); // covered, waiting for the new page
  const fallback = useRef<number | undefined>(undefined);

  // Lift the wipe away and tell the new page it can start
  const reveal = () => {
    document.documentElement.removeAttribute("data-transitioning");
    window.dispatchEvent(new Event("transition:reveal"));
    gsap.to(panel.current, {
      clipPath: EXITED,
      duration: 0.8,
      ease: "power4.inOut",
      onComplete: () => {
        gsap.set(panel.current, { clipPath: HIDDEN });
        busy.current = false;
      },
    });
  };

  // The new page has arrived: reveal it
  useEffect(() => {
    if (!waiting.current) return;
    waiting.current = false;
    window.clearTimeout(fallback.current);
    // wait two frames so the new page has painted
    requestAnimationFrame(() => requestAnimationFrame(reveal));
  }, [pathname]);

  useEffect(() => {
    const navigate = (href: string) => {
      if (busy.current) return;
      busy.current = true;
      document.documentElement.setAttribute("data-transitioning", "true");

      gsap.to(panel.current, {
        clipPath: COVERING,
        duration: 0.8,
        ease: "power4.inOut",
        onComplete: () => {
          waiting.current = true;
          router.push(href);
          // safety net: never leave the screen covered
          fallback.current = window.setTimeout(() => {
            if (waiting.current) {
              waiting.current = false;
              reveal();
            }
          }, 4000);
        },
      });
    };

    // Catch clicks on links that lead to another page
    const onClick = (e: MouseEvent) => {
      if (prefersReducedMotion()) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;

      const a = (e.target as Element | null)?.closest?.("a") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.hasAttribute("data-native")) {
        return;
      }

      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // same page: the smooth scroller handles those
      if (url.pathname === window.location.pathname) return;

      e.preventDefault();
      e.stopPropagation();
      navigate(url.pathname + url.search + url.hash);
    };

    // Other components (like the menu) can ask for a transition too
    const onGo = (e: Event) => {
      const href = (e as CustomEvent<string>).detail;
      if (prefersReducedMotion()) router.push(href);
      else navigate(href);
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("page:go", onGo);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("page:go", onGo);
    };
  }, [router]);

  return (
    <div
      ref={panel}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-60 flex items-center justify-center bg-cobalt"
      style={{ clipPath: HIDDEN }}
    >
      <span className="font-display text-[clamp(3rem,10vw,9rem)] leading-none tracking-tight text-white">
        forme
      </span>
    </div>
  );
}