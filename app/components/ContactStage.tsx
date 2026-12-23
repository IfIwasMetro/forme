"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import LaptopScene, { type Phase } from "./LaptopScene";
import { EMAIL } from "../lib/site";

// Each intro line has its subtitle and the matching recorded voice file
const INTRO_LINES = [
  { text: "Hi, I’m Grace.", audio: "/audio/grace/01-hi.mp3" },
  {
    text: "The name means kindness, a favour freely given, and moving with ease. I try to be all three.",
    audio: "/audio/grace/02-name.mp3",
  },
  {
    text: "It’s also a nod to Grace Hopper, who helped computers understand human-readable code.",
    audio: "/audio/grace/03-hopper.mp3",
  },
  {
    text: "Ask me about the projects, the stack, or whether there’s room for something new.",
    audio: "/audio/grace/04-ask.mp3",
  },
];

const QUICK_PROMPTS = [
  "Start a project",
  "See the work",
  "Drop a quick word",
  "How is this built?",
];
const FALLBACK_REPLY =
  "Hmm, my connection dropped. Try again, or email me directly.";
const EMPTY_REPLY = "I lost my train of thought. Could you ask me that again?";

// true  = chat replies are read aloud with the browser's built-in voice
// false = chat replies are subtitles only
const REPLIES_USE_BROWSER_VOICE = true;

// A tiny silent sound, used to "unlock" audio on phones (see VoicePlayer)
const SILENT_WAV =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

type Mood = "idle" | "thinking" | "speaking";
type ChatTurn = { role: "user" | "assistant"; content: string };
type LineData = { id: number; from: "grace" | "you"; text: string };

/* Tells LaptopScene what Grace is doing, so her eyes can react */
function setMood(mood: Mood) {
  window.dispatchEvent(new CustomEvent<Mood>("grace:mood", { detail: mood }));
}

