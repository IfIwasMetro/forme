export type Project = {
  slug: string;
  title: string;
  words: string[]; // how the name is split on the home list
  block?: boolean; // show the small image block between the two words
  year: string;
  role: string;
  stack: string[];
  summary: string;
  body: string[];
};

export const PROJECTS: Project[] = [
  {
    slug: "ledgerline-api",
    title: "Ledgerline API",
    words: ["Ledgerline", "API"],
    year: "2026",
    role: "Backend engineering",
    stack: ["Python", "FastAPI", "SQLAlchemy Async", "Alembic", "PostgreSQL", "uv"],
    summary:
      "Double-entry financial ledger service with integer minor-unit balances, zero-sum validation, and append-only audit trails.",
    body: [
      "Built to guarantee balance correctness under concurrent writes without floating-point rounding drift, enforcing double-entry postings in BigInteger minor units and idempotency keys across every mutation.",
      "Uses deterministic row-level locking, explicit reversal workflows, and Alembic migrations so every balance state and audit entry can be reconstructed and defended.",
    ],
  },
  {
    slug: "orbit-assistant",
    title: "Orbit Assistant",
    words: ["Orbit", "Assistant"],
    block: true,
    year: "2026",
    role: "AI engineering",
    stack: ["Python", "FastAPI", "pgvector", "SQLAlchemy Async", "Alembic", "PostgreSQL"],
    summary:
      "Document RAG and grounded Q&A service with SHA-256 ingestion, vector retrieval, inline citations, and refusal guards.",
    body: [
      "Addresses ungrounded LLM answers over internal docs by pairing idempotent SHA-256 ingestion with heading-aware chunking that preserves exact character spans and metadata filters.",
      "Retrieves context via pgvector cosine distance, attaches inline citations to answers, and abstains explicitly when evidence is missing.",
    ],
  },
  {
    slug: "taskforge",
    title: "TaskForge",
    words: ["Task", "Forge"],
    year: "2026",
    role: "Backend & AI systems engineering",
    stack: ["Python", "FastAPI", "SQLAlchemy Async", "Alembic", "PostgreSQL", "uv"],
    summary:
      "Asynchronous workflow and tool-calling orchestrator with idempotent jobs, backoff retries, and dead-letter queue replay.",
    body: [
      "Coordinates multi-step tool execution reliably by deduplicating submissions with unique idempotency keys and tracking job and step states in PostgreSQL.",
      "Claims due work using FOR UPDATE SKIP LOCKED, schedules exponential backoff on transient failures, and routes exhausted jobs to a dead-letter queue with manual replay.",
    ],
  },
  {
    slug: "sentinel-auth",
    title: "Sentinel Auth",
    words: ["Sentinel", "Auth"],
    year: "2026",
    role: "Backend & security engineering",
    stack: ["Python", "FastAPI", "SQLAlchemy Async", "Alembic", "PostgreSQL", "uv"],
    summary:
      "Identity, hierarchical RBAC, hashed scoped API keys, and PostgreSQL row-locked rate-limiting gateway.",
    body: [
      "Centralizes access control across viewer, operator, and admin roles while keeping credentials safe via scrypt password hashing, HMAC-signed bearer tokens, and SHA-256 API key digests with revocation.",
      "Enforces per-subject rate limits inside row-locked database buckets on POST /v1/auth/authorize, returning HTTP 429 with Retry-After headers when quotas are exhausted.",
    ],
  },
];

export function getProject(slug: string) {
  return PROJECTS.find((p) => p.slug === slug);
}

// The project after this one, looping back to the first
export function nextProject(slug: string) {
  const i = PROJECTS.findIndex((p) => p.slug === slug);
  return PROJECTS[(i + 1) % PROJECTS.length];
}