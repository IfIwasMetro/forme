"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "../lib/motion";

// Placeholder copy, rewrite in your own words later
const COPY =
  "We build the systems behind digital products: the APIs, data pipelines and AI features that make them work. We came to engineering through art, so we care how a thing feels as much as how it runs.";

const CAPABILITIES = [
  {
    label: "Backend",
    items: ["APIs and services", "Databases and data pipelines", "Cloud and deployment"],
  },
  {
    label: "AI",
    items: ["LLM-powered features", "Retrieval and automation", "Model evaluation"],
  },
  {
    label: "Craft",
    items: ["Interface and motion design", "Visual direction"],
  },
];

export default function About() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 90%" },
        });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={root}
      className="bg-white px-6 pb-28 pt-12 text-black md:px-10"
    >
      {/* heading row */}
      <div className="flex items-baseline justify-between border-b border-black pb-3">
        <h2 className="font-display text-[clamp(3rem,9vw,8.5rem)] leading-none tracking-tight">
          About
        </h2>
        <span className="font-display text-3xl">
          ({String(CAPABILITIES.length).padStart(2, "0")})
        </span>
      </div>

      {/* intro paragraph, right column */}
      <div className="mt-16 grid grid-cols-12 gap-x-6">
        <p
          data-reveal
          className="col-span-12 text-2xl leading-snug md:col-span-6 md:col-start-7 md:text-3xl"
        >
          {COPY}
        </p>
      </div>

      {/* capabilities */}
      <div className="mt-24">
        {CAPABILITIES.map((group) => (
          <div
            key={group.label}
            data-reveal
            className="grid grid-cols-12 gap-x-6 border-t border-black pb-10 pt-3"
          >
            <h3 className="col-span-12 text-lg md:col-span-6">{group.label}</h3>
            <ul className="col-span-12 mt-3 md:col-span-6 md:mt-0">
              {group.items.map((item) => (
                <li
                  key={item}
                  className="border-b border-black py-2 text-lg last:border-b-0"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}