import Link from "next/link";
import Cube from "./Cube";
import MenuOverlay from "./MenuOverlay";

const LINKS = [
  { label: "Work", href: "/#work" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/contact" },
];

export default function Header() {
  return (
    <>
      {/* The cube sits on its own layer so it keeps its cobalt color */}
      <div className="fixed left-6 top-[27px] z-40 md:left-10" aria-hidden>
        <Cube size={22} />
      </div>

      {/* Text layer: the blend mode flips its color against whatever is behind it */}
      <header className="fixed inset-x-0 top-0 z-40 mix-blend-difference">
        {/* extra right padding on wide screens leaves room for the Menu button */}
        <div className="grid grid-cols-12 items-center px-6 pt-6 text-white md:pl-10 md:pr-28">
          <Link href="/" className="col-span-6 pl-9 text-xl tracking-tight">
            forme
          </Link>

          <nav className="col-span-3 hidden text-lg md:block">
            {LINKS.map((link, i) => (
              <span key={link.label}>
                <Link href={link.href} className="underline-offset-4 hover:underline">
                  {link.label}
                </Link>
                {i < LINKS.length - 1 && ", "}
              </span>
            ))}
          </nav>

          <Link
            href="/contact"
            className="col-span-3 hidden text-right text-lg underline-offset-4 hover:underline md:block"
          >
            Let’s talk
          </Link>
        </div>
      </header>

      {/* Menu button and full-screen overlay */}
      <MenuOverlay links={LINKS} />
    </>
  );
}