/* Remove characters a voice would read out loud ("asterisk asterisk") */
function cleanForSpeech(text: string) {
  return text
    .replace(/\s-\s(?=\*\*)/g, ". ")
    .replace(/[*_#`>~•]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/* The AI sometimes answers in Markdown (**bold**, "- " bullets). We show
   plain text, so turn bullets into line breaks and drop the symbols. */
function cleanForDisplay(text: string) {
  return text
    .replace(/\s-\s(?=\*\*)/g, "\n• ") // inline " - **Name**" becomes a new bullet
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/^\s*#+\s*/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .trim();
}

/* ------------------------------------------------------------------ */
/* Choosing a female browser voice for chat replies.                    */
/* Browsers don't say whether a voice is male or female, so we go by    */
/* well-known voice names. Best effort: if nothing matches, we return   */
/* null and the browser's default voice is used.                        */
/* ------------------------------------------------------------------ */
const FEMALE_VOICE_NAMES =
  /aria|jenny|sonia|libby|emma|ava|michelle|zira|samantha|karen|moira|tessa|serena|allison|susan|victoria|fiona|kate|hazel|catherine|female|google us english/i;
const MALE_VOICE_NAMES =
  /\b(david|mark|george|james|daniel|alex|fred|guy|ryan|thomas|oliver|male)\b/i;

function pickGraceVoice(): SpeechSynthesisVoice | null {
  if (!("speechSynthesis" in window)) return null;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = 0;

  for (const voice of window.speechSynthesis.getVoices()) {
    const lang = voice.lang.toLowerCase().replace("_", "-");
    if (!lang.startsWith("en")) continue;
    if (MALE_VOICE_NAMES.test(voice.name)) continue;
    if (!FEMALE_VOICE_NAMES.test(voice.name)) continue;

    let score = 10;
    if (/natural|online/i.test(voice.name)) score += 5; // much better quality
    if (lang === "en-us") score += 3; // closest to Grace's recorded voice
    else if (lang === "en-gb") score += 2;
    else score += 1;

    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return best;
}

/* iPhones only allow speech that starts inside a tap. We call this in the
   start click, with a silent utterance, to "unlock" speech for later.
   Asking for the voice list here also makes the browser start loading it. */
function primeSpeech(enabled: boolean) {
  if (!enabled || !("speechSynthesis" in window)) return;
  window.speechSynthesis.getVoices();
  const silent = new SpeechSynthesisUtterance(" ");
  silent.volume = 0;
  window.speechSynthesis.speak(silent);
}

/* ------------------------------------------------------------------ */
/* Plays Grace's recorded lines.                                        */
/* Phones only let a page play sound after a tap, and they "unlock" one */
/* audio element at a time. So there is ONE element: we play a silent  */
/* sound on it during a tap, then reuse it for every line.             */
/* It lives out here, outside React, because React's lint rules dislike */
/* changing an object (el.src = ...) from inside a component.          */
/* ------------------------------------------------------------------ */
class VoicePlayer {
  private el: HTMLAudioElement | null = null;
  private unlocked = false;

  private element() {
    if (!this.el) this.el = new Audio();
    return this.el;
  }

  /* Call this from inside a tap or click */
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    const el = this.element();
    el.src = SILENT_WAV;
    void el.play().catch(() => {});
  }

  play(src: string, onEnded: () => void, onFail: () => void) {
    const el = this.element();
    el.onended = onEnded;
    el.onerror = onFail;
    el.src = src;
    el.play().catch(onFail);
  }

  stop() {
    if (!this.el) return;
    this.el.onended = null;
    this.el.onerror = null;
    this.el.pause();
  }
}

const voicePlayer = new VoicePlayer();

/* ------------------------------------------------------------------ */
/* Talking to /api/chat. Your route takes { messages } and streams back */
/* plain text; on failure it returns { error } with a friendly message. */
/* ------------------------------------------------------------------ */
class ChatError extends Error {}

async function askGrace(messages: ChatTurn[]): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });

  if (!res.ok) {
    let message = "";
    try {
      const data = await res.json();
      if (typeof data?.error === "string") message = data.error;
    } catch {
      // not JSON; use the fallback below
    }
    throw new ChatError(message || FALLBACK_REPLY);
  }
  // We wait for the whole reply so the subtitle and the voice start together
  return res.text();
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                         */
/* ------------------------------------------------------------------ */
function Icon({ children, size = 18 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const SPEAKER =
  "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z";

/* One line of the transcript. It fades/slides in, then blurs when it
   becomes the "previous" line. Same element, so CSS can animate the change.
   On phones the previous line is hidden: the sheet shows one line. */
function Line({ line, active }: { line: LineData; active: boolean }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const state = !shown
    ? "translate-y-3 opacity-0"
    : active
      ? "translate-y-0 opacity-100"
      : "-translate-y-1 opacity-35 blur-[3px] max-lg:hidden";
  const voice =
    line.from === "you" ? "text-[#0047ab] italic" : "text-[#15130f]";

  return (
    <p
      aria-hidden={!active}
      className={`whitespace-pre-line text-xl leading-snug transition-[opacity,filter,transform] duration-700 ease-out motion-reduce:transition-none lg:text-[22px] ${voice} ${state}`}
    >
      {line.text}
    </p>
  );
}

const pill =
  "rounded-full bg-[#15130f] px-4 py-2 text-sm font-medium text-white transition duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0047ab] motion-reduce:transition-none lg:bg-white lg:text-[13px] lg:text-[#15130f] lg:shadow-[0_1px_2px_rgba(0,0,0,0.08),0_8px_18px_-8px_rgba(0,0,0,0.25)]";

/* ------------------------------------------------------------------ */
/* The page                                                             */
/*   boot         -> dark screen, HUD hidden, waiting for a click       */
/*   introduction -> glitch, HUD fades in, Grace introduces herself     */
/*   ready        -> pills + input live. Thinking/speaking is Grace's   */
/*                   mood (the "active" state), not a separate phase.   */
/* ------------------------------------------------------------------ */
export default function ContactStage() {
  const [phase, setPhaseState] = useState<Phase>("boot");
  const [loaded, setLoaded] = useState(false);
  const [lines, setLines] = useState<LineData[]>([]);
  const [busy, setBusy] = useState(false);
  const [soundOn, setSoundOn] = useState(true); // on by default
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState("");

  // Refs hold values that must survive renders but shouldn't cause one
  const phaseRef = useRef<Phase>("boot");
  const nextId = useRef(0);
  const speakId = useRef(0);
  const introRun = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const soundRef = useRef(true);
  const busyRef = useRef(false);
  const historyRef = useRef<ChatTurn[]>([]);
  const finishRef = useRef<(() => void) | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const go = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  const wait = useCallback(
    (ms: number) => new Promise<void>((resolve) => later(resolve, ms)),
    [later],
  );

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  /* Stops whatever Grace is saying (recording or browser voice) and lets
     anything waiting for her to finish carry on. */
  const stopSpeaking = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    voicePlayer.stop();
    const finish = finishRef.current;
    finishRef.current = null;
    finish?.();
  }, []);

  const addLine = useCallback((from: LineData["from"], text: string) => {
    const id = nextId.current++;
    const shownText = cleanForDisplay(text);
    setLines((prev) => [...prev.slice(-5), { id, from, text: shownText }]);
  }, []);

  /* A new line starts at the top of the sheet, so long replies read
     from the beginning and can be scrolled */
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [lines]);

  /* Show a line from Grace and say it out loud. If there's a recording,
     play it; otherwise (or if it fails) use the browser voice. The promise
     resolves when she has finished, so the intro can wait for her. */
  const sayAsGrace = useCallback(
    (text: string, audioSrc?: string): Promise<void> => {
      addLine("grace", text);
      setMood("speaking");
      const mine = ++speakId.current;

      return new Promise<void>((resolve) => {
        let finished = false;
        let fellBack = false;
        const done = () => {
          if (finished) return;
          finished = true;
          finishRef.current = null;
          if (speakId.current === mine) setMood("idle");
          resolve();
        };
        finishRef.current = done;

        // No sound at all (muted, or everything failed): pace by length
        const readSilently = () =>
          later(done, Math.min(900 + text.length * 45, 6000));

        const browserVoice = (allowed: boolean) => {
          if (!allowed || !("speechSynthesis" in window)) {
            readSilently();
            return;
          }
          const synth = window.speechSynthesis;
          if (synth.speaking || synth.pending) synth.cancel();

          const utterance = new SpeechSynthesisUtterance(cleanForSpeech(text));
          const voice = pickGraceVoice();
          if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang;
            utterance.pitch = 1;
          } else {
            utterance.lang = "en-US";
            utterance.pitch = 1.1; // no female voice found: nudge the default up
          }
          utterance.rate = 1;
          utterance.onend = done;
          utterance.onerror = done;
          if (process.env.NODE_ENV !== "production") {
            console.info("Grace browser voice:", voice?.name ?? "(default)");
          }
          synth.speak(utterance);
          // Safety net: never wait forever if the browser never says "finished"
          later(done, 1500 + text.length * 120);
        };

        if (!soundRef.current) {
          readSilently();
          return;
        }

        if (audioSrc) {
          const fallBack = () => {
            if (fellBack || finished) return;
            fellBack = true;
            browserVoice(true);
          };
          voicePlayer.play(audioSrc, done, fallBack);
          later(done, 45000); // safety net
          return;
        }

        browserVoice(REPLIES_USE_BROWSER_VOICE);
      });
    },
    [addLine, later],
  );

  /* The intro sequence. Each new run cancels the previous one. */
  const playIntro = useCallback(async () => {
    const run = ++introRun.current;
    clearTimers();
    stopSpeaking();
    historyRef.current = [];
    busyRef.current = false;
    setBusy(false);
    setLines([]);
    setMood("idle");

    await wait(1000); // the glitch plays and the HUD fades in
    for (const line of INTRO_LINES) {
      if (run !== introRun.current) return;
      await sayAsGrace(line.text, line.audio);
      if (run !== introRun.current) return;
      await wait(300);
    }
    if (run === introRun.current) go("ready");
  }, [clearTimers, stopSpeaking, wait, sayAsGrace, go]);

  /* Called when the laptop (or the keyboard button) is activated */
  const start = useCallback(() => {
    if (phaseRef.current !== "boot") return;
    voicePlayer.unlock();
    primeSpeech(soundRef.current);
    // Quietly fetch the voice files now so each line starts instantly
    INTRO_LINES.forEach((line) => void fetch(line.audio).catch(() => {}));
    go("introduction");
    void playIntro();
  }, [go, playIntro]);

  const replay = useCallback(() => {
    if (phaseRef.current === "boot") return;
    voicePlayer.unlock();
    go("introduction");
    void playIntro();
  }, [go, playIntro]);

  /* Clean up when leaving the page */
  useEffect(() => {
    return () => {
      introRun.current++;
      clearTimeout(copyTimer.current);
      clearTimers();
      stopSpeaking();
      setMood("idle");
    };
  }, [clearTimers, stopSpeaking]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busyRef.current || phaseRef.current === "boot") return;

      busyRef.current = true;
      setBusy(true);
      introRun.current++; // a message cuts the intro short
      speakId.current++; // so an interrupted line can't reset the mood
      clearTimers();
      stopSpeaking();
      if (phaseRef.current !== "ready") go("ready");
      addLine("you", text);
      setMood("thinking");

      const history: ChatTurn[] = [
        ...historyRef.current,
        { role: "user", content: text },
      ];
      try {
        const reply = (await askGrace(history)).trim();
        if (!reply) {
          void sayAsGrace(EMPTY_REPLY);
        } else {
          historyRef.current = [
            ...history,
            { role: "assistant" as const, content: reply },
          ].slice(-12);
          void sayAsGrace(reply);
        }
      } catch (err) {
        void sayAsGrace(err instanceof ChatError ? err.message : FALLBACK_REPLY);
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [addLine, clearTimers, go, sayAsGrace, stopSpeaking],
  );

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = draft;
    setDraft("");
    void send(text);
  }

  function chooseSound(on: boolean) {
    soundRef.current = on;
    setSoundOn(on);
    if (on) voicePlayer.unlock();
    else stopSpeaking();
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  }

  const started = phase !== "boot";
  const visible = lines.slice(-2);

  return (
    <section
      className="relative h-dvh w-full overflow-hidden text-[#15130f]"
      style={{
        background:
          "radial-gradient(120% 90% at 60% 30%, #ebe8e3 0%, #d9d5cf 48%, #bdb8b0 100%)",
      }}
    >
      {/* Soft darkening toward the bottom-left, like a studio falloff */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to top right, rgba(38,34,30,0.2) 0%, rgba(38,34,30,0) 55%)",
        }}
      />

      {/* The laptop: the top half on phones (above the sheet),
          right of the HUD on desktop */}
      <LaptopScene
        className="absolute inset-x-0 top-14 h-[calc(50dvh-3.5rem)] lg:inset-x-auto lg:bottom-0 lg:left-[26%] lg:right-0 lg:top-auto lg:h-[72%]"
        phase={phase}
        onLoaded={() => setLoaded(true)}
        onStart={start}
      />

      {/* Keyboard / screen-reader way to start (clicking the laptop also works) */}
      {phase === "boot" && (
        <button
          type="button"
          onClick={start}
          disabled={!loaded}
          className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:left-1/2 focus-visible:top-24 focus-visible:z-20 focus-visible:-translate-x-1/2 focus-visible:rounded-full focus-visible:bg-[#0047ab] focus-visible:px-5 focus-visible:py-2.5 focus-visible:text-sm focus-visible:font-medium focus-visible:text-white"
        >
          Start the conversation with Grace
        </button>
      )}

      {/* HUD: a soft grey sheet on phones, floating text on desktop */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex h-[50dvh] flex-col gap-4 rounded-t-[20px] bg-[#e9e5df] px-5 pb-5 pt-6 lg:inset-x-auto lg:bottom-auto lg:left-12 lg:top-1/2 lg:h-auto lg:w-[360px] lg:-translate-y-1/2 lg:gap-5 lg:rounded-none lg:bg-transparent lg:p-0">
        {/* Phones only, before the laptop is tapped */}
        {!started && (
          <p className="text-xl leading-snug lg:hidden">
            Tap the laptop to wake Grace.
          </p>
        )}

        {/* Hidden until the laptop is clicked */}
        <div
          aria-hidden={!started}
          className={`flex min-h-0 flex-1 flex-col gap-4 transition-[opacity,transform] duration-700 delay-300 motion-reduce:transition-none lg:flex-none lg:gap-5 ${
            started
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-3 opacity-0"
          }`}
        >
          <div
            ref={scrollRef}
            aria-live="polite"
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:min-h-[10rem] lg:flex-none lg:justify-end lg:overflow-visible"
          >
            {visible.map((line, i) => (
              <Line
                key={line.id}
                line={line}
                active={i === visible.length - 1}
              />
            ))}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className={pill}
                disabled={busy || !started}
                onClick={() => void send(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={onSubmit}
            className="flex shrink-0 items-center gap-2"
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={400}
              disabled={busy || !started}
              placeholder="Ask about the work or AI…"
              aria-label="Ask Grace a question"
              className="h-11 min-w-0 flex-1 rounded-full bg-[#f4f2ee] px-4 text-sm text-[#15130f] placeholder:text-[#15130f]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0047ab] disabled:opacity-60 lg:bg-white/70 lg:backdrop-blur"
            />
            <button
              type="submit"
              disabled={busy || !started || !draft.trim()}
              aria-label="Send"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-[#0047ab] text-white transition hover:brightness-110 active:scale-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0047ab] motion-reduce:transition-none"
            >
              <Icon>
                <path d="m5 12 7-7 7 7" />
                <path d="M12 19V5" />
              </Icon>
            </button>
          </form>
        </div>

        {/* Always visible, even before starting. On phones it sits in the
            same row as the replay button (hence the left margin). */}
        <button
          type="button"
          onClick={copyEmail}
          className="mb-1 ml-14 flex w-fit shrink-0 items-center gap-2 rounded-full border border-[#15130f]/20 px-4 py-2 text-[13px] text-[#15130f]/80 transition hover:bg-[#f4f2ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0047ab] motion-reduce:transition-none lg:mb-0 lg:ml-0 lg:border-0 lg:bg-white/45 lg:backdrop-blur lg:hover:bg-white/70"
        >
          <span>
            <span className="max-sm:hidden">Write me: </span>
            <span className="font-medium text-[#15130f]">{EMAIL}</span>
          </span>
          <Icon size={14}>
            {copied ? (
              <path d="M20 6 9 17l-5-5" />
            ) : (
              <>
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
              </>
            )}
          </Icon>
          <span className="sr-only" aria-live="polite">
            {copied ? "Email copied" : ""}
          </span>
        </button>
      </div>

      {/* Bottom-left: replay the intro */}
      <button
        type="button"
        onClick={replay}
        disabled={!started}
        aria-label="Replay the intro"
        className="absolute bottom-5 left-5 z-10 grid size-11 place-items-center rounded-full bg-[#15130f] text-white transition hover:scale-105 active:scale-95 disabled:opacity-30 disabled:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0047ab] motion-reduce:transition-none lg:bottom-8 lg:left-12"
      >
        <Icon>
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </Icon>
      </button>

      {/* Voice on / muted: on phones it docks on the stage, just above the sheet */}
      <div
        role="group"
        aria-label="Grace’s voice"
        className="absolute bottom-[calc(50dvh+1.25rem)] right-5 z-10 flex flex-col gap-1 rounded-full bg-white p-1 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.3)] lg:bottom-8 lg:right-12"
      >
        <button
          type="button"
          aria-pressed={soundOn}
          aria-label="Turn Grace’s voice on"
          onClick={() => chooseSound(true)}
          className={`grid size-9 place-items-center rounded-full transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0047ab] ${soundOn ? "bg-[#0047ab] text-white" : "text-[#15130f]/60 hover:text-[#15130f]"}`}
        >
          <Icon size={16}>
            <path d={SPEAKER} />
            <path d="M16 9a5 5 0 0 1 0 6" />
            <path d="M19.364 18.364a9 9 0 0 0 0-12.728" />
          </Icon>
        </button>
        <button
          type="button"
          aria-pressed={!soundOn}
          aria-label="Mute Grace’s voice"
          onClick={() => chooseSound(false)}
          className={`grid size-9 place-items-center rounded-full transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0047ab] ${!soundOn ? "bg-[#0047ab] text-white" : "text-[#15130f]/60 hover:text-[#15130f]"}`}
        >
          <Icon size={16}>
            <path d={SPEAKER} />
            <line x1="22" x2="16" y1="9" y2="15" />
            <line x1="16" x2="22" y1="9" y2="15" />
          </Icon>
        </button>
      </div>
    </section>
  );
}