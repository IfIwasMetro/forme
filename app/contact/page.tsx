import type { Metadata } from "next";
import ChatAssistant from "../components/ChatAssistant";
import Reveal from "../components/Reveal";
import { EMAIL } from "../lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch, or ask the assistant about the work.",
};

export default function ContactPage() {
  return (
    <main className="min-h-svh bg-black px-6 pb-20 pt-32 text-white md:px-10">
      <Reveal>
        <h1 className="font-display text-[clamp(4rem,14vw,13rem)] leading-[0.9] tracking-tight">
          Let’s talk
        </h1>
      </Reveal>

      <div className="mt-16 grid grid-cols-12 gap-x-6 gap-y-12 border-t border-white/25 pt-6">
        <Reveal className="col-span-12 md:col-span-4" delay={0.1}>
          <p className="text-lg">Write to me</p>
          <a
            href={`mailto:${EMAIL}`}
            className="mt-3 block text-2xl underline underline-offset-4"
          >
            {EMAIL}
          </a>
          <p className="mt-8 max-w-xs text-lg text-white/70">
            Or ask the assistant. It only knows what is on this site, so for anything else, email me.
          </p>
        </Reveal>

        <Reveal className="col-span-12 md:col-span-8" delay={0.2}>
          <ChatAssistant />
        </Reveal>
      </div>
    </main>
  );
}