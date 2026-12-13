"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "../lib/motion";

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    // Reduced motion: plain native scrolling, no smoothing
    if (prefersReducedMotion()) {
      const lock = () => {
        document.documentElement.style.overflow = "hidden";
      };
      const unlock = () => {
        document.documentElement.style.overflow = "";
      };
      const jump = (e: Event) => {
        document.querySelector((e as CustomEvent<string>).detail)?.scrollIntoView();
      };
      window.addEventListener("menu:open", lock);
      window.addEventListener("menu:close", unlock);
      window.addEventListener("scroll:to", jump);
      return () => {
        window.removeEventListener("menu:open", lock);
        window.removeEventListener("menu:close", unlock);
        window.removeEventListener("scroll:to", jump);
      };
    }

    const lenis = new Lenis({ lerp: 0.08 });

    // The intro plays on the home page, so hold scrolling until it lifts
    if (window.location.pathname === "/") lenis.stop();
    const hold = () => lenis.stop();
    const start = () => lenis.start();
    window.addEventListener("intro:start", hold);
    window.addEventListener("intro:done", start);

    // The menu overlay pauses scrolling while it is open
    window.addEventListener("menu:open", hold);
    window.addEventListener("menu:close", start);

    // Anything can ask the page to glide to a section
    const scrollTo = (e: Event) => {
      lenis.scrollTo((e as CustomEvent<string>).detail);
    };
    window.addEventListener("scroll:to", scrollTo);

    // Links to a #section on the current page glide instead of jumping
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.("a") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("data-native")) return;

      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      if (url.pathname === window.location.pathname && url.hash) {
        const target = document.querySelector<HTMLElement>(url.hash);
        if (target) {
          e.preventDefault();
          e.stopPropagation();
          lenis.scrollTo(target);
          window.history.pushState(null, "", url.hash);
        }
      } else if (a.getAttribute("href") === "/" && window.location.pathname === "/") {
        e.preventDefault();
        e.stopPropagation();
        lenis.scrollTo(0);
      }
    };
    document.addEventListener("click", onClick, true);

    // Keep GSAP's scroll animations in sync with Lenis
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      window.removeEventListener("intro:start", hold);
      window.removeEventListener("intro:done", start);
      window.removeEventListener("menu:open", hold);
      window.removeEventListener("menu:close", start);
      window.removeEventListener("scroll:to", scrollTo);
      document.removeEventListener("click", onClick, true);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}