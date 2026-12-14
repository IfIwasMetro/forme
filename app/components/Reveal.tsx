"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "../lib/motion";

// Fades and lifts its content into place when it comes into view
export default function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = el.current;
    if (!node) return;

    // Reduced motion: just show it
    if (prefersReducedMotion()) {
      node.style.opacity = "1";
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    gsap.set(node, { y: 40 });

    const ctx = gsap.context(() => {});
    const play = () =>
      ctx.add(() => {
        gsap.to(node, {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: "power3.out",
          delay,
          scrollTrigger: { trigger: node, start: "top 92%" },
        });
      });

    // Arriving through a page transition: wait until the wipe starts lifting
    if (document.documentElement.getAttribute("data-transitioning") === "true") {
      window.addEventListener("transition:reveal", play, { once: true });
    } else {
      play();
    }

    return () => {
      window.removeEventListener("transition:reveal", play);
      ctx.revert();
    };
  }, [delay]);

  // Starts invisible so nothing flashes before the animation runs
  return (
    <div ref={el} className={className} style={{ opacity: 0 }}>
      {children}
    </div>
  );
}