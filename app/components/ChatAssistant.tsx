"use client";
import { useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

const GREETING =
  "Hi, I’m forme’s assistant. Ask me about the work, the tools we use, or how to start a project.";
const SUGGESTIONS = ["What do you build?", "Show me your backend work", "How can we work together?"];

export default function ChatAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Keep the newest message in view
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [messages]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;

    const history: Message[] = [...messages, { role: "user", content }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Something went wrong. Please try again.");
      }

      // Read the answer as it streams in and append each piece
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const copy = [...prev];
          const last = copy[copy.length - 1];
          copy[copy.length - 1] = { ...last, content: last.content + chunk };
          return copy;
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setMessages([...history, { role: "assistant", content: message }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[32rem] flex-col border border-white/25">
      {/* data-lenis-prevent lets the mouse wheel scroll this box instead of the page */}
      <div
        ref={box}
        data-lenis-prevent
        aria-live="polite"
        className="flex-1 space-y-6 overflow-y-auto p-5 md:p-6"
      >
        <p className="text-xl leading-snug md:text-2xl">{GREETING}</p>

        {messages.map((m, i) =>
          m.role === "user" ? (
            <p
              key={i}
              className="ml-auto w-fit max-w-[85%] border border-white/40 px-4 py-2 text-base"
            >
              {m.content}
            </p>
          ) : (
            <p key={i} className="whitespace-pre-wrap text-xl leading-snug md:text-2xl">
              {m.content}
              {loading && i === messages.length - 1 && (
                <span className="ml-1 inline-block h-[0.6em] w-[0.6em] animate-pulse bg-cobalt" />
              )}
            </p>
          )
        )}
      </div>

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 px-5 pb-4 md:px-6">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-full border border-white/40 px-4 py-2 text-sm transition-colors hover:bg-white hover:text-black"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-4 border-t border-white/25 px-5 py-3 focus-within:bg-white/5 md:px-6"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          placeholder="Ask a question"
          aria-label="Your question"
          className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-white/40"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="text-lg underline underline-offset-4 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}