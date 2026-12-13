"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";

const VIDEO = "/videos/hero-1.mp4";

// Placeholder copy, change these freely
const LINES = ["Backend & AI,", "built like art."];
const SUB = "Engineering with an artist's eye.";

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    const section = root.current;
    if (!v || !section) return;
    v.muted = true;

    const lines = section.querySelectorAll("[data-line]");
    const sub = section.querySelector("[data-sub]");

    // Start hidden (the intro covers the page, so nobody sees this)
    gsap.set(lines, { yPercent: 110 });
    gsap.set(sub, { opacity: 0, y: 16 });

    const start = () => {
      // Video
      v.currentTime = 0;
      v.play().catch((err) => {
        console.warn("Video play blocked:", err.name, err.message);
        const retry = () => v.play().catch(() => {});
        window.addEventListener("pointerdown", retry, { once: true });
        window.addEventListener("touchstart", retry, { once: true });
      });

      // Text
      gsap
        .timeline({ delay: 0.25 })
        .to(lines, { yPercent: 0, duration: 1.1, ease: "power4.out", stagger: 0.12 })
        .to(sub, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, "-=0.6");
    };

    window.addEventListener("intro:done", start);
    return () => {
      window.removeEventListener("intro:done", start);
      gsap.killTweensOf([lines, sub]);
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

      {/* soft dark fade at the top so the logo stays readable */}
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/50 to-transparent" />

      {/* soft dark fade at the bottom so the headline stays readable */}
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/60 to-transparent" />

      {/* headline */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-6 pb-10 md:px-10 md:pb-14">
        <h1 className="text-[clamp(2.5rem,8vw,7.5rem)] font-medium leading-[0.95] tracking-tight text-white">
          {LINES.map((line) => (
            <span key={line} className="block overflow-hidden pb-[0.08em]">
              <span data-line className="block">
                {line}
              </span>
            </span>
          ))}
        </h1>
        <p data-sub className="mt-6 max-w-md text-base text-white/80 md:text-lg">
          {SUB}
        </p>
      </div>
    </section>
  );
}