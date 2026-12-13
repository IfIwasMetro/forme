"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "../lib/motion";

type Project = { words: string[]; block?: boolean; href: string };

// Placeholder projects, swap these for real ones later
const PROJECTS: Project[] = [
  { words: ["Ledgerline API"], href: "#" },
  { words: ["Orbit", "Assistant"], block: true, href: "#" },
  { words: ["Atlas Pipeline"], href: "#" },
  { words: ["Taskboard"], href: "#" },
];

export default function FeaturedWork() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-name]").forEach((el) => {
        gsap.from(el, {
          yPercent: 120,
          duration: 1.1,
          ease: "power4.out",
          scrollTrigger: { trigger: el, start: "top 92%" },
        });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="work"
      ref={root}
      className="bg-white px-6 pb-24 pt-24 text-black md:px-10"
    >
      <div className="flex items-baseline justify-between border-b border-black pb-3">
        <h2 className="text-lg">Featured work</h2>
        <span className="font-display text-3xl">
          ({String(PROJECTS.length).padStart(2, "0")})
        </span>
      </div>

      <ul onMouseLeave={() => setActive(null)}>
        {PROJECTS.map((p, i) => (
          <li key={p.words.join(" ")} className="border-b border-black">
            <a
              href={p.href}
              onMouseEnter={() => setActive(i)}
              className={`block py-3 text-center font-display text-[clamp(3rem,9vw,8.5rem)] leading-none tracking-tight transition-opacity duration-300 md:py-4 ${
                active !== null && active !== i ? "opacity-30" : "opacity-100"
              }`}
            >
              <span className="block overflow-hidden pb-[0.1em]">
                <span data-name className="block">
                  {p.words[0]}
                  {p.block && (
                    <span
                      aria-hidden
                      className="mx-[0.25em] inline-block h-[0.6em] w-[1.1em] bg-cobalt align-middle"
                    />
                  )}
                  {p.words[1]}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}