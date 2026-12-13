import Link from "next/link";

const EMAIL = "hello@example.com"; // placeholder, swap for your real email

type FooterLink = { label: string; href: string; internal?: boolean };

const COLUMNS: { title: string; span: string; links: FooterLink[] }[] = [
  {
    title: "Menu",
    span: "col-span-2 md:col-span-6",
    links: [
      { label: "Work", href: "/#work", internal: true },
      { label: "About", href: "/#about", internal: true },
      { label: "Contact", href: "#contact", internal: true },
    ],
  },
  {
    title: "Social",
    span: "md:col-span-3",
    links: [
      { label: "GitHub", href: "#" },
      { label: "LinkedIn", href: "#" },
      { label: "Instagram", href: "#" },
      { label: "Behance", href: "#" },
    ],
  },
  {
    title: "Elsewhere",
    span: "md:col-span-3",
    links: [
      { label: "Resume", href: "#" },
      { label: "Writing", href: "#" },
    ],
  },
];

const LINK_CLASS = "underline-offset-4 hover:underline";

export default function Footer() {
  return (
    <footer id="contact" className="bg-white px-6 pb-8 pt-20 text-black md:px-10">
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-12">
        {COLUMNS.map((col) => (
          <div key={col.title} className={col.span}>
            <h3 className="border-b border-black pb-2 text-lg">{col.title}</h3>
            <ul className="mt-3 text-lg leading-snug">
              {col.links.map((l) => (
                <li key={l.label}>
                  {l.internal ? (
                    <Link href={l.href} className={LINK_CLASS}>
                      {l.label}
                    </Link>
                  ) : (
                    <a href={l.href} className={LINK_CLASS}>
                      {l.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <a
        href={`mailto:${EMAIL}`}
        className="mt-24 flex items-center font-display text-[clamp(2rem,7.5vw,7rem)] leading-none tracking-tight transition-opacity hover:opacity-70"
      >
        <span aria-hidden className="mr-[0.3em] inline-block h-[0.4em] w-[0.4em] bg-cobalt" />
        {EMAIL}
      </a>

      <div className="mt-16 flex justify-between gap-4 border-t border-black pt-3 text-sm">
        <span>©2026 forme</span>
        <span>Backend &amp; AI, built like art.</span>
      </div>
    </footer>
  );
}