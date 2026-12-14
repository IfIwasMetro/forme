import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "../../components/Reveal";
import { PROJECTS, getProject, nextProject } from "../../lib/project";

// Build one page per project ahead of time
export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  return project ? { title: project.title, description: project.summary } : {};
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const next = nextProject(project.slug);
  const meta = [
    ["Year", project.year],
    ["Role", project.role],
    ["Stack", project.stack.join(", ")],
  ];

  return (
    <main className="bg-white px-6 pb-28 pt-32 text-black md:px-10">
      <Reveal>
        <Link href="/#work" className="text-lg underline underline-offset-4">
          All projects
        </Link>

        <h1 className="mt-8 font-display text-[clamp(3.5rem,12vw,11rem)] leading-[0.9] tracking-tight">
          {project.title}
        </h1>

        <p className="mt-10 max-w-2xl text-2xl leading-snug md:text-3xl">
          {project.summary}
        </p>
      </Reveal>

      {/* info rows */}
      <Reveal className="mt-20" delay={0.1}>
        <dl className="border-t border-black">
          {meta.map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-12 gap-x-6 border-b border-black py-3 text-lg"
            >
              <dt className="col-span-12 md:col-span-6">{label}</dt>
              <dd className="col-span-12 md:col-span-6">{value}</dd>
            </div>
          ))}
        </dl>
      </Reveal>

      {/* media placeholder, swap for a real image or video later */}
      <Reveal className="mt-16">
        <div className="aspect-video w-full bg-cobalt" />
      </Reveal>

      {/* body text, right column */}
      <Reveal className="mt-16">
        <div className="grid grid-cols-12 gap-x-6">
          <div className="col-span-12 space-y-6 text-xl leading-snug md:col-span-6 md:col-start-7">
            {project.body.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </div>
      </Reveal>

      {/* next project */}
      <Reveal className="mt-28">
        <Link
          href={`/work/${next.slug}`}
          className="block border-t border-black pt-3 transition-opacity hover:opacity-60"
        >
          <span className="text-lg">Next project</span>
          <span className="mt-4 block font-display text-[clamp(3rem,10vw,9rem)] leading-none tracking-tight">
            {next.title}
          </span>
        </Link>
      </Reveal>
    </main>
  );
}