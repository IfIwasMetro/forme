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

// Placeholder projects, swap these for real ones later
export const PROJECTS: Project[] = [
  {
    slug: "ledgerline-api",
    title: "Ledgerline API",
    words: ["Ledgerline API"],
    year: "2026",
    role: "Backend engineering",
    stack: ["Python", "FastAPI", "PostgreSQL"],
    summary: "A ledger service that keeps every balance provably correct.",
    body: [
      "Placeholder text. Describe the problem this project solved, who it was for, and why it was hard.",
      "Placeholder text. Walk through the approach: the data model, the endpoints, and the decisions you would defend.",
    ],
  },
  {
    slug: "orbit-assistant",
    title: "Orbit Assistant",
    words: ["Orbit", "Assistant"],
    block: true,
    year: "2026",
    role: "AI engineering",
    stack: ["Python", "LLM APIs", "Vector search"],
    summary: "An assistant that answers questions from a company's own documents.",
    body: [
      "Placeholder text. Describe the problem this project solved, who it was for, and why it was hard.",
      "Placeholder text. Explain how retrieval, prompts and evaluation fit together.",
    ],
  },
  {
    slug: "atlas-pipeline",
    title: "Atlas Pipeline",
    words: ["Atlas Pipeline"],
    year: "2025",
    role: "Data engineering",
    stack: ["Python", "Airflow", "Docker"],
    summary: "A scheduled pipeline that cleans and merges data from many sources.",
    body: [
      "Placeholder text. Describe the problem this project solved, who it was for, and why it was hard.",
      "Placeholder text. Cover scheduling, failure handling and how you knew the data was right.",
    ],
  },
  {
    slug: "taskboard",
    title: "Taskboard",
    words: ["Taskboard"],
    year: "2025",
    role: "Full-stack engineering",
    stack: ["FastAPI", "PostgreSQL", "Docker", "Pytest"],
    summary: "A Trello-style task app built to learn backend engineering end to end.",
    body: [
      "Placeholder text. Describe the problem this project solved, who it was for, and why it was hard.",
      "Placeholder text. Talk about the schema, migrations, tests and deployment.",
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