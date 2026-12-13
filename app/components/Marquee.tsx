"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "../lib/motion";

export default function Marquee() {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Reduced motion: leave the band still
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.to(track.current, {
        xPercent: -50,
        duration: 28,
        ease: "none",
        repeat: -1,
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <div className="overflow-hidden bg-black py-6 text-white">
      <div ref={track} className="flex w-max whitespace-nowrap">
        {[0, 1].map((group) => (
          <div key={group} className="flex shrink-0 items-center" aria-hidden={group === 1}>
            {Array.from({ length: 4 }).map((_, i) => (
              <span
                key={i}
                className="flex items-center font-display text-[clamp(3rem,9vw,8.5rem)] leading-none tracking-tight"
              >
                Let’s talk
                <span className="mx-[0.4em] inline-block h-[0.4em] w-[0.4em] bg-cobalt" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}