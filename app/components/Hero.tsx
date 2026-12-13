"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";

const VIDEO = "/videos/hero-1.mp4";

// Placeholder copy, change these freely
const LINES = ["Backend & AI", "built like art."];
const TAGS = "API / AI / ART";

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    const section = root.current;
    if (!v || !section) return;
    v.muted = true;

    const lines = section.querySelectorAll("[data-line]");

    // Start hidden (the intro covers the page, so nobody sees this)
    gsap.set(lines, { yPercent: 110 });

    const start = () => {
      v.currentTime = 0;
      v.play().catch((err) => {
        console.warn("Video play blocked:", err.name, err.message);
        const retry = () => v.play().catch(() => {});
        window.addEventListener("pointerdown", retry, { once: true });
        window.addEventListener("touchstart", retry, { once: true });
      });

      gsap.to(lines, {
        yPercent: 0,
        duration: 1.2,
        ease: "power4.out",
        stagger: 0.12,
        delay: 0.25,
      });
    };

    window.addEventListener("intro:done", start);
    return () => {
      window.removeEventListener("intro:done", start);
      gsap.killTweensOf(lines);
    };
  }, []);

  return (
    <section ref={root} className="relative h-svh w-full overflow-hidden bg-black">
      <video
        ref={ref}
        src={VIDEO}
        muted
        loop
        playsInline
        preload="auto"
        onError={(e) =>
          console.warn("Video failed to load:", VIDEO, "error code", e.currentTarget.error?.code)
        }
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* light wash over the whole video */}
      <div className="absolute inset-0 bg-black/20" />

      {/* soft dark fade at the bottom so the headline stays readable */}
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/60 to-transparent" />

      {/* headline */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-6 pb-8 md:px-10 md:pb-12">
        <h1 className="font-display text-[clamp(2.75rem,10vw,9rem)] font-normal leading-[0.9] tracking-tight text-white">
          {LINES.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.1em]">
              <span data-line className="block">
                {i === 0 && (
                  <span className="mr-4 hidden border border-white/80 px-2 py-1 align-middle font-sans text-xs tracking-widest md:inline-block">
                    {TAGS}
                  </span>
                )}
                {line}
              </span>
            </span>
          ))}
        </h1>
      </div>
    </section>
  );
}