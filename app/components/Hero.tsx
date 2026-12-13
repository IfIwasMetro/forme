"use client";
import { useEffect, useRef } from "react";

const VIDEO = "/videos/hero-1.mp4";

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
    <section className="relative h-svh w-full overflow-hidden bg-black">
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
    </section>
  );
}