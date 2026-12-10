"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import Cube from "../components/Cube";
import { CIRCLE, TRIANGLE, SQUARE } from "../lib/shapes";

export default function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const shape = useRef<HTMLDivElement>(null);
  const cube = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";

    const ctx = gsap.context(() => {
      gsap
        .timeline({
          onComplete: () => {
            document.body.style.overflow = "";
            gsap.set(root.current, { display: "none" });
          },
        })
        .fromTo(name.current, { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 1, ease: "power3.out" })
        .fromTo(shape.current, { opacity: 1, scale: 0 },
          { scale: 1, duration: 0.6, ease: "back.out(1.7)" }, "-=0.4")
        .addLabel("morph", "+=0.3")
        .to(shape.current, { clipPath: TRIANGLE, duration: 0.6, ease: "power2.inOut" }, "morph")
        .to(shape.current, { clipPath: SQUARE, duration: 0.6, ease: "power2.inOut" }, "morph+=0.7")
        .to(shape.current, { rotation: 360, duration: 1.3, ease: "power1.inOut" }, "morph")
        .to(shape.current, { opacity: 0, duration: 0.2 })
        .fromTo(cube.current, { opacity: 0, scale: 0.85 },
          { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, "<")
        .to({}, { duration: 1.1 })
        .to(root.current, { yPercent: -100, duration: 0.9, ease: "power4.inOut" });
    }, root);

    return () => {
      ctx.revert();
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div
      ref={root}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
    >
      <div className="flex items-center gap-5">
        <div className="relative size-14">
          <div
            ref={shape}
            className="absolute inset-0 bg-cobalt opacity-0"
            style={{ clipPath: CIRCLE }}
          />
          <div ref={cube} className="absolute inset-0 opacity-0">
            <Cube size={56} />
          </div>
        </div>
        <span ref={name} className="opacity-0 text-5xl tracking-tight text-white">
          forme
        </span>
      </div>
    </div>
  );
}