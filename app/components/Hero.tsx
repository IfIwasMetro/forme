"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "../lib/motion";

// The loop: each video plays once, then the next one fades in.
// After the last one, it starts again from the first.
// Each video has a poster: a still frame shown while the video loads.
const VIDEOS = [
  { src: "/videos/loop-1.mp4", poster: "/videos/loop-1.jpg" },
  { src: "/videos/loop-2.mp4", poster: "/videos/loop-2.jpg" },
  { src: "/videos/loop-3.mp4", poster: "/videos/loop-3.jpg" },
];

// Placeholder copy, change these freely
const LINES = ["Backend & AI", "built like art."];

// Parallax strength: 0 turns it off, around 8 is subtle, 24 is strong
const DRIFT = 16;

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [started, setStarted] = useState(false);

  // Keep a copy of "active" that event handlers can read
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Setup, headline reveal, parallax, and the signal from the intro
  useEffect(() => {
    videos.current.forEach((v) => {
      if (v) v.muted = true;
    });

    const section = root.current;
    if (!section) return;

    // Reduced motion: no autoplay, no parallax, headline simply visible
    if (prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger);

    const lines = section.querySelectorAll("[data-line]");

    // Start hidden (the intro covers the page, so nobody sees this)
    gsap.set(lines, { yPercent: 110 });

    // Scroll-linked parallax
    const ctx = gsap.context(() => {
      const scrollTrigger = {
        trigger: section,
        start: "top top",
        end: "bottom top",
        scrub: true,
      };

      // The videos lag behind the page
      gsap.to("[data-parallax]", { yPercent: DRIFT, ease: "none", scrollTrigger });

      // The headline drifts up a little faster than the page
      gsap.to("[data-headline]", { y: -90, ease: "none", scrollTrigger });
    }, section);

    const start = () => {
      setStarted(true);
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
      ctx.revert();
    };
  }, []);

  // Play the active video from the start; pause the others once the fade is over
  useEffect(() => {
    if (!started) return;

    const current = videos.current[active];
    if (current) {
      current.currentTime = 0;
      current.play().catch((err) => {
        console.warn("Video play blocked:", err.name, err.message);
        const retry = () => {
          if (videos.current[activeRef.current] === current) current.play().catch(() => {});
        };
        window.addEventListener("pointerdown", retry, { once: true });
        window.addEventListener("touchstart", retry, { once: true });
      });
    }

    const id = window.setTimeout(() => {
      videos.current.forEach((v, i) => {
        if (v && i !== active) v.pause();
      });
    }, 900);
    return () => window.clearTimeout(id);
  }, [active, started]);

  // Only the video on screen loads at first. The next one starts loading
  // once the loop is running, and the rest wait their turn.
  const next = (active + 1) % VIDEOS.length;
  const preloadFor = (i: number): "auto" | "none" =>
    i === active || (started && i === next) ? "auto" : "none";

  return (
    <section ref={root} className="relative h-svh w-full overflow-hidden bg-black">
      {/* taller than the section so there is room to drift */}
      <div data-parallax className="absolute inset-x-0 top-0 h-[120%]">
        {VIDEOS.map(({ src, poster }, i) => (
          <video
            key={src}
            ref={(el) => {
              videos.current[i] = el;
            }}
            src={src}
            poster={poster}
            muted
            playsInline
            preload={preloadFor(i)}
            onEnded={() => setActive((a) => (a === i ? (a + 1) % VIDEOS.length : a))}
            onError={(e) =>
              console.warn("Video failed to load:", src, "error code", e.currentTarget.error?.code)
            }
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              i === active ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
      </div>

      {/* light wash over the whole video */}
      <div className="absolute inset-0 bg-black/20" />

      {/* soft dark fade at the bottom so the headline stays readable */}
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/60 to-transparent" />

      {/* headline */}
      <div
        data-headline
        className="absolute inset-x-0 bottom-0 z-10 px-6 pb-8 md:px-10 md:pb-12"
      >
        <h1 className="font-display text-[clamp(3rem,10vw,9rem)] font-normal leading-[0.9] tracking-tight text-white">
          {LINES.map((line) => (
            <span key={line} className="block overflow-hidden pb-[0.1em]">
              <span data-line className="block">
                {line}
              </span>
            </span>
          ))}
        </h1>
      </div>
    </section>
  );
}