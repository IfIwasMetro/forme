"use client";
import { useEffect, useRef } from "react";

const VIDEO = "/videos/hero-4.mp4";

export default function Hero() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;

    // Start from the beginning the moment the intro lifts
    const play = () => {
      v.currentTime = 0;
      v.play().catch((err) => {
        console.warn("Video play blocked:", err.name, err.message);
        const retry = () => v.play().catch(() => {});
        window.addEventListener("pointerdown", retry, { once: true });
        window.addEventListener("touchstart", retry, { once: true });
      });
    };

    window.addEventListener("intro:done", play);
    return () => window.removeEventListener("intro:done", play);
  }, []);

  return (
    <section className="min-h-svh bg-black px-4 pb-6 pt-24 md:px-8">
      {/* the frame: the video lives inside it instead of filling the screen */}
      <div className="relative h-[calc(100svh-7.5rem)] overflow-hidden rounded-2xl bg-neutral-900">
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
        <div className="absolute inset-0 bg-black/20" />
      </div>
    </section>
  );
}