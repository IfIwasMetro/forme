"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    // anchors: true makes #links glide to their section
    const lenis = new Lenis({ lerp: 0.08, anchors: true });

    // Hold scrolling until the intro lifts
    lenis.stop();
    const start = () => lenis.start();
    window.addEventListener("intro:done", start);

    // Keep GSAP's scroll animations in sync with Lenis
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      window.removeEventListener("intro:done", start);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}