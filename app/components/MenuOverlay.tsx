"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import Cube from "./Cube";
import { prefersReducedMotion } from "../lib/motion";
import { EMAIL } from "../lib/site";

// Placeholder links, swap for your real profiles
const SOCIAL = [
  { label: "GitHub", href: "https://github.com" },
  { label: "LinkedIn", href: "https://linkedin.com" },
  { label: "Instagram", href: "https://instagram.com" },
];

type MenuLink = { label: string; href: string };

export default function MenuOverlay({ links }: { links: MenuLink[] }) {
  const overlay = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [open, setOpen] = useState(false);

  // Build the open animation once, paused
  useEffect(() => {
    const el = overlay.current;
    if (!el) return;
    const items = el.querySelectorAll("[data-item]");

    // Reduced motion: the same steps, but instant
    const k = prefersReducedMotion() ? 0 : 1;

    gsap.set(el, { clipPath: "inset(0% 0% 100% 0%)" });
    gsap.set(items, { yPercent: k ? 110 : 0 });

    tl.current = gsap
      .timeline({ paused: true })
      .set(el, { visibility: "visible" })
      .to(el, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.8 * k, ease: "power4.inOut" })
      .to(
        items,
        { yPercent: 0, duration: 0.9 * k, ease: "power4.out", stagger: 0.08 * k },
        k ? "-=0.35" : "+=0"
      );

    return () => {
      tl.current?.kill();
    };
  }, []);

  const toggle = (next: boolean) => {
    setOpen(next);
    if (next) {
      tl.current?.play();
      window.dispatchEvent(new Event("menu:open"));
    } else {
      tl.current?.reverse();
      window.dispatchEvent(new Event("menu:close"));
    }
  };

  // Escape closes the menu
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggle(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    toggle(false);
    // wait for the menu to start closing, then move
    window.setTimeout(() => {
      const [path, hash] = href.split("#"); // "/#work" -> ["/", "work"]
      const samePage = path === "" || path === window.location.pathname;

      if (samePage && hash) {
        window.dispatchEvent(new CustomEvent("scroll:to", { detail: `#${hash}` }));
      } else if (!samePage) {
        window.dispatchEvent(new CustomEvent("page:go", { detail: href }));
      }
    }, 450);
  };

  return (
    <>
      {/* the Menu button */}
      <button
        onClick={() => toggle(true)}
        aria-label="Open menu"
        className="fixed right-6 top-6 z-40 text-lg text-white mix-blend-difference underline-offset-4 hover:underline md:right-10"
      >
        Menu
      </button>

      {/* the overlay */}
      <div
        ref={overlay}
        aria-hidden={!open}
        className="invisible fixed inset-0 z-[45] flex flex-col bg-black px-6 pb-8 pt-6 text-white md:px-10"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Cube size={22} />
            <span className="text-xl tracking-tight">forme</span>
          </div>
          <button
            onClick={() => toggle(false)}
            tabIndex={open ? 0 : -1}
            aria-label="Close menu"
            className="text-lg underline-offset-4 hover:underline"
          >
            Close
          </button>
        </div>

        <ul className="mt-12 flex-1 md:mt-16">
          {links.map((link, i) => (
            <li key={link.label} className="border-b border-white/25">
              <a
                href={link.href}
                data-native
                onClick={(e) => go(e, link.href)}
                tabIndex={open ? 0 : -1}
                className="flex items-baseline gap-4 py-3 md:gap-8 md:py-4"
              >
                <span className="text-sm text-white/60">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="block overflow-hidden pb-[0.1em]">
                  <span
                    data-item
                    className="block font-display text-[clamp(3.5rem,15vw,9rem)] leading-none tracking-tight"
                  >
                    {link.label}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 text-lg">
          <a
            href={`mailto:${EMAIL}`}
            tabIndex={open ? 0 : -1}
            className="underline underline-offset-4"
          >
            {EMAIL}
          </a>
          <div className="flex gap-6">
            {SOCIAL.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                tabIndex={open ? 0 : -1}
                className="underline-offset-4 hover:underline"
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}