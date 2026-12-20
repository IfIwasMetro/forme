import { SYSTEM_PROMPT } from "../../lib/assistant";

export const maxDuration = 30;

// Set GROQ_MODEL in .env.local (and in Vercel) to switch models without
// touching code. Check console.groq.com/docs/models for current names.
// "openai/gpt-oss-120b" gives better answers but has tighter free limits.
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const MAX_MESSAGES = 8; // how much of the conversation is sent
const MAX_CHARS = 600; // per message

type Msg = { role: "user" | "assistant"; content: string };

function fail(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

// Simple in-memory rate limit: resets when the server restarts,
// and is not shared between servers. It saves your free quota from casual abuse.
const hits = new Map<string, number[]>();

function isLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 24 * 60 * 60 * 1000);
  const lastMinute = recent.filter((t) => now - t < 60 * 1000).length;

  if (lastMinute >= 6 || recent.length >= 30) {
    hits.set(ip, recent);
    return true;
  }

  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, recent);
  return false;
}

export async function POST(req: Request) {
  if (!process.env.GROQ_API_KEY) {
    return fail("The assistant is not set up yet.", 500);
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (isLimited(ip)) {
    return fail("That's a lot of questions. Please wait a minute, or email me instead.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request.", 400);
  }

  const raw = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(raw)) return fail("Invalid request.", 400);

  // Keep only well-formed messages, trim their length, keep the latest few
  const messages: Msg[] = raw
    .filter(
      (m): m is Msg =>
        !!m &&
        typeof m === "object" &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string"
    )
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }))
    .slice(-MAX_MESSAGES);

  // The conversation must start and end with the visitor
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return fail("Invalid request.", 400);
  }

  // "gpt-oss" models think before answering, and that thinking uses up the
  // token limit. Asking for low effort keeps the thinking short.
  const isReasoningModel = MODEL.includes("gpt-oss");

  // Ask Groq for a streamed answer
  let upstream: Response;
  try {
    upstream = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        stream: true,
        max_completion_tokens: isReasoningModel ? 800 : 400,
        temperature: 0.3,
        ...(isReasoningModel ? { reasoning_effort: "low" } : {}),
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (err) {
    console.error("Could not reach Groq:", err);
    return fail("The assistant is unavailable right now. Please email me instead.", 502);
  }

  if (!upstream.ok || !upstream.body) {
    console.error("Groq error:", upstream.status, await upstream.text().catch(() => ""));
    if (upstream.status === 429) {
      return fail("The assistant has used up its free limit for now. Please email me instead.", 503);
    }
    return fail("The assistant is unavailable right now. Please email me instead.", 502);
  }

  // Groq streams "data: {...}" lines. Pull out the text and pass it on.
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = upstream.body.getReader();

  const stream = new ReadableStream({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? ""; // keep any half-received line for next time

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;

            try {
              const text = JSON.parse(data).choices?.[0]?.delta?.content;
              if (text) controller.enqueue(encoder.encode(text));
            } catch {
              // ignore a line that is not valid JSON
            }
          }
        }
      } catch (err) {
        console.error("Stream error:", err);
        controller.enqueue(
          encoder.encode("\n\nSorry, the reply was cut off. Please try again, or email me.")
        );
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}