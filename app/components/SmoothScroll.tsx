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

    // anchors: true makes #links glide to their section
    const lenis = new Lenis({ lerp: 0.08, anchors: true });

    // Hold scrolling until the intro lifts
    lenis.stop();
    const start = () => lenis.start();
    window.addEventListener("intro:done", start);

    // The menu overlay pauses scrolling while it is open
    const pause = () => lenis.stop();
    const resume = () => lenis.start();
    window.addEventListener("menu:open", pause);
    window.addEventListener("menu:close", resume);

    // Anything can ask the page to glide to a section
    const scrollTo = (e: Event) => {
      lenis.scrollTo((e as CustomEvent<string>).detail);
    };
    window.addEventListener("scroll:to", scrollTo);

    // Keep GSAP's scroll animations in sync with Lenis
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      window.removeEventListener("intro:done", start);
      window.removeEventListener("menu:open", pause);
      window.removeEventListener("menu:close", resume);
      window.removeEventListener("scroll:to", scrollTo);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}