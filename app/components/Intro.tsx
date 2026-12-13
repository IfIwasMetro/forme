"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import Cube from "./Cube";
import { CIRCLE, TRIANGLE, SQUARE } from "../lib/shapes";
import { prefersReducedMotion } from "../lib/motion";

const S = 40; // shape and cube size in px, change this to resize

export default function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const shape = useRef<HTMLDivElement>(null);
  const cube = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Reduced motion: skip the intro and open the page straight away
    if (prefersReducedMotion()) {
      gsap.set(root.current, { display: "none" });
      const id = window.setTimeout(() => {
        window.dispatchEvent(new Event("intro:done"));
      }, 0);
      return () => window.clearTimeout(id);
    }

    document.body.style.overflow = "hidden";
    const inner = cube.current!.querySelector("[data-cube-inner]") as HTMLElement;

    const ctx = gsap.context(() => {
      gsap.set(inner, { z: -S / 2, rotationX: 0, rotationY: 0 });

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
        .set(shape.current, { opacity: 0 })
        .set(cube.current, { opacity: 1 })
        .to(inner, { rotationX: -25, rotationY: 405, duration: 1.2, ease: "power3.out" })
        .to({}, { duration: 0.5 })
        .add(() => {
          window.dispatchEvent(new Event("intro:done"));
        })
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
        <div className="relative" style={{ width: S, height: S }}>
          <div
            ref={shape}
            className="absolute inset-0 bg-cobalt opacity-0"
            style={{ clipPath: CIRCLE }}
          />
          <div ref={cube} className="absolute inset-0 opacity-0">
            <Cube size={S} spin={false} />
          </div>
        </div>
        <span ref={name} className="opacity-0 text-5xl tracking-tight text-white">
          forme
        </span>
      </div>
    </div>
  );
